'use client';

import { useQuery } from '@tanstack/react-query';
import { getTradeCandidates } from '@/lib/api-client';
import { CandidateCard } from '@/components/CandidateCard';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { EmptyState } from '@/components/EmptyState';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { TrendingUp, BarChart3, Target } from 'lucide-react';

export default function DashboardPage() {
  const { data: candidates, isLoading, error, refetch } = useQuery({
    queryKey: ['candidates'],
    queryFn: () => getTradeCandidates({ limit: 10 }),
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
            Dashboard
          </h1>
          <p className="text-slate-600">AI-powered stock research and analysis</p>
        </div>
        <LoadingSkeleton variant="card" count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">Dashboard</h1>
        <ErrorBanner
          message="Failed to load trade candidates. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!candidates || candidates.length === 0) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">Dashboard</h1>
        <EmptyState variant="no-candidates" />
      </div>
    );
  }

  const avgScore = candidates.reduce((acc, c) => acc + c.trade_score, 0) / candidates.length;
  const buyCount = candidates.filter((c) => c.decision === 'buy').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
          Dashboard
        </h1>
        <p className="text-slate-600">AI-powered stock research and analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                Total Candidates
              </p>
              <p className="font-display text-3xl font-bold text-slate-900">
                {candidates.length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
              <Target className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                Average Score
              </p>
              <p className="font-mono text-3xl font-bold text-slate-900">
                {avgScore.toFixed(0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                Buy Recommendations
              </p>
              <p className="font-display text-3xl font-bold text-slate-900">
                {buyCount}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Top Candidates
        </h2>
        <Link href="/candidates">
          <Button variant="outline">View All</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {candidates.slice(0, 6).map((candidate) => (
          <CandidateCard key={candidate.id} candidate={candidate} />
        ))}
      </div>
    </div>
  );
}
