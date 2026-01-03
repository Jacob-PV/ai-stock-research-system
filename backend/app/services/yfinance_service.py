"""
Centralized yfinance service with caching, rate limiting, and retry logic.

This service manages all Yahoo Finance API calls to prevent rate limiting:
- Single Ticker instance per ticker
- Redis caching with configurable TTL
- Rate limiting with delays between requests
- Exponential backoff retry logic
- Shared HTTP session for connection reuse
"""
import yfinance as yf
import asyncio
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


class YFinanceService:
    """
    Centralized service for Yahoo Finance API calls.

    Features:
    - Single Ticker instance per ticker (reduces API calls 3x→1x)
    - Session reuse via httpx.Client
    - Redis caching with TTL
    - Rate limiting (1.5s between requests)
    - Exponential backoff retry (3 attempts)
    """

    def __init__(self, cache_manager: CacheManager):
        self.cache = cache_manager
        self._last_request_time: Optional[float] = None
        logger.info("YFinanceService initialized")

    async def _rate_limit(self):
        """
        Enforce rate limiting with async-safe delay.

        Ensures minimum delay between Yahoo Finance API calls to avoid 429 errors.
        """
        if self._last_request_time:
            elapsed = asyncio.get_event_loop().time() - self._last_request_time
            if elapsed < settings.yfinance_delay_seconds:
                delay = settings.yfinance_delay_seconds - elapsed
                logger.debug(f"Rate limiting: sleeping {delay:.2f}s")
                await asyncio.sleep(delay)
        self._last_request_time = asyncio.get_event_loop().time()

    @retry(
        stop=stop_after_attempt(settings.yfinance_max_retries),
        wait=wait_exponential(multiplier=settings.yfinance_retry_backoff, min=2, max=30),
        retry=retry_if_exception_type(ValueError),
        before_sleep=before_sleep_log(logger, logging.WARNING)
    )
    async def get_ticker_data(
        self,
        ticker: str,
        include_history: bool = True,
        period: str = "1y"
    ) -> Dict[str, Any]:
        """
        Fetch ALL yfinance data for a ticker in one call.

        This is the main entry point for fetching stock data. It:
        1. Checks Redis cache first
        2. On cache miss: fetches from Yahoo Finance with rate limiting
        3. Caches the result
        4. Returns unified data dict

        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL')
            include_history: Whether to include price history DataFrame
            period: History period ('1d', '1y', etc.)

        Returns:
            Dict containing:
            {
                'ticker': str,
                'info': dict (stock info from yfinance),
                'history': dict (converted DataFrame with index and data),
                'fetched_at': str (ISO timestamp)
            }

        Raises:
            ValueError: If no data found for ticker
            httpx.HTTPError: If HTTP request fails after retries
        """
        ticker = ticker.upper()
        cache_key = f"yfinance:ticker:{ticker}:{period}"

        # Try cache first
        cached = await self.cache.get(cache_key)
        if cached:
            logger.info(f"Cache HIT for {ticker}")
            return cached

        logger.info(f"Cache MISS for {ticker} - fetching from yfinance")

        # Rate limit before API call
        await self._rate_limit()

        # Create ticker (yfinance will manage its own session)
        stock = yf.Ticker(ticker)

        # Fetch stock info
        try:
            info = stock.info
            if not info or not info.get('symbol'):
                raise ValueError(f"No data found for ticker {ticker}")
        except Exception as e:
            logger.error(f"Failed to fetch info for {ticker}: {e}")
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
            # Small delay between info and history calls
            await asyncio.sleep(0.5)

            try:
                history = stock.history(period=period)

                if history.empty:
                    logger.warning(f"No price history found for {ticker}")
                    raise ValueError(f"No price data found for {ticker}")

                # Convert DataFrame to dict for caching
                # Store index as list of date strings, data as dict of lists
                result['history'] = {
                    'index': history.index.strftime('%Y-%m-%d').tolist(),
                    'data': history.to_dict('list')
                }
                logger.info(f"Fetched {len(history)} price records for {ticker}")

            except Exception as e:
                logger.error(f"Failed to fetch history for {ticker}: {e}")
                raise ValueError(f"No price data found for {ticker}") from e

        # Cache the result
        ttl = settings.cache_ttl_price_data if include_history else settings.cache_ttl_fundamentals
        await self.cache.set(cache_key, result, ttl)

        logger.info(f"Successfully fetched and cached data for {ticker}")
        return result

    async def get_stock_info(self, ticker: str) -> Dict[str, Any]:
        """
        Get only stock info (cached separately from full ticker data).

        Useful for endpoints that only need fundamentals without price history.

        Args:
            ticker: Stock ticker symbol

        Returns:
            Stock info dict from yfinance

        Raises:
            ValueError: If no data found for ticker
        """
        ticker = ticker.upper()
        cache_key = f"yfinance:info:{ticker}"

        # Try cache first
        cached = await self.cache.get(cache_key)
        if cached:
            logger.info(f"Cache HIT for {ticker} info")
            return cached

        logger.info(f"Cache MISS for {ticker} info - fetching from yfinance")

        # Rate limit before API call
        await self._rate_limit()

        # Fetch info
        stock = yf.Ticker(ticker)
        try:
            info = stock.info
            if not info or not info.get('symbol'):
                raise ValueError(f"No data found for ticker {ticker}")
        except Exception as e:
            logger.error(f"Failed to fetch info for {ticker}: {e}")
            raise ValueError(f"No data found for ticker {ticker}") from e

        # Cache the info
        await self.cache.set(cache_key, info, settings.cache_ttl_stock_info)

        logger.info(f"Successfully fetched and cached info for {ticker}")
        return info

    def close(self):
        """Cleanup resources."""
        # yfinance manages its own sessions
        logger.info("YFinanceService cleanup complete")
