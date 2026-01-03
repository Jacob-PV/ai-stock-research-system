'use client';

import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  ReferenceLine,
} from 'recharts';
import { Card } from '@/components/ui/card';
import { format } from 'date-fns';
import type { PriceDataPoint } from '@/types';

interface StockPriceChartProps {
  data: PriceDataPoint[];
  ticker: string;
}

export function StockPriceChart({ data, ticker }: StockPriceChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-sm text-slate-500">No price data available</p>
      </Card>
    );
  }

  // Calculate 52-week high and low
  const closes = data.map((d) => d.close);
  const high52Week = Math.max(...closes);
  const low52Week = Math.min(...closes);

  // Format data for chart
  const chartData = data.map((d) => ({
    ...d,
    date: new Date(d.date).getTime(),
    displayDate: format(new Date(d.date), 'MMM yyyy'),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: any[] }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg shadow-lg">
          <p className="text-sm text-slate-300 mb-1">{format(data.date, 'MMM dd, yyyy')}</p>
          <p className="font-mono text-base font-semibold">
            ${data.close.toFixed(2)}
          </p>
          <div className="text-xs text-slate-400 mt-1 space-y-0.5">
            <p>High: ${data.high.toFixed(2)}</p>
            <p>Low: ${data.low.toFixed(2)}</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="p-6">
      <h3 className="font-sans text-lg font-semibold text-slate-900 mb-4">
        Price History - {ticker}
      </h3>
      <div className="h-[400px] md:h-[300px] sm:h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(timestamp) => format(timestamp, 'MMM yy')}
              stroke="#64748b"
              style={{ fontSize: '12px', fontFamily: 'var(--font-source-sans)' }}
              tick={{ fill: '#64748b' }}
            />
            <YAxis
              domain={['auto', 'auto']}
              tickFormatter={(value) => `$${value.toFixed(0)}`}
              stroke="#64748b"
              style={{ fontSize: '12px', fontFamily: 'var(--font-jetbrains-mono)' }}
              tick={{ fill: '#64748b' }}
              orientation="right"
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={high52Week}
              stroke="#059669"
              strokeDasharray="5 5"
              label={{ value: '52W High', position: 'insideTopRight', fill: '#059669' }}
            />
            <ReferenceLine
              y={low52Week}
              stroke="#e11d48"
              strokeDasharray="5 5"
              label={{ value: '52W Low', position: 'insideBottomRight', fill: '#e11d48' }}
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke="#2563eb"
              strokeWidth={2}
              fill="url(#colorPrice)"
              dot={false}
              activeDot={{ r: 6, fill: '#2563eb', stroke: 'white', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <div>
          <span className="text-emerald-600">● </span>
          52-Week High: ${high52Week.toFixed(2)}
        </div>
        <div>
          <span className="text-rose-600">● </span>
          52-Week Low: ${low52Week.toFixed(2)}
        </div>
      </div>
    </Card>
  );
}
