'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTradeCandidates } from '@/lib/api-client';
import { CandidateCard } from '@/components/CandidateCard';
import { ScoreBadge } from '@/components/ScoreBadge';
import { DecisionBadge } from '@/components/DecisionBadge';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBanner } from '@/components/ErrorBanner';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Search,
  Clock,
} from 'lucide-react';
import { format } from 'date-fns';

type SortField = 'ticker' | 'company_name' | 'trade_score' | 'decision' | 'price_at_analysis' | 'pe_ratio' | 'created_at';
type SortDirection = 'asc' | 'desc';

export default function CandidatesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('trade_score');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const { data: candidates, isLoading, error, refetch } = useQuery({
    queryKey: ['candidates'],
    queryFn: () => getTradeCandidates(),
  });

  const filteredAndSortedCandidates = useMemo(() => {
    if (!candidates) return [];

    let filtered = candidates;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.ticker.toLowerCase().includes(query) ||
          c.company_name.toLowerCase().includes(query)
      );
    }

    // Apply decision filter
    if (decisionFilter !== 'all') {
      filtered = filtered.filter((c) => c.decision === decisionFilter);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aValue: string | number | null = a[sortField];
      let bValue: string | number | null = b[sortField];

      // Handle null values
      if (aValue === null) return 1;
      if (bValue === null) return -1;

      // String comparison
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [candidates, searchQuery, decisionFilter, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4 text-slate-400" />;
    }
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4 text-blue-600" />
    ) : (
      <ChevronDown className="w-4 h-4 text-blue-600" />
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
            Trade Candidates
          </h1>
          <p className="text-slate-600">Browse and filter AI-analyzed stocks</p>
        </div>
        <LoadingSkeleton variant="table" count={10} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">
          Trade Candidates
        </h1>
        <ErrorBanner
          message="Failed to load candidates. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!candidates || candidates.length === 0) {
    return (
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-bold text-slate-900">
          Trade Candidates
        </h1>
        <EmptyState variant="no-candidates" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold text-slate-900 mb-2">
          Trade Candidates
        </h1>
        <p className="text-slate-600">
          Browse and filter AI-analyzed stocks ({filteredAndSortedCandidates.length}{' '}
          {filteredAndSortedCandidates.length === 1 ? 'candidate' : 'candidates'})
        </p>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by ticker or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Decision Filter */}
          <div className="flex gap-2">
            <Button
              variant={decisionFilter === 'all' ? 'default' : 'outline'}
              onClick={() => setDecisionFilter('all')}
              size="sm"
            >
              All
            </Button>
            <Button
              variant={decisionFilter === 'buy' ? 'default' : 'outline'}
              onClick={() => setDecisionFilter('buy')}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Buy
            </Button>
            <Button
              variant={decisionFilter === 'watchlist' ? 'default' : 'outline'}
              onClick={() => setDecisionFilter('watchlist')}
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Watchlist
            </Button>
            <Button
              variant={decisionFilter === 'ignore' ? 'default' : 'outline'}
              onClick={() => setDecisionFilter('ignore')}
              size="sm"
            >
              Pass
            </Button>
          </div>
        </div>
      </Card>

      {filteredAndSortedCandidates.length === 0 ? (
        <Card className="p-12">
          <EmptyState
            variant="no-results"
            onAction={() => {
              setSearchQuery('');
              setDecisionFilter('all');
            }}
          />
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('ticker')}
                    >
                      <div className="flex items-center gap-2">
                        Ticker
                        <SortIcon field="ticker" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('company_name')}
                    >
                      <div className="flex items-center gap-2">
                        Company
                        <SortIcon field="company_name" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('trade_score')}
                    >
                      <div className="flex items-center gap-2">
                        Score
                        <SortIcon field="trade_score" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('decision')}
                    >
                      <div className="flex items-center gap-2">
                        Decision
                        <SortIcon field="decision" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('price_at_analysis')}
                    >
                      <div className="flex items-center gap-2">
                        Price
                        <SortIcon field="price_at_analysis" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors hidden lg:table-cell"
                      onClick={() => handleSort('pe_ratio')}
                    >
                      <div className="flex items-center gap-2">
                        P/E Ratio
                        <SortIcon field="pe_ratio" />
                      </div>
                    </TableHead>
                    <TableHead className="hidden xl:table-cell">Key Driver</TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 transition-colors"
                      onClick={() => handleSort('created_at')}
                    >
                      <div className="flex items-center gap-2">
                        Last Updated
                        <SortIcon field="created_at" />
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedCandidates.map((candidate) => (
                    <TableRow
                      key={candidate.id}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={() => (window.location.href = `/stock/${candidate.ticker}`)}
                    >
                      <TableCell className="font-mono font-semibold text-base">
                        {candidate.ticker}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {candidate.company_name}
                      </TableCell>
                      <TableCell>
                        <ScoreBadge score={candidate.trade_score} variant="bar" />
                      </TableCell>
                      <TableCell>
                        <DecisionBadge decision={candidate.decision} />
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        ${candidate.price_at_analysis.toFixed(2)}
                      </TableCell>
                      <TableCell className="font-mono text-sm hidden lg:table-cell">
                        {candidate.pe_ratio ? candidate.pe_ratio.toFixed(2) : 'N/A'}
                      </TableCell>
                      <TableCell className="max-w-md truncate text-sm text-slate-600 hidden xl:table-cell">
                        {candidate.key_driver}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(candidate.created_at), 'MMM d, yyyy')}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden grid grid-cols-1 gap-4">
            {filteredAndSortedCandidates.map((candidate) => (
              <CandidateCard key={candidate.id} candidate={candidate} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
