from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import logging

from app.core.orchestrator import ResearchOrchestrator

router = APIRouter()
logger = logging.getLogger(__name__)


class ResearchRequest(BaseModel):
    ticker: str


class ResearchResponse(BaseModel):
    ticker: str
    status: str
    trade_score: int | None = None
    decision: str | None = None
    processing_time: float
    message: str | None = None


@router.post("/research/run", response_model=ResearchResponse)
async def trigger_research(request: ResearchRequest):
    """
    Manually trigger research on a specific ticker.
    Runs the full 6-agent pipeline and returns results.
    """
    try:
        orchestrator = ResearchOrchestrator()
        result = await orchestrator.run_pipeline(request.ticker)

        if result["status"] == "failed":
            return ResearchResponse(
                ticker=result["ticker"],
                status="failed",
                processing_time=result["processing_time"],
                message=f"Analysis failed: {result.get('error', 'Unknown error')}"
            )

        return ResearchResponse(
            ticker=result["ticker"],
            status=result["status"],
            trade_score=result["trade_score"].final_trade_score if result.get("trade_score") else None,
            decision=result["trade_score"].decision if result.get("trade_score") else None,
            processing_time=result["processing_time"],
            message=f"Analysis completed successfully. Decision: {result['trade_score'].decision if result.get('trade_score') else 'N/A'}"
        )

    except Exception as e:
        logger.error(f"Research endpoint failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/research/status")
async def research_status():
    """Get system status."""
    return {
        "status": "operational",
        "agents": ["Research", "Valuation", "Sentiment", "Skeptic", "Fact Checker", "Trade Scorer"],
        "version": "1.0.0"
    }
