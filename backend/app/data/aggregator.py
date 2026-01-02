from datetime import datetime
import yfinance as yf
from app.data.collectors.price_collector import PriceCollector
from app.data.collectors.fundamentals_collector import FundamentalsCollector
from app.data.collectors.news_collector import NewsCollector
from app.data.collectors.earnings_collector import EarningsCollector
from app.models.schemas.data_input import UnifiedDataInput
import asyncio


class DataAggregator:
    """Aggregates data from all collectors into unified JSON."""

    def __init__(self):
        self.price_collector = PriceCollector()
        self.fundamentals_collector = FundamentalsCollector()
        self.news_collector = NewsCollector()
        self.earnings_collector = EarningsCollector()

    async def aggregate(self, ticker: str) -> UnifiedDataInput:
        """
        Fetch all data and combine into single object.
        This is the SINGLE SOURCE OF TRUTH for all agents.
        """
        # Fetch all data in parallel
        price_data, fundamentals, news, earnings = await asyncio.gather(
            self.price_collector.collect(ticker),
            self.fundamentals_collector.collect(ticker),
            self.news_collector.collect(ticker),
            self.earnings_collector.collect(ticker)
        )

        # Get company name
        stock = yf.Ticker(ticker)
        company_name = stock.info.get('longName', ticker)

        return UnifiedDataInput(
            ticker=ticker,
            company_name=company_name,
            timestamp=datetime.utcnow(),
            price_data=price_data,
            fundamentals=fundamentals,
            news=news,
            earnings=earnings
        )
