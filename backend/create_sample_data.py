"""Create sample data for demonstration"""
import asyncio
from datetime import datetime
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models.database import Stock, ResearchRun, TradeCandidate, PaperTrade
from app.config import settings


async def create_sample_data():
    """Insert sample stock analysis data"""
    engine = create_async_engine(settings.database_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Create stocks
        stocks_data = [
            {"ticker": "AAPL", "company_name": "Apple Inc.", "sector": "Technology", "industry": "Consumer Electronics"},
            {"ticker": "MSFT", "company_name": "Microsoft Corporation", "sector": "Technology", "industry": "Software"},
            {"ticker": "GOOGL", "company_name": "Alphabet Inc.", "sector": "Technology", "industry": "Internet Services"},
            {"ticker": "TSLA", "company_name": "Tesla, Inc.", "sector": "Automotive", "industry": "Electric Vehicles"},
        ]

        stocks = []
        for stock_data in stocks_data:
            stock = Stock(**stock_data)
            session.add(stock)
            stocks.append(stock)

        await session.flush()

        # Create research runs and trade candidates
        analyses = [
            {
                "stock": stocks[0],  # AAPL
                "trade_score": 85,
                "decision": "buy",
                "price": 185.50,
                "pe_ratio": 28.5,
                "position": "Strong buy - Innovation in Vision Pro, solid services growth",
                "unified_data": {"sector": "Technology", "market_cap": 2800000000000},
                "research_output": {"summary": "Apple shows strong ecosystem growth", "key_points": ["Vision Pro launch successful", "Services revenue up 15%"]},
                "valuation_output": {"fair_value": 200, "upside": 7.8},
                "sentiment_output": {"score": 0.75, "summary": "Positive outlook"},
                "skeptic_output": {"concerns": ["High valuation", "China exposure"]},
                "fact_check_output": {"verified": True, "confidence": 0.9},
                "trade_scorer_output": {"score": 85, "decision": "buy"}
            },
            {
                "stock": stocks[1],  # MSFT
                "trade_score": 92,
                "decision": "buy",
                "price": 410.25,
                "pe_ratio": 35.2,
                "position": "Strong buy - AI leadership with Copilot integration",
                "unified_data": {"sector": "Technology", "market_cap": 3000000000000},
                "research_output": {"summary": "Microsoft leading in enterprise AI", "key_points": ["Copilot revenue acceleration", "Azure growth"]},
                "valuation_output": {"fair_value": 450, "upside": 9.7},
                "sentiment_output": {"score": 0.85, "summary": "Very positive"},
                "skeptic_output": {"concerns": ["OpenAI dependency"]},
                "fact_check_output": {"verified": True, "confidence": 0.95},
                "trade_scorer_output": {"score": 92, "decision": "buy"}
            },
            {
                "stock": stocks[2],  # GOOGL
                "trade_score": 68,
                "decision": "watchlist",
                "price": 142.80,
                "pe_ratio": 24.1,
                "position": "Watchlist - AI catching up but regulatory concerns",
                "unified_data": {"sector": "Technology", "market_cap": 1800000000000},
                "research_output": {"summary": "Google playing catchup in AI", "key_points": ["Gemini improvements", "Search under pressure"]},
                "valuation_output": {"fair_value": 155, "upside": 8.5},
                "sentiment_output": {"score": 0.55, "summary": "Mixed signals"},
                "skeptic_output": {"concerns": ["DOJ antitrust", "AI competition"]},
                "fact_check_output": {"verified": True, "confidence": 0.85},
                "trade_scorer_output": {"score": 68, "decision": "watchlist"}
            },
            {
                "stock": stocks[3],  # TSLA
                "trade_score": 45,
                "decision": "ignore",
                "price": 242.50,
                "pe_ratio": 65.8,
                "position": "Pass - Valuation too high, competition intensifying",
                "unified_data": {"sector": "Automotive", "market_cap": 750000000000},
                "research_output": {"summary": "Tesla facing margin pressure", "key_points": ["Price cuts impacting margins", "Competition from BYD"]},
                "valuation_output": {"fair_value": 180, "upside": -25.8},
                "sentiment_output": {"score": 0.35, "summary": "Bearish"},
                "skeptic_output": {"concerns": ["Overvaluation", "Demand weakness", "Execution risk"]},
                "fact_check_output": {"verified": True, "confidence": 0.88},
                "trade_scorer_output": {"score": 45, "decision": "ignore"}
            }
        ]

        for analysis in analyses:
            # Create research run
            research_run = ResearchRun(
                stock_id=analysis["stock"].id,
                run_date=datetime.utcnow(),
                unified_data=analysis["unified_data"],
                research_output=analysis["research_output"],
                valuation_output=analysis["valuation_output"],
                sentiment_output=analysis["sentiment_output"],
                skeptic_output=analysis["skeptic_output"],
                fact_check_output=analysis["fact_check_output"],
                trade_scorer_output=analysis["trade_scorer_output"],
                status="completed",
                processing_time_seconds=45
            )
            session.add(research_run)
            await session.flush()

            # Create trade candidate
            candidate = TradeCandidate(
                research_run_id=research_run.id,
                stock_id=analysis["stock"].id,
                trade_score=analysis["trade_score"],
                decision=analysis["decision"],
                position_suggestion=analysis["position"],
                price_at_analysis=analysis["price"],
                pe_ratio=analysis["pe_ratio"],
                market_cap=analysis["unified_data"]["market_cap"]
            )
            session.add(candidate)

        # Create a sample paper trade for MSFT
        paper_trade = PaperTrade(
            stock_id=stocks[1].id,  # MSFT
            entry_date=datetime.utcnow(),
            entry_price=410.25,
            shares=10,
            status="open"
        )
        session.add(paper_trade)

        await session.commit()
        print("✅ Sample data created successfully!")
        print("\nCreated:")
        print("- 4 stocks (AAPL, MSFT, GOOGL, TSLA)")
        print("- 4 research analyses with full agent outputs")
        print("- 4 trade candidates (2 buy, 1 watchlist, 1 ignore)")
        print("- 1 open paper trade (MSFT)")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_sample_data())
