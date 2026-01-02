from app.models.schemas.agent_outputs import (
    ResearchOutput, ValuationOutput, SentimentOutput,
    SkepticOutput, FactCheckOutput, TradeScorerOutput
)


class TradeScorer:
    """Composite scorer - combines all agent outputs into final decision."""

    def calculate(
        self,
        research: ResearchOutput,
        valuation: ValuationOutput,
        sentiment: SentimentOutput,
        skeptic: SkepticOutput,
        fact_check: FactCheckOutput
    ) -> TradeScorerOutput:
        """Calculate final trade score and decision."""

        # Immediate veto if fact-checker rejects
        if not fact_check.approved:
            return TradeScorerOutput(
                final_trade_score=0,
                decision="ignore",
                position_suggestion="Do not trade - fact-checker veto",
                key_factors=["Fact-checker found critical errors"],
                reasoning="Analysis rejected by fact-checker due to critical errors."
            )

        # Calculate base score
        base_score = (
            research.outlook_score * 0.25 +
            valuation.valuation_score * 0.30 +
            sentiment.sentiment_score * 0.15 +
            (10 - skeptic.skeptic_score) * 0.20 +  # Invert skeptic
            research.confidence_score * 0.10
        ) * 10  # Scale to 0-100

        # Apply penalties
        final_score = int(base_score)

        # Critical errors penalty
        critical_errors = len([e for e in fact_check.errors_found if e.severity == "critical"])
        if critical_errors > 0:
            final_score = max(0, final_score - 30)

        # High skeptic penalty
        if skeptic.skeptic_score >= 8:
            final_score = max(0, final_score - 20)

        # Determine decision
        if final_score >= 70:
            decision = "buy"
        elif final_score >= 50:
            decision = "watchlist"
        else:
            decision = "ignore"

        # Position sizing
        position_suggestion = self._suggest_position_size(final_score, research.confidence_score)

        # Key factors
        key_factors = []
        if research.outlook_score >= 8:
            key_factors.append("Strong business outlook")
        if valuation.valuation_score >= 8:
            key_factors.append("Attractive valuation")
        if sentiment.sentiment_score >= 8:
            key_factors.append("Unloved by market (contrarian opportunity)")
        if skeptic.skeptic_score <= 3:
            key_factors.append("Robust thesis, minimal red flags")

        reasoning = f"Composite score of {final_score}/100 based on: Research ({research.outlook_score}/10), Valuation ({valuation.valuation_score}/10), Sentiment ({sentiment.sentiment_score}/10), Skeptic ({10-skeptic.skeptic_score}/10 inverted), Confidence ({research.confidence_score}/10)."

        return TradeScorerOutput(
            final_trade_score=final_score,
            decision=decision,
            position_suggestion=position_suggestion,
            key_factors=key_factors or ["Analysis complete"],
            reasoning=reasoning
        )

    def _suggest_position_size(self, score: int, confidence: int) -> str:
        """Suggest position size based on score and confidence."""
        if score >= 90 and confidence >= 8:
            return "3-5% position"
        elif score >= 80 and confidence >= 7:
            return "2-3% position"
        elif score >= 70:
            return "1-2% position"
        else:
            return "Watchlist only, no position"
