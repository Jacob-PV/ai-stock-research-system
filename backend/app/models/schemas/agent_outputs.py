from pydantic import BaseModel
from typing import Literal


class ResearchOutput(BaseModel):
    business_summary: str
    bullish_drivers: list[str]
    bearish_risks: list[str]
    key_catalysts: list[str]
    outlook_score: int  # 1-10
    confidence_score: int  # 1-10
    time_horizon: Literal["short", "medium", "long"]
    reasoning: str


class ValuationOutput(BaseModel):
    current_valuation_metrics: dict[str, float]
    sector_comparison: str
    valuation_state: Literal["cheap", "fair", "expensive", "very_expensive"]
    priced_in_assessment: str
    reverse_expectation: str
    valuation_score: int  # 1-10
    reasoning: str


class SentimentOutput(BaseModel):
    media_sentiment: Literal["very_negative", "negative", "neutral", "positive", "very_positive"]
    analyst_activity: str
    narrative_trend: str
    hype_level: Literal["neglected", "normal", "elevated", "extreme"]
    sentiment_score: int  # 1-10 (contrarian)
    reasoning: str


class SkepticOutput(BaseModel):
    challenge_to_thesis: str
    failure_scenarios: list[str]
    hidden_risks: list[str]
    overconfidence_warnings: list[str]
    skeptic_score: int  # 1-10 (10 = many concerns)
    reasoning: str


class FactCheckError(BaseModel):
    claim: str
    error: str
    severity: Literal["critical", "moderate", "minor"]


class FactCheckOutput(BaseModel):
    claims_checked: int
    errors_found: list[FactCheckError]
    contradictions: list[str]
    data_quality_issues: list[str]
    approved: bool
    reasoning: str


class TradeScorerOutput(BaseModel):
    final_trade_score: int  # 0-100
    decision: Literal["buy", "watchlist", "ignore"]
    position_suggestion: str
    key_factors: list[str]
    reasoning: str
