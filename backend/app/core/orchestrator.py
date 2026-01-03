from datetime import datetime
import logging
from app.data.aggregator import DataAggregator
from app.agents.research_agent import ResearchAgent
from app.agents.valuation_agent import ValuationAgent
from app.agents.sentiment_agent import SentimentAgent
from app.agents.skeptic_agent import SkepticAgent
from app.agents.fact_checker_agent import FactCheckerAgent
from app.core.trade_scorer import TradeScorer
from app.services.llm_service import LLMService

logger = logging.getLogger(__name__)


class ResearchOrchestrator:
    """Orchestrates the full research pipeline."""

    def __init__(self, hybrid_data_service):
        self.data_aggregator = DataAggregator(hybrid_data_service)
        self.llm = LLMService()

        # Initialize agents
        self.research_agent = ResearchAgent(self.llm)
        self.valuation_agent = ValuationAgent(self.llm)
        self.sentiment_agent = SentimentAgent(self.llm)
        self.skeptic_agent = SkepticAgent(self.llm)
        self.fact_checker_agent = FactCheckerAgent(self.llm)
        self.trade_scorer = TradeScorer()

    async def run_pipeline(self, ticker: str) -> dict:
        """
        Run full multi-agent pipeline for a ticker.

        Returns dict with status, outputs, and final score.
        """
        start_time = datetime.utcnow()

        try:
            # Step 1: Collect data
            logger.info(f"Collecting data for {ticker}")
            unified_data = await self.data_aggregator.aggregate(ticker)

            # Step 2: Research Agent
            logger.info(f"Running Research Agent for {ticker}")
            research_output = await self.research_agent.analyze(unified_data)

            # Step 3: Valuation Agent
            logger.info(f"Running Valuation Agent for {ticker}")
            valuation_output = await self.valuation_agent.analyze(
                unified_data,
                prior_outputs={"research": research_output}
            )

            # Step 4: Sentiment Agent
            logger.info(f"Running Sentiment Agent for {ticker}")
            sentiment_output = await self.sentiment_agent.analyze(
                unified_data,
                prior_outputs={"research": research_output, "valuation": valuation_output}
            )

            # Step 5: Skeptic Agent
            logger.info(f"Running Skeptic Agent for {ticker}")
            skeptic_output = await self.skeptic_agent.analyze(
                unified_data,
                prior_outputs={
                    "research": research_output,
                    "valuation": valuation_output,
                    "sentiment": sentiment_output
                }
            )

            # Step 6: Fact Checker Agent
            logger.info(f"Running Fact Checker Agent for {ticker}")
            fact_check_output = await self.fact_checker_agent.analyze(
                unified_data,
                prior_outputs={
                    "research": research_output,
                    "valuation": valuation_output,
                    "sentiment": sentiment_output,
                    "skeptic": skeptic_output
                }
            )

            # Step 7: Trade Scorer
            logger.info(f"Calculating trade score for {ticker}")
            trade_score_output = self.trade_scorer.calculate(
                research=research_output,
                valuation=valuation_output,
                sentiment=sentiment_output,
                skeptic=skeptic_output,
                fact_check=fact_check_output
            )

            # Determine final status
            status = "vetoed" if not fact_check_output.approved else "completed"

            # Calculate processing time
            processing_time = (datetime.utcnow() - start_time).total_seconds()

            return {
                "ticker": ticker,
                "status": status,
                "unified_data": unified_data,
                "research": research_output,
                "valuation": valuation_output,
                "sentiment": sentiment_output,
                "skeptic": skeptic_output,
                "fact_check": fact_check_output,
                "trade_score": trade_score_output,
                "processing_time": processing_time
            }

        except Exception as e:
            logger.error(f"Pipeline failed for {ticker}: {e}")
            processing_time = (datetime.utcnow() - start_time).total_seconds()

            return {
                "ticker": ticker,
                "status": "failed",
                "error": str(e),
                "processing_time": processing_time
            }
