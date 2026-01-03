import Link from 'next/link';
import { Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ScoreBadge } from './ScoreBadge';
import { DecisionBadge } from './DecisionBadge';
import { formatDistanceToNow } from 'date-fns';
import type { TradeCandidate } from '@/types';
import { cn } from '@/lib/utils';

interface CandidateCardProps {
  candidate: TradeCandidate;
  className?: string;
}

export function CandidateCard({ candidate, className }: CandidateCardProps) {
  return (
    <Link href={`/stock/${candidate.ticker}`}>
      <Card
        className={cn(
          'p-6 hover:shadow-md hover:border-slate-300 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer min-h-[200px] flex flex-col',
          className
        )}
        role="article"
        aria-label={`${candidate.company_name} - Trade Score ${candidate.trade_score} - ${candidate.decision}`}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-2xl font-bold text-slate-900 mb-1">
              {candidate.ticker}
            </h3>
            <p className="text-base text-slate-600 truncate">{candidate.company_name}</p>
          </div>
          <div className="flex-shrink-0 ml-4">
            <ScoreBadge score={candidate.trade_score} variant="circular" size="md" />
          </div>
        </div>

        <div className="mt-2 mb-3">
          <DecisionBadge decision={candidate.decision} />
        </div>

        <p className="text-sm text-slate-700 line-clamp-2 flex-grow mb-3">
          {candidate.key_driver}
        </p>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-auto">
          <Clock className="w-3 h-3" />
          <time dateTime={candidate.created_at}>
            {formatDistanceToNow(new Date(candidate.created_at), { addSuffix: true })}
          </time>
        </div>
      </Card>
    </Link>
  );
}
