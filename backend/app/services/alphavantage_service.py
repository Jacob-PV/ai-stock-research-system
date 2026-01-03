"""
Centralized Alpha Vantage service with caching, rate limiting, and retry logic.

This service manages all Alpha Vantage API calls as a backup data source:
- Caching with configurable TTL
- Rate limiting (75 req/min for Pro tier)
- Exponential backoff retry logic
- Schema transformation to match yfinance format
"""
from alpha_vantage.timeseries import TimeSeries
from alpha_vantage.fundamentaldata import FundamentalData
import asyncio
import pandas as pd
from typing import Optional, Dict, Any
from datetime import datetime
from tenacity import (
    retry,
    stop_after_attempt,
    wait_exponential,
    retry_if_exception_type,
    before_sleep_log
)
from app.core.cache_manager import CacheManager
from app.config import settings
import logging

logger = logging.getLogger(__name__)


class AlphaVantageService:
    """
    Centralized service for Alpha Vantage API calls.

    Features:
    - Schema transformation to match yfinance format
    - Redis caching with TTL
    - Rate limiting (75 req/min = 0.8s between calls)
    - Exponential backoff retry (3 attempts)
    """

    def __init__(self, cache_manager: CacheManager):
        self.cache = cache_manager
        self._last_request_time: Optional[float] = None

        # Initialize Alpha Vantage clients
        self.ts = TimeSeries(key=settings.alphavantage_api_key, output_format='pandas')
        self.fd = FundamentalData(key=settings.alphavantage_api_key, output_format='pandas')

        logger.info("AlphaVantageService initialized")

    async def _rate_limit(self):
        """
        Enforce rate limiting with async-safe delay.

        Pro tier: 75 req/min = 0.8s minimum delay between calls.
        """
        if self._last_request_time:
            elapsed = asyncio.get_event_loop().time() - self._last_request_time
            if elapsed < settings.alphavantage_delay_seconds:
                delay = settings.alphavantage_delay_seconds - elapsed
                logger.debug(f"Rate limiting: sleeping {delay:.2f}s")
                await asyncio.sleep(delay)
        self._last_request_time = asyncio.get_event_loop().time()

    def _transform_overview_to_yfinance(self, overview_df: pd.DataFrame) -> Dict[str, Any]:
        """
        Transform Alpha Vantage OVERVIEW data to yfinance info schema.

        Args:
            overview_df: DataFrame from Alpha Vantage get_company_overview()

        Returns:
            Dict matching yfinance stock.info format
        """
        overview = overview_df.to_dict('records')[0] if not overview_df.empty else {}

        def safe_float(value, default=None):
            """Convert to float, return None if invalid"""
            try:
                return float(value) if value and value != 'None' else default
            except (ValueError, TypeError):
                return default

        def safe_int(value, default=None):
            """Convert to int, return None if invalid"""
            try:
                return int(float(value)) if value and value != 'None' else default
            except (ValueError, TypeError):
                return default

        return {
            'symbol': overview.get('Symbol', ''),
            'longName': overview.get('Name', ''),
            'sector': overview.get('Sector', ''),
            'industry': overview.get('Industry', ''),
            'marketCap': safe_int(overview.get('MarketCapitalization')),
            'trailingPE': safe_float(overview.get('TrailingPE')),
            'forwardPE': safe_float(overview.get('ForwardPE')),
            'pegRatio': safe_float(overview.get('PEGRatio')),
            'priceToBook': safe_float(overview.get('PriceToBookRatio')),
            'priceToSalesTrailing12Months': safe_float(overview.get('PriceToSalesRatioTTM')),
            'dividendYield': safe_float(overview.get('DividendYield')),
            'fiftyTwoWeekHigh': safe_float(overview.get('52WeekHigh')),
            'fiftyTwoWeekLow': safe_float(overview.get('52WeekLow')),
            'currentPrice': safe_float(overview.get('Price')),
            'earningsPerShareTTM': safe_float(overview.get('EPS')),
            'profitMargin': safe_float(overview.get('ProfitMargin')),
            'revenuePerShareTTM': safe_float(overview.get('RevenuePerShareTTM')),
            'beta': safe_float(overview.get('Beta')),
            'description': overview.get('Description', ''),
            'country': overview.get('Country', ''),
            'exchange': overview.get('Exchange', ''),
        }

    def _transform_timeseries_to_yfinance(self, timeseries_df: pd.DataFrame) -> Dict[str, Any]:
        """
        Transform Alpha Vantage TIME_SERIES_DAILY to yfinance history schema.

        Args:
            timeseries_df: DataFrame from Alpha Vantage get_daily_adjusted()

        Returns:
            Dict with index (dates) and data (OHLCV)
        """
        if timeseries_df.empty:
            return None

        # Alpha Vantage returns newest first, reverse to oldest first (like yfinance)
        df = timeseries_df.sort_index()

        # Take only last 252 trading days (~1 year)
        df = df.tail(252)

        return {
            'index': df.index.strftime('%Y-%m-%d').tolist(),
            'data': {
                'Open': df['1. open'].tolist(),
                'High': df['2. high'].tolist(),
                'Low': df['3. low'].tolist(),
                'Close': df['4. close'].tolist(),
                'Volume': df['6. volume'].astype(int).tolist()
            }
        }

    @retry(
        stop=stop_after_attempt(settings.alphavantage_max_retries),
        wait=wait_exponential(multiplier=2.0, min=2, max=30),
        retry=retry_if_exception_type(ValueError),
        before_sleep=before_sleep_log(logger, logging.WARNING)
    )
    async def get_ticker_data(
        self,
        ticker: str,
        include_history: bool = True
    ) -> Dict[str, Any]:
        """
        Fetch ALL Alpha Vantage data for a ticker.

        Returns schema compatible with YFinanceService for seamless failover.

        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL')
            include_history: Whether to include price history

        Returns:
            Dict containing:
            {
                'ticker': str,
                'info': dict (stock info from Alpha Vantage OVERVIEW),
                'history': dict (price data from TIME_SERIES_DAILY),
                'fetched_at': str (ISO timestamp)
            }

        Raises:
            ValueError: If no data found for ticker
        """
        ticker = ticker.upper()
        cache_key = f"alphavantage:ticker:{ticker}"

        # Try cache first
        cached = await self.cache.get(cache_key)
        if cached:
            logger.info(f"Cache HIT for {ticker} (Alpha Vantage)")
            return cached

        logger.info(f"Cache MISS for {ticker} - fetching from Alpha Vantage")

        # Rate limit before API call
        await self._rate_limit()

        # Fetch company overview (fundamentals)
        try:
            overview_df, _ = self.fd.get_company_overview(symbol=ticker)

            if overview_df.empty:
                raise ValueError(f"No data found for ticker {ticker} in Alpha Vantage")

            info = self._transform_overview_to_yfinance(overview_df)

            if not info.get('symbol'):
                raise ValueError(f"No data found for ticker {ticker}")

        except Exception as e:
            logger.error(f"Failed to fetch Alpha Vantage overview for {ticker}: {e}")
            raise ValueError(f"No data found for ticker {ticker}") from e

        # Build result
        result = {
            'ticker': ticker,
            'info': info,
            'history': None,
            'fetched_at': datetime.utcnow().isoformat()
        }

        # Fetch price history if requested
        if include_history:
            # Small delay between overview and timeseries calls
            await asyncio.sleep(0.5)
            await self._rate_limit()

            try:
                # Use daily_adjusted for dividend/split adjusted prices
                timeseries_df, _ = self.ts.get_daily_adjusted(symbol=ticker, outputsize='full')

                if timeseries_df.empty:
                    logger.warning(f"No price history found for {ticker} in Alpha Vantage")
                    raise ValueError(f"No price data found for {ticker}")

                result['history'] = self._transform_timeseries_to_yfinance(timeseries_df)
                logger.info(f"Fetched {len(timeseries_df)} price records for {ticker} from Alpha Vantage")

            except Exception as e:
                logger.error(f"Failed to fetch Alpha Vantage history for {ticker}: {e}")
                raise ValueError(f"No price data found for {ticker}") from e

        # Cache the result
        ttl = settings.cache_ttl_price_data if include_history else settings.cache_ttl_fundamentals
        await self.cache.set(cache_key, result, ttl)

        logger.info(f"Successfully fetched and cached data for {ticker} from Alpha Vantage")
        return result

    async def get_stock_info(self, ticker: str) -> Dict[str, Any]:
        """
        Get only stock info (cached separately from full ticker data).

        Args:
            ticker: Stock ticker symbol

        Returns:
            Stock info dict from Alpha Vantage OVERVIEW

        Raises:
            ValueError: If no data found for ticker
        """
        ticker = ticker.upper()
        cache_key = f"alphavantage:info:{ticker}"

        # Try cache first
        cached = await self.cache.get(cache_key)
        if cached:
            logger.info(f"Cache HIT for {ticker} info (Alpha Vantage)")
            return cached

        logger.info(f"Cache MISS for {ticker} info - fetching from Alpha Vantage")

        # Rate limit before API call
        await self._rate_limit()

        # Fetch overview
        try:
            overview_df, _ = self.fd.get_company_overview(symbol=ticker)

            if overview_df.empty:
                raise ValueError(f"No data found for ticker {ticker}")

            info = self._transform_overview_to_yfinance(overview_df)

            if not info.get('symbol'):
                raise ValueError(f"No data found for ticker {ticker}")

        except Exception as e:
            logger.error(f"Failed to fetch Alpha Vantage info for {ticker}: {e}")
            raise ValueError(f"No data found for ticker {ticker}") from e

        # Cache the info
        await self.cache.set(cache_key, info, settings.cache_ttl_stock_info)

        logger.info(f"Successfully fetched and cached info for {ticker} from Alpha Vantage")
        return info

    def close(self):
        """Cleanup resources."""
        logger.info("AlphaVantageService cleanup complete")
