from datetime import datetime
from app.data.collectors.price_collector import PriceCollector
from app.data.collectors.fundamentals_collector import FundamentalsCollector
from app.data.collectors.news_collector import NewsCollector
from app.data.collectors.earnings_collector import EarningsCollector
from app.services.hybrid_data_service import HybridDataService
from app.models.schemas.data_input import UnifiedDataInput
import asyncio
import logging

logger = logging.getLogger(__name__)


class DataAggregator:
    """
    Aggregates data from all collectors into unified JSON.

    Uses HybridDataService with automatic failover between Yahoo Finance
    and Alpha Vantage, then distributes to collectors for transformation.
    """

    def __init__(self, hybrid_data_service: HybridDataService):
        self.data_service = hybrid_data_service
        self.price_collector = PriceCollector()
        self.fundamentals_collector = FundamentalsCollector()
        self.news_collector = NewsCollector()
        self.earnings_collector = EarningsCollector()

    async def aggregate(self, ticker: str) -> UnifiedDataInput:
        """
        Fetch all data and combine into single object.
        This is the SINGLE SOURCE OF TRUTH for all agents.

        Sequential execution to avoid rate limits:
        1. Fetch data from hybrid service ONCE (automatic failover, with caching)
        2. Transform data through collectors sequentially
        3. Fetch non-yfinance data in parallel (Finnhub)

        Args:
            ticker: Stock ticker symbol

        Returns:
            UnifiedDataInput with all data for AI agents
        """
        logger.info(f"Starting data aggregation for {ticker}")

        # Step 1: Fetch data from hybrid service (automatic failover)
        data = await self.data_service.get_ticker_data(
            ticker,
            include_history=True,
            period="1y"
        )
        logger.info(f"Data fetched from {data['source']} for {ticker}")

        # Step 2: Transform data using collectors (no API calls - use pre-fetched data)
        price_data = await self.price_collector.collect(ticker, data)
        logger.info(f"Price data collected for {ticker}")

        await asyncio.sleep(0.5)  # Small delay between collectors

        fundamentals = await self.fundamentals_collector.collect(ticker, data)
        logger.info(f"Fundamentals collected for {ticker}")

        await asyncio.sleep(0.5)

        # Step 3: Other collectors use different APIs (Finnhub) - can be parallel
        news, earnings = await asyncio.gather(
            self.news_collector.collect(ticker),
            self.earnings_collector.collect(ticker)
        )
        logger.info(f"News and earnings collected for {ticker}")

        # Extract company name from fetched data
        company_name = data['info'].get('longName', ticker)

        logger.info(f"Data aggregation completed for {ticker}")

        return UnifiedDataInput(
            ticker=ticker,
            company_name=company_name,
            timestamp=datetime.utcnow(),
            price_data=price_data,
            fundamentals=fundamentals,
            news=news,
            earnings=earnings
        )
