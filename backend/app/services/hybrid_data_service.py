"""
Hybrid data service that orchestrates failover between multiple data sources.

This service provides automatic failover between Yahoo Finance (primary) and
Alpha Vantage (backup) to ensure 99%+ uptime for data collection.
"""
from typing import Dict, Any, Optional
from datetime import datetime
import logging
from tenacity import RetryError

from app.services.yfinance_service import YFinanceService
from app.services.alphavantage_service import AlphaVantageService

logger = logging.getLogger(__name__)


class HybridDataService:
    """
    Manages failover between multiple stock data sources.

    Priority order:
    1. Yahoo Finance (yfinance) - Primary, free, comprehensive
    2. Alpha Vantage (Pro) - Backup, paid ($49.99/mo), reliable

    Features:
    - Transparent failover (collectors don't know which source was used)
    - Failover metrics tracking
    - Unified error handling
    - Same return schema regardless of source
    """

    def __init__(
        self,
        yfinance_service: YFinanceService,
        alphavantage_service: Optional[AlphaVantageService] = None
    ):
        self.yfinance = yfinance_service
        self.alphavantage = alphavantage_service

        # Failover metrics
        self.failover_count = 0
        self.last_failover_time: Optional[datetime] = None
        self.total_requests = 0
        self.yfinance_success_count = 0
        self.alphavantage_success_count = 0

        if alphavantage_service:
            logger.info("HybridDataService initialized (YFinance + Alpha Vantage failover)")
        else:
            logger.warning("HybridDataService initialized (YFinance only - no backup)")

    async def get_ticker_data(
        self,
        ticker: str,
        include_history: bool = True,
        period: str = "1y"
    ) -> Dict[str, Any]:
        """
        Fetch ticker data with automatic failover.

        Tries Yahoo Finance first (free), falls back to Alpha Vantage on failure.

        Args:
            ticker: Stock ticker symbol
            include_history: Whether to include price history
            period: History period for Yahoo Finance (ignored for Alpha Vantage)

        Returns:
            Unified schema compatible with existing collectors:
            {
                'ticker': str,
                'info': dict,
                'history': dict,
                'fetched_at': str,
                'source': str  # 'yfinance' or 'alphavantage'
            }

        Raises:
            ValueError: If both data sources fail
        """
        ticker = ticker.upper()
        self.total_requests += 1

        # Try Yahoo Finance first (primary source)
        try:
            logger.info(f"[{ticker}] Fetching from Yahoo Finance (primary)")
            data = await self.yfinance.get_ticker_data(
                ticker,
                include_history=include_history,
                period=period
            )
            logger.info(f"[{ticker}] ✓ Yahoo Finance SUCCESS")
            self.yfinance_success_count += 1
            return {**data, 'source': 'yfinance'}

        except (ValueError, RetryError, Exception) as e:
            logger.warning(f"[{ticker}] ✗ Yahoo Finance FAILED: {e.__class__.__name__}")

            # Try Alpha Vantage backup if available
            if self.alphavantage:
                logger.info(f"[{ticker}] → Failing over to Alpha Vantage (backup)")

                # Increment failover metrics
                self.failover_count += 1
                self.last_failover_time = datetime.utcnow()

                try:
                    data = await self.alphavantage.get_ticker_data(
                        ticker,
                        include_history=include_history
                    )
                    logger.info(f"[{ticker}] ✓ Alpha Vantage SUCCESS (failover)")
                    self.alphavantage_success_count += 1
                    return {**data, 'source': 'alphavantage'}

                except Exception as av_error:
                    logger.error(f"[{ticker}] ✗ Alpha Vantage FAILED: {av_error.__class__.__name__}")
                    logger.error(f"[{ticker}] ✗ ALL DATA SOURCES FAILED")
                    raise ValueError(
                        f"All data sources failed for {ticker}. "
                        f"YFinance: {e}, AlphaVantage: {av_error}"
                    )
            else:
                logger.error(f"[{ticker}] ✗ No backup source available (Alpha Vantage not configured)")
                raise ValueError(
                    f"Yahoo Finance failed for {ticker} and no backup source is available. "
                    f"Error: {e}"
                )

    async def get_stock_info(self, ticker: str) -> Dict[str, Any]:
        """
        Get only stock info (no history) with failover.

        Args:
            ticker: Stock ticker symbol

        Returns:
            Stock info dict

        Raises:
            ValueError: If both data sources fail
        """
        ticker = ticker.upper()
        self.total_requests += 1

        # Try Yahoo Finance first
        try:
            logger.info(f"[{ticker}] Fetching info from Yahoo Finance (primary)")
            info = await self.yfinance.get_stock_info(ticker)
            logger.info(f"[{ticker}] ✓ Yahoo Finance info SUCCESS")
            self.yfinance_success_count += 1
            return info

        except (ValueError, RetryError, Exception) as e:
            logger.warning(f"[{ticker}] ✗ Yahoo Finance info FAILED: {e.__class__.__name__}")

            # Try Alpha Vantage backup if available
            if self.alphavantage:
                logger.info(f"[{ticker}] → Failing over to Alpha Vantage (backup)")

                # Increment failover metrics
                self.failover_count += 1
                self.last_failover_time = datetime.utcnow()

                try:
                    info = await self.alphavantage.get_stock_info(ticker)
                    logger.info(f"[{ticker}] ✓ Alpha Vantage info SUCCESS (failover)")
                    self.alphavantage_success_count += 1
                    return info

                except Exception as av_error:
                    logger.error(f"[{ticker}] ✗ Alpha Vantage info FAILED: {av_error.__class__.__name__}")
                    logger.error(f"[{ticker}] ✗ ALL DATA SOURCES FAILED for info")
                    raise ValueError(
                        f"All data sources failed for {ticker} info. "
                        f"YFinance: {e}, AlphaVantage: {av_error}"
                    )
            else:
                logger.error(f"[{ticker}] ✗ No backup source available (Alpha Vantage not configured)")
                raise ValueError(
                    f"Yahoo Finance failed for {ticker} info and no backup source is available. "
                    f"Error: {e}"
                )

    @property
    def failover_rate(self) -> float:
        """Calculate percentage of requests that needed failover."""
        return (self.failover_count / self.total_requests * 100) if self.total_requests > 0 else 0

    @property
    def yfinance_success_rate(self) -> float:
        """Calculate percentage of successful Yahoo Finance requests."""
        return (self.yfinance_success_count / self.total_requests * 100) if self.total_requests > 0 else 0

    @property
    def alphavantage_success_rate(self) -> float:
        """Calculate percentage of successful Alpha Vantage requests."""
        return (self.alphavantage_success_count / self.total_requests * 100) if self.total_requests > 0 else 0

    def get_metrics(self) -> Dict[str, Any]:
        """
        Get comprehensive failover metrics.

        Returns:
            Dict with failover statistics
        """
        return {
            'total_requests': self.total_requests,
            'failover_count': self.failover_count,
            'failover_rate': f"{self.failover_rate:.2f}%",
            'last_failover': self.last_failover_time.isoformat() if self.last_failover_time else None,
            'yfinance_success_count': self.yfinance_success_count,
            'yfinance_success_rate': f"{self.yfinance_success_rate:.2f}%",
            'alphavantage_success_count': self.alphavantage_success_count,
            'alphavantage_success_rate': f"{self.alphavantage_success_rate:.2f}%",
            'primary_source': 'yfinance',
            'backup_source': 'alphavantage' if self.alphavantage else 'none',
        }
