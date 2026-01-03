from fastapi import APIRouter, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import Optional
import logging

from app.models.db_session import get_db
from app.models.database import TradeCandidate, ResearchRun, Stock

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/candidates")
async def get_candidates(
    decision: Optional[str] = None,
    min_score: Optional[int] = None,
    limit: int = Query(100, le=500)
):
    """
    Get list of analyzed stock candidates.
    """
    try:
        async for db in get_db():
            # Build query - join with Stock table
            query = (
                select(TradeCandidate, Stock)
                .join(Stock, TradeCandidate.stock_id == Stock.id)
                .order_by(desc(TradeCandidate.created_at))
            )

            # Apply filters
            if decision:
                query = query.where(TradeCandidate.decision == decision)
            if min_score is not None:
                query = query.where(TradeCandidate.trade_score >= min_score)

            # Apply limit
            query = query.limit(limit)

            # Execute query
            result = await db.execute(query)
            rows = result.all()

            # Transform to response format
            candidates = []
            for candidate, stock in rows:
                candidates.append({
                    "id": candidate.id,
                    "ticker": stock.ticker,
                    "company_name": stock.company_name or stock.ticker,
                    "trade_score": candidate.trade_score,
                    "decision": candidate.decision,
                    "price_at_analysis": float(candidate.price_at_analysis) if candidate.price_at_analysis else 0.0,
                    "pe_ratio": float(candidate.pe_ratio) if candidate.pe_ratio else None,
                    "key_driver": candidate.position_suggestion or "Analysis available",
                    "created_at": candidate.created_at.isoformat()
                })

            return candidates

    except Exception as e:
        logger.error(f"Failed to get candidates: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/candidates/{ticker}")
async def get_candidate_detail(ticker: str):
    """
    Get detailed analysis for a specific ticker.
    """
    try:
        async for db in get_db():
            # Get most recent analysis for this ticker
            query = (
                select(TradeCandidate, Stock, ResearchRun)
                .join(Stock, TradeCandidate.stock_id == Stock.id)
                .join(ResearchRun, TradeCandidate.research_run_id == ResearchRun.id)
                .where(Stock.ticker == ticker.upper())
                .order_by(desc(TradeCandidate.created_at))
                .limit(1)
            )

            result = await db.execute(query)
            row = result.first()

            if not row:
                raise HTTPException(status_code=404, detail=f"No analysis found for {ticker}")

            candidate, stock, research_run = row

            # Return detailed response
            return {
                "id": candidate.id,
                "ticker": stock.ticker,
                "company_name": stock.company_name or stock.ticker,
                "trade_score": candidate.trade_score,
                "decision": candidate.decision,
                "price_at_analysis": float(candidate.price_at_analysis) if candidate.price_at_analysis else 0.0,
                "pe_ratio": float(candidate.pe_ratio) if candidate.pe_ratio else None,
                "key_driver": candidate.position_suggestion,
                "created_at": candidate.created_at.isoformat(),

                # Full agent outputs from research run
                "research_output": research_run.research_output,
                "valuation_output": research_run.valuation_output,
                "sentiment_output": research_run.sentiment_output,
                "skeptic_output": research_run.skeptic_output,
                "fact_check_output": research_run.fact_check_output,
                "trade_scorer_output": research_run.trade_scorer_output,

                # Metadata
                "processing_time": research_run.processing_time_seconds,
                "status": research_run.status
            }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get candidate detail for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
