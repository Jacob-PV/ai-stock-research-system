'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPaperTrades, getPerformanceMetrics } from '@/lib/api-client';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { EmptyState } from '@/components/EmptyState';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

export default function TradesPage() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');

  const { data: trades, isLoading: tradesLoading, error: tradesError, refetch: refetchTrades } = useQuery({
    queryKey: ['paper-trades'],
    queryFn: () => getPaperTrades(),
  });

  const { data: metrics, isLoading: metricsLoading, error: metricsError } = useQuery({
    queryKey: ['performance-metrics'],
    queryFn: () => getPerformanceMetrics(),
  });

  const filteredTrades = trades?.filter((trade) => {
    if (statusFilter === 'all') return true;
    return trade.status === statusFilter;
  });

  if (tradesLoading || metricsLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
            Paper Trades
          </h1>
          <p className="text-slate-600">Track your virtual portfolio performance</p>
        </div>
        <LoadingSkeleton variant="card" count={6} />
      </div>
    );
  }

  if (tradesError || metricsError) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">Paper Trades</h1>
        <ErrorBanner
          message="Failed to load paper trades. Please try again."
          onRetry={() => refetchTrades()}
        />
      </div>
    );
  }

  if (!trades || trades.length === 0) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">Paper Trades</h1>
        <EmptyState
          variant="no-trades"
          onAction={() => (window.location.href = '/candidates')}
        />
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
          Paper Trades
        </h1>
        <p className="text-slate-600">
          Track your virtual portfolio performance ({filteredTrades?.length || 0}{' '}
          {statusFilter === 'all' ? '' : statusFilter} {filteredTrades?.length === 1 ? 'position' : 'positions'})
        </p>
      </div>

      {/* Performance Metrics */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Target className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Total Return
                </p>
                <p
                  className={`font-mono text-2xl font-bold ${
                    metrics.total_return >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatPercent(metrics.total_return)}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Award className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Win Rate
                </p>
                <p className="font-mono text-2xl font-bold text-slate-900">
                  {metrics.win_rate.toFixed(0)}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Total Trades
                </p>
                <p className="font-display text-2xl font-bold text-slate-900">
                  {metrics.total_trades}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Open Positions
                </p>
                <p className="font-display text-2xl font-bold text-slate-900">
                  {metrics.open_trades}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <TrendingDown className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Closed Positions
                </p>
                <p className="font-display text-2xl font-bold text-slate-900">
                  {metrics.closed_trades}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                <Target className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Avg Return
                </p>
                <p
                  className={`font-mono text-2xl font-bold ${
                    metrics.avg_return >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatPercent(metrics.avg_return)}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Best/Worst Trades */}
      {metrics && (metrics.best_trade || metrics.worst_trade) && (
        <div className="grid md:grid-cols-2 gap-6">
          {metrics.best_trade && (
            <Card className="p-6 border-emerald-200 bg-emerald-50">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-600 flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-emerald-600 uppercase tracking-wide mb-1">
                    Best Trade
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900">
                    {metrics.best_trade.ticker}
                  </p>
                  <p className="font-mono text-xl font-semibold text-emerald-600">
                    {formatPercent(metrics.best_trade.return_percent)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {metrics.worst_trade && (
            <Card className="p-6 border-rose-200 bg-rose-50">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-rose-600 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-rose-600 uppercase tracking-wide mb-1">
                    Worst Trade
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900">
                    {metrics.worst_trade.ticker}
                  </p>
                  <p className="font-mono text-xl font-semibold text-rose-600">
                    {formatPercent(metrics.worst_trade.return_percent)}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Status Filter */}
      <Card className="p-4">
        <div className="flex gap-2">
          <Button
            variant={statusFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('all')}
            size="sm"
          >
            All Positions
          </Button>
          <Button
            variant={statusFilter === 'open' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('open')}
            size="sm"
          >
            Open ({metrics?.open_trades || 0})
          </Button>
          <Button
            variant={statusFilter === 'closed' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('closed')}
            size="sm"
          >
            Closed ({metrics?.closed_trades || 0})
          </Button>
        </div>
      </Card>

      {/* Trades Table */}
      {filteredTrades && filteredTrades.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Ticker</TableHead>
                <TableHead>Entry Date</TableHead>
                <TableHead className="text-right">Entry Price</TableHead>
                <TableHead className="text-right">Current/Exit Price</TableHead>
                <TableHead className="text-right">Shares</TableHead>
                <TableHead className="text-right">Position Size</TableHead>
                <TableHead className="text-right">Return</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTrades.map((trade) => (
                <TableRow key={trade.id} className="hover:bg-slate-50 transition-colors">
                  <TableCell>
                    <Link
                      href={`/stock/${trade.ticker}`}
                      className="font-mono font-semibold text-base text-blue-600 hover:underline"
                    >
                      {trade.ticker}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">
                    {format(new Date(trade.entry_date), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {formatCurrency(trade.entry_price)}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {trade.status === 'open'
                      ? trade.current_price
                        ? formatCurrency(trade.current_price)
                        : 'N/A'
                      : trade.exit_price
                      ? formatCurrency(trade.exit_price)
                      : 'N/A'}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {trade.shares}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-right">
                    {trade.position_size_percent.toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right">
                    {trade.return_percent !== null ? (
                      <span
                        className={`font-mono text-sm font-semibold ${
                          trade.return_percent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {formatPercent(trade.return_percent)}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-sm">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                        trade.status === 'open'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {trade.status === 'open' ? 'Open' : 'Closed'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Link href={`/stock/${trade.ticker}`}>
                      <Button variant="ghost" size="sm">
                        View Analysis
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Card className="p-12">
          <EmptyState
            variant="no-results"
            onAction={statusFilter !== 'all' ? () => setStatusFilter('all') : undefined}
            actionLabel={statusFilter !== 'all' ? 'View All Positions' : undefined}
          />
        </Card>
      )}
    </div>
  );
}
