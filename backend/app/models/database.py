from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, Text, ForeignKey, BigInteger, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from datetime import datetime

Base = declarative_base()


class Stock(Base):
    __tablename__ = "stocks"

    id = Column(Integer, primary_key=True)
    ticker = Column(String(10), unique=True, index=True, nullable=False)
    company_name = Column(String(255))
    sector = Column(String(100))
    industry = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PriceData(Base):
    __tablename__ = "price_data"

    id = Column(Integer, primary_key=True)
    stock_id = Column(Integer, ForeignKey("stocks.id", ondelete="CASCADE"))
    date = Column(Date, nullable=False, index=True)
    open = Column(Numeric(10, 2))
    high = Column(Numeric(10, 2))
    low = Column(Numeric(10, 2))
    close = Column(Numeric(10, 2))
    volume = Column(BigInteger)

    stock = relationship("Stock")

    __table_args__ = (
        Index('ix_price_stock_date', 'stock_id', 'date', unique=True),
    )


class ResearchRun(Base):
    __tablename__ = "research_runs"

    id = Column(Integer, primary_key=True)
    stock_id = Column(Integer, ForeignKey("stocks.id", ondelete="CASCADE"))
    run_date = Column(DateTime, default=datetime.utcnow, index=True)

    # Unified input data
    unified_data = Column(JSONB, nullable=False)

    # Agent outputs
    research_output = Column(JSONB)
    valuation_output = Column(JSONB)
    sentiment_output = Column(JSONB)
    skeptic_output = Column(JSONB)
    fact_check_output = Column(JSONB)
    trade_scorer_output = Column(JSONB)

    # Metadata
    status = Column(String(20), default="pending")  # pending, completed, failed, vetoed
    error_message = Column(Text)
    processing_time_seconds = Column(Integer)

    stock = relationship("Stock")


class TradeCandidate(Base):
    __tablename__ = "trade_candidates"

    id = Column(Integer, primary_key=True)
    research_run_id = Column(Integer, ForeignKey("research_runs.id", ondelete="CASCADE"))
    stock_id = Column(Integer, ForeignKey("stocks.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Trade details
    trade_score = Column(Integer, nullable=False)
    decision = Column(String(20))  # 'buy', 'watchlist', 'ignore'
    position_suggestion = Column(String(100))

    # Snapshot of key metrics
    price_at_analysis = Column(Numeric(10, 2))
    pe_ratio = Column(Numeric(10, 2))
    market_cap = Column(Numeric(15, 2))

    # Relationships
    research_run = relationship("ResearchRun")
    stock = relationship("Stock")


class PaperTrade(Base):
    __tablename__ = "paper_trades"

    id = Column(Integer, primary_key=True)
    trade_candidate_id = Column(Integer, ForeignKey("trade_candidates.id"))
    stock_id = Column(Integer, ForeignKey("stocks.id", ondelete="CASCADE"))

    # Trade execution
    entry_date = Column(DateTime, nullable=False)
    entry_price = Column(Numeric(10, 2), nullable=False)
    position_size_percent = Column(Numeric(5, 2))
    shares = Column(Integer)

    # Exit (if closed)
    exit_date = Column(DateTime, nullable=True)
    exit_price = Column(Numeric(10, 2), nullable=True)
    exit_reason = Column(String(100))

    # Performance
    return_percent = Column(Numeric(10, 2))
    status = Column(String(20))  # 'open', 'closed'

    # Relationships
    trade_candidate = relationship("TradeCandidate")
    stock = relationship("Stock")
