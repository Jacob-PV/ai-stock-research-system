from datetime import datetime
from app.models.schemas.data_input import (
    EarningsDataSchema, EarningsHistoryItem,
    ConsensusEstimates, EarningsTranscript
)


class EarningsCollector:
    """Collects earnings data (simplified for MVP)."""

    async def collect(self, ticker: str) -> EarningsDataSchema:
        # For MVP, return empty data structure
        # In production, would use Finnhub paid tier or alternative source
        return EarningsDataSchema(
            last_earnings_date=datetime.now(),
            next_earnings_date=None,
            earnings_history=[],
            consensus_estimates=ConsensusEstimates(
                eps_next_quarter=None,
                eps_next_year=None,
                revenue_next_quarter=None,
                analyst_count=0
            ),
            transcripts=[]
        )
