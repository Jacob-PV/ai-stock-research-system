'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { getCandidateDetail } from '@/lib/api-client';
import { ScoreBadge } from '@/components/ScoreBadge';
import { DecisionBadge } from '@/components/DecisionBadge';
import { AgentOutputPanel } from '@/components/AgentOutputPanel';
import { StockPriceChart } from '@/components/StockPriceChart';
import { TradeScoreChart } from '@/components/TradeScoreChart';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileText,
  DollarSign,
  TrendingUp,
  Shield,
  CheckCircle,
  Target,
  AlertTriangle,
  TrendingDown,
  Clock,
} from 'lucide-react';
import { format } from 'date-fns';
import { AddTradeModal } from '@/components/AddTradeModal';

export default function StockDetailPage() {
  const params = useParams();
  const ticker = params?.ticker as string;
  const [activeTab, setActiveTab] = useState('overview');
  const [showTradeModal, setShowTradeModal] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['candidate', ticker],
    queryFn: () => getCandidateDetail(ticker.toUpperCase()),
    enabled: !!ticker,
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <LoadingSkeleton variant="detail" count={1} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <ErrorBanner
          message={`Failed to load details for ${ticker.toUpperCase()}. The stock may not have been analyzed yet.`}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) return null;

  const { candidate, research, valuation, sentiment, skeptic, fact_check, trade_scorer, price_history } = data;

  // Check for fact-checker veto
  const isVetoed = !fact_check.approved;

  return (
    <div className="space-y-8">
      {/* Veto Warning Banner */}
      {isVetoed && (
        <Card className="border-rose-600 bg-rose-50 p-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="font-sans text-lg font-semibold text-rose-900 mb-2">
                This candidate was rejected by Fact-Checker
              </h3>
              <p className="text-rose-800 mb-4">
                Critical errors were found during analysis. This stock should not be traded.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('fact-check')}
                className="border-rose-600 text-rose-600 hover:bg-rose-100"
              >
                View Fact Check Details
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex-1">
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
                {candidate.company_name}
              </h1>
              <div className="flex items-center gap-4 flex-wrap">
                <span className="font-mono text-2xl font-semibold text-slate-700">
                  {candidate.ticker}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl text-slate-900">
                    ${candidate.price_at_analysis.toFixed(2)}
                  </span>
                  {candidate.pe_ratio && (
                    <span className="text-sm text-slate-500">
                      P/E: {candidate.pe_ratio.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3 text-sm text-slate-500">
                <Clock className="w-4 h-4" />
                Last analyzed {format(new Date(candidate.created_at), 'MMM d, yyyy')}
              </div>
            </div>
            <div className="flex-shrink-0">
              <ScoreBadge score={candidate.trade_score} variant="circular" size="lg" />
            </div>
          </div>
        </div>

        {/* CTA Sidebar */}
        <Card className="lg:w-80 p-6 lg:sticky lg:top-8">
          <div className="space-y-4">
            <DecisionBadge decision={candidate.decision} className="w-full justify-center" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Position Suggestion:</span>
                <span className="font-mono font-medium">{trade_scorer.position_suggestion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Confidence:</span>
                <span className="font-mono font-medium">{research.confidence_score}/10</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Time Horizon:</span>
                <span className="font-medium capitalize">{research.time_horizon}</span>
              </div>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={() => setShowTradeModal(true)}
              disabled={isVetoed}
            >
              Add to Paper Portfolio
            </Button>

            {isVetoed && (
              <p className="text-xs text-rose-600 text-center">
                Cannot trade vetoed candidates
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Price Chart */}
      {price_history && price_history.length > 0 && (
        <Card className="p-6">
          <h2 className="font-sans text-xl font-semibold text-slate-900 mb-4">
            Price History (1 Year)
          </h2>
          <StockPriceChart data={price_history} ticker={candidate.ticker} />
        </Card>
      )}

      {/* Agent Analysis Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto bg-white border-b border-slate-200 rounded-none h-auto p-0">
          <TabsTrigger
            value="overview"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger
            value="valuation"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <DollarSign className="w-4 h-4" />
            <span className="hidden sm:inline">Valuation</span>
          </TabsTrigger>
          <TabsTrigger
            value="sentiment"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            <span className="hidden sm:inline">Sentiment</span>
          </TabsTrigger>
          <TabsTrigger
            value="red-team"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <Shield className="w-4 h-4" />
            <span className="hidden sm:inline">Red Team</span>
          </TabsTrigger>
          <TabsTrigger
            value="fact-check"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Fact Check</span>
          </TabsTrigger>
          <TabsTrigger
            value="trade-score"
            className="data-[state=active]:border-b-2 data-[state=active]:border-blue-600 rounded-none gap-2"
          >
            <Target className="w-4 h-4" />
            <span className="hidden sm:inline">Trade Score</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-6 space-y-6">
          <AgentOutputPanel title="Research Agent Analysis" icon={FileText}>
            <div className="space-y-6">
              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Business Summary
                </h3>
                <p className="text-slate-700 leading-relaxed">{research.business_summary}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-sans text-lg font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Bullish Drivers
                  </h3>
                  <ul className="space-y-2">
                    {research.bullish_drivers.map((driver, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-600 mt-1">•</span>
                        <span className="text-slate-700">{driver}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-sans text-lg font-semibold text-rose-700 mb-3 flex items-center gap-2">
                    <TrendingDown className="w-5 h-5" />
                    Bearish Risks
                  </h3>
                  <ul className="space-y-2">
                    {research.bearish_risks.map((risk, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-rose-600 mt-1">•</span>
                        <span className="text-slate-700">{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Key Catalysts
                </h3>
                <ul className="space-y-2">
                  {research.key_catalysts.map((catalyst, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-600 mt-1">•</span>
                      <span className="text-slate-700">{catalyst}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid md:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">Outlook Score</p>
                  <ScoreBadge score={research.outlook_score * 10} variant="pill" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">Confidence</p>
                  <ScoreBadge score={research.confidence_score * 10} variant="pill" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">Time Horizon</p>
                  <span className="font-mono text-sm font-semibold capitalize">
                    {research.time_horizon}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-sans text-sm font-semibold text-slate-700 mb-2">
                  AI Reasoning
                </h4>
                <p className="text-sm text-slate-600 italic">{research.reasoning}</p>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>

        {/* Valuation Tab */}
        <TabsContent value="valuation" className="mt-6 space-y-6">
          <AgentOutputPanel title="Valuation Analysis" icon={DollarSign}>
            <div className="space-y-6">
              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Current Valuation Metrics
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(valuation.current_valuation_metrics).map(([key, value]) => (
                    <div key={key} className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-xs font-medium text-slate-600 uppercase mb-1">
                        {key.replace(/_/g, ' ')}
                      </p>
                      <p className="font-mono text-xl font-bold text-slate-900">
                        {typeof value === 'number' ? value.toFixed(2) : value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Valuation State
                </h3>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-4 py-2 rounded-full font-semibold capitalize ${
                      valuation.valuation_state === 'cheap'
                        ? 'bg-emerald-100 text-emerald-700'
                        : valuation.valuation_state === 'fair'
                        ? 'bg-blue-100 text-blue-700'
                        : valuation.valuation_state === 'expensive'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {valuation.valuation_state.replace(/_/g, ' ')}
                  </span>
                  <ScoreBadge score={valuation.valuation_score * 10} variant="pill" />
                </div>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Sector Comparison
                </h3>
                <p className="text-slate-700 leading-relaxed">{valuation.sector_comparison}</p>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  What&apos;s Priced In?
                </h3>
                <p className="text-slate-700 leading-relaxed">{valuation.priced_in_assessment}</p>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Reverse Expectation
                </h3>
                <p className="text-slate-700 leading-relaxed">{valuation.reverse_expectation}</p>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-sans text-sm font-semibold text-slate-700 mb-2">
                  AI Reasoning
                </h4>
                <p className="text-sm text-slate-600 italic">{valuation.reasoning}</p>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>

        {/* Sentiment Tab */}
        <TabsContent value="sentiment" className="mt-6 space-y-6">
          <AgentOutputPanel title="Sentiment Analysis" icon={TrendingUp}>
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                    Media Sentiment
                  </h3>
                  <span
                    className={`inline-block px-4 py-2 rounded-full font-semibold capitalize ${
                      sentiment.media_sentiment.includes('positive')
                        ? 'bg-emerald-100 text-emerald-700'
                        : sentiment.media_sentiment === 'neutral'
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {sentiment.media_sentiment.replace(/_/g, ' ')}
                  </span>
                </div>

                <div>
                  <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                    Hype Level
                  </h3>
                  <span
                    className={`inline-block px-4 py-2 rounded-full font-semibold capitalize ${
                      sentiment.hype_level === 'neglected'
                        ? 'bg-slate-100 text-slate-700'
                        : sentiment.hype_level === 'normal'
                        ? 'bg-blue-100 text-blue-700'
                        : sentiment.hype_level === 'elevated'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {sentiment.hype_level}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Analyst Activity
                </h3>
                <p className="text-slate-700 leading-relaxed">{sentiment.analyst_activity}</p>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Narrative Trend
                </h3>
                <p className="text-slate-700 leading-relaxed">{sentiment.narrative_trend}</p>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <p className="text-sm font-medium text-slate-600 mb-2">Sentiment Score</p>
                <ScoreBadge score={sentiment.sentiment_score * 10} variant="pill" />
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-sans text-sm font-semibold text-slate-700 mb-2">
                  AI Reasoning
                </h4>
                <p className="text-sm text-slate-600 italic">{sentiment.reasoning}</p>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>

        {/* Red Team Tab */}
        <TabsContent value="red-team" className="mt-6 space-y-6">
          <AgentOutputPanel title="Skeptic (Red Team) Analysis" icon={Shield}>
            <div className="space-y-6">
              <div>
                <h3 className="font-sans text-lg font-semibold text-rose-700 mb-3">
                  Challenge to Thesis
                </h3>
                <p className="text-slate-700 leading-relaxed">{skeptic.challenge_to_thesis}</p>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-rose-700 mb-3">
                  Failure Scenarios
                </h3>
                <ul className="space-y-2">
                  {skeptic.failure_scenarios.map((scenario, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-rose-600 mt-1">•</span>
                      <span className="text-slate-700">{scenario}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-rose-700 mb-3">
                  Hidden Risks
                </h3>
                <ul className="space-y-2">
                  {skeptic.hidden_risks.map((risk, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-rose-600 mt-1">•</span>
                      <span className="text-slate-700">{risk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-amber-700 mb-3">
                  Overconfidence Warnings
                </h3>
                <ul className="space-y-2">
                  {skeptic.overconfidence_warnings.map((warning, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-600 mt-1">⚠</span>
                      <span className="text-slate-700">{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <p className="text-sm font-medium text-slate-600 mb-2">Skeptic Score (Lower is More Skeptical)</p>
                <ScoreBadge score={skeptic.skeptic_score * 10} variant="pill" />
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-sans text-sm font-semibold text-slate-700 mb-2">
                  AI Reasoning
                </h4>
                <p className="text-sm text-slate-600 italic">{skeptic.reasoning}</p>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>

        {/* Fact Check Tab */}
        <TabsContent value="fact-check" className="mt-6 space-y-6">
          <AgentOutputPanel
            title="Fact-Checker Analysis"
            icon={CheckCircle}
            status={fact_check.approved ? 'approved' : 'vetoed'}
          >
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-slate-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-slate-600 mb-1">Claims Checked</p>
                  <p className="font-mono text-3xl font-bold text-slate-900">
                    {fact_check.claims_checked}
                  </p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-slate-600 mb-1">Errors Found</p>
                  <p className="font-mono text-3xl font-bold text-rose-600">
                    {fact_check.errors_found.length}
                  </p>
                </div>
              </div>

              {fact_check.errors_found.length > 0 && (
                <div>
                  <h3 className="font-sans text-lg font-semibold text-rose-700 mb-3">
                    Errors Found
                  </h3>
                  <div className="space-y-4">
                    {fact_check.errors_found.map((error, i) => (
                      <div
                        key={i}
                        className={`p-4 rounded-lg border-l-4 ${
                          error.severity === 'critical'
                            ? 'bg-rose-50 border-rose-600'
                            : error.severity === 'moderate'
                            ? 'bg-amber-50 border-amber-600'
                            : 'bg-blue-50 border-blue-600'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-semibold uppercase ${
                              error.severity === 'critical'
                                ? 'bg-rose-600 text-white'
                                : error.severity === 'moderate'
                                ? 'bg-amber-600 text-white'
                                : 'bg-blue-600 text-white'
                            }`}
                          >
                            {error.severity}
                          </span>
                          <div className="flex-1">
                            <p className="font-medium text-slate-900 mb-1">Claim:</p>
                            <p className="text-slate-700 mb-2">{error.claim}</p>
                            <p className="font-medium text-slate-900 mb-1">Error:</p>
                            <p className="text-slate-700">{error.error}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fact_check.contradictions.length > 0 && (
                <div>
                  <h3 className="font-sans text-lg font-semibold text-amber-700 mb-3">
                    Contradictions Found
                  </h3>
                  <ul className="space-y-2">
                    {fact_check.contradictions.map((contradiction, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600 mt-1">⚠</span>
                        <span className="text-slate-700">{contradiction}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {fact_check.data_quality_issues.length > 0 && (
                <div>
                  <h3 className="font-sans text-lg font-semibold text-slate-700 mb-3">
                    Data Quality Issues
                  </h3>
                  <ul className="space-y-2">
                    {fact_check.data_quality_issues.map((issue, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-slate-600 mt-1">•</span>
                        <span className="text-slate-700">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200">
                <div
                  className={`p-4 rounded-lg ${
                    fact_check.approved ? 'bg-emerald-50' : 'bg-rose-50'
                  }`}
                >
                  <p className="font-sans text-lg font-semibold mb-2">
                    {fact_check.approved ? (
                      <span className="text-emerald-700 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        Analysis Approved
                      </span>
                    ) : (
                      <span className="text-rose-700 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Analysis Rejected
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-slate-700 italic">{fact_check.reasoning}</p>
                </div>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>

        {/* Trade Score Tab */}
        <TabsContent value="trade-score" className="mt-6 space-y-6">
          <AgentOutputPanel title="Trade Score Breakdown" icon={Target}>
            <div className="space-y-6">
              <div className="flex items-center justify-center">
                <ScoreBadge score={trade_scorer.final_trade_score} variant="circular" size="lg" />
              </div>

              <div className="bg-slate-50 p-6 rounded-lg">
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Final Decision
                </h3>
                <div className="flex items-center gap-4">
                  <DecisionBadge decision={trade_scorer.decision} />
                  <span className="font-mono text-lg font-semibold">
                    {trade_scorer.position_suggestion}
                  </span>
                </div>
              </div>

              {/* Score Breakdown Chart */}
              <div>
                <TradeScoreChart
                  scores={{
                    research: research.outlook_score,
                    valuation: valuation.valuation_score,
                    sentiment: sentiment.sentiment_score,
                    skeptic: skeptic.skeptic_score,
                    confidence: research.confidence_score,
                  }}
                />
              </div>

              <div>
                <h3 className="font-sans text-lg font-semibold text-slate-900 mb-3">
                  Key Factors
                </h3>
                <ul className="space-y-2">
                  {trade_scorer.key_factors.map((factor, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-600 mt-1">•</span>
                      <span className="text-slate-700">{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-sans text-sm font-semibold text-slate-700 mb-2">
                  AI Reasoning
                </h4>
                <p className="text-sm text-slate-600 italic">{trade_scorer.reasoning}</p>
              </div>
            </div>
          </AgentOutputPanel>
        </TabsContent>
      </Tabs>

      {/* Add Trade Modal */}
      <AddTradeModal
        isOpen={showTradeModal}
        onClose={() => setShowTradeModal(false)}
        ticker={candidate.ticker}
        companyName={candidate.company_name}
        currentPrice={candidate.price_at_analysis}
        tradeScore={candidate.trade_score}
        positionSuggestion={trade_scorer.position_suggestion}
      />
    </div>
  );
}
