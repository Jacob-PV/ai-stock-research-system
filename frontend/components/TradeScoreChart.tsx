'use client';

import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Card } from '@/components/ui/card';

interface TradeScoreChartProps {
  scores: {
    research: number;
    valuation: number;
    sentiment: number;
    skeptic: number;
    confidence: number;
  };
}

export function TradeScoreChart({ scores }: TradeScoreChartProps) {
  const chartData = [
    { agent: 'Research', score: scores.research, fullMark: 10 },
    { agent: 'Valuation', score: scores.valuation, fullMark: 10 },
    { agent: 'Sentiment', score: scores.sentiment, fullMark: 10 },
    { agent: 'Skeptic (Inv)', score: 10 - scores.skeptic, fullMark: 10 }, // Inverted
    { agent: 'Confidence', score: scores.confidence, fullMark: 10 },
  ];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: any[] }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg shadow-lg">
          <p className="text-sm text-slate-300 mb-1">{data.agent}</p>
          <p className="font-mono text-base font-semibold">
            {data.agent.includes('Inv') ? `${10 - data.score}/10` : `${data.score}/10`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="p-6">
      <h3 className="font-sans text-lg font-semibold text-slate-900 mb-4">
        Agent Score Breakdown
      </h3>
      <div className="h-[400px] md:h-[300px] sm:h-[250px] flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis
              dataKey="agent"
              tick={{ fill: '#64748b', fontSize: 12, fontFamily: 'var(--font-source-sans)' }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 10]}
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'var(--font-jetbrains-mono)' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#2563eb"
              fill="#2563eb"
              fillOpacity={0.2}
              strokeWidth={2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
          {Object.entries(scores).map(([key, value]) => (
            <div key={key} className="bg-slate-50 p-2 rounded">
              <div className="text-slate-600 capitalize mb-1">
                {key === 'skeptic' ? 'Skeptic (Inv)' : key}
              </div>
              <div className="font-mono font-semibold text-slate-900">
                {key === 'skeptic' ? `${10 - value}/10` : `${value}/10`}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 text-center">
          Note: Skeptic score is inverted (lower skepticism = higher contribution)
        </p>
      </div>
    </Card>
  );
}
