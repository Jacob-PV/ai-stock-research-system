from pydantic import BaseModel
from datetime import datetime


class PriceDataPoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int


class PriceDataSchema(BaseModel):
    current_price: float
    price_change_1d: float
    price_change_1w: float
    price_change_1m: float
    price_change_ytd: float
    week_52_high: float
    week_52_low: float
    daily_prices: list[PriceDataPoint]


class FundamentalsSchema(BaseModel):
    market_cap: float
    pe_ratio: float | None = None
    forward_pe: float | None = None
    peg_ratio: float | None = None
    price_to_book: float | None = None
    price_to_sales: float | None = None
    revenue_ttm: float
    revenue_growth_yoy: float
    earnings_per_share: float
    profit_margin: float
    sector: str
    industry: str
    sector_avg_pe: float | None = None


class NewsArticle(BaseModel):
    headline: str
    source: str
    published_date: datetime
    url: str
    summary: str


class NewsDataSchema(BaseModel):
    articles: list[NewsArticle]
    article_count: int


class EarningsHistoryItem(BaseModel):
    date: datetime
    eps_actual: float
    eps_estimate: float
    revenue_actual: float
    revenue_estimate: float
    surprise_percent: float


class ConsensusEstimates(BaseModel):
    eps_next_quarter: float | None = None
    eps_next_year: float | None = None
    revenue_next_quarter: float | None = None
    analyst_count: int = 0


class EarningsTranscript(BaseModel):
    date: datetime
    transcript_text: str


class EarningsDataSchema(BaseModel):
    last_earnings_date: datetime
    next_earnings_date: datetime | None = None
    earnings_history: list[EarningsHistoryItem]
    consensus_estimates: ConsensusEstimates
    transcripts: list[EarningsTranscript]


class UnifiedDataInput(BaseModel):
    """THE SINGLE SOURCE OF TRUTH for all agents."""
    ticker: str
    company_name: str
    timestamp: datetime
    price_data: PriceDataSchema
    fundamentals: FundamentalsSchema
    news: NewsDataSchema
    earnings: EarningsDataSchema
