// ===== Trade Candidate Types =====

export interface TradeCandidate {
  id: number;
  ticker: string;
  company_name: string;
  created_at: string;
  trade_score: number;
  decision: 'buy' | 'watchlist' | 'ignore';
  position_suggestion: string;
  price_at_analysis: number;
  pe_ratio: number | null;
  research_summary: string;
  key_driver: string;
  key_risk: string;
  valuation_state: string;
  sentiment: string;
}

// ===== Agent Output Types =====

export interface ResearchOutput {
  business_summary: string;
  bullish_drivers: string[];
  bearish_risks: string[];
  key_catalysts: string[];
  outlook_score: number;
  confidence_score: number;
  time_horizon: 'short' | 'medium' | 'long';
  reasoning: string;
}

export interface ValuationOutput {
  current_valuation_metrics: Record<string, number>;
  sector_comparison: string;
  valuation_state: 'cheap' | 'fair' | 'expensive' | 'very_expensive';
  priced_in_assessment: string;
  reverse_expectation: string;
  valuation_score: number;
  reasoning: string;
}

export interface SentimentOutput {
  media_sentiment: 'very_negative' | 'negative' | 'neutral' | 'positive' | 'very_positive';
  analyst_activity: string;
  narrative_trend: string;
  hype_level: 'neglected' | 'normal' | 'elevated' | 'extreme';
  sentiment_score: number;
  reasoning: string;
}

export interface SkepticOutput {
  challenge_to_thesis: string;
  failure_scenarios: string[];
  hidden_risks: string[];
  overconfidence_warnings: string[];
  skeptic_score: number;
  reasoning: string;
}

export interface FactCheckError {
  claim: string;
  error: string;
  severity: 'critical' | 'moderate' | 'minor';
}

export interface FactCheckOutput {
  claims_checked: number;
  errors_found: FactCheckError[];
  contradictions: string[];
  data_quality_issues: string[];
  approved: boolean;
  reasoning: string;
}

export interface TradeScorerOutput {
  final_trade_score: number;
  decision: 'buy' | 'watchlist' | 'ignore';
  position_suggestion: string;
  key_factors: string[];
  reasoning: string;
}

// ===== Candidate Detail Type =====

export interface PriceDataPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CandidateDetail {
  candidate: TradeCandidate;
  research: ResearchOutput;
  valuation: ValuationOutput;
  sentiment: SentimentOutput;
  skeptic: SkepticOutput;
  fact_check: FactCheckOutput;
  trade_scorer: TradeScorerOutput;
  price_history: PriceDataPoint[];
}

// ===== Paper Trade Types =====

export interface PaperTrade {
  id: number;
  ticker: string;
  entry_date: string;
  entry_price: number;
  position_size_percent: number;
  shares: number;
  current_price: number | null;
  return_percent: number | null;
  status: 'open' | 'closed';
  exit_date: string | null;
  exit_price: number | null;
}

export interface CreatePaperTradeRequest {
  ticker: string;
  entry_price: number;
  position_size_percent: number;
  shares: number;
}

export interface PerformanceMetrics {
  total_trades: number;
  open_trades: number;
  closed_trades: number;
  win_rate: number;
  avg_return: number;
  total_return: number;
  sharpe_ratio: number | null;
  max_drawdown: number | null;
  best_trade: {
    ticker: string;
    return_percent: number;
  } | null;
  worst_trade: {
    ticker: string;
    return_percent: number;
  } | null;
}

// ===== API Response Types =====

export interface ApiError {
  message: string;
  detail?: string;
}
