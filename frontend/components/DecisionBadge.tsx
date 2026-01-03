import { TrendingUp, Eye, Minus, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DecisionBadgeProps {
  decision: 'buy' | 'watchlist' | 'ignore' | 'vetoed';
  className?: string;
}

export function DecisionBadge({ decision, className }: DecisionBadgeProps) {
  const config = {
    buy: {
      label: 'Strong Buy',
      icon: TrendingUp,
      bgClass: 'bg-emerald-100',
      textClass: 'text-emerald-700',
    },
    watchlist: {
      label: 'Watchlist',
      icon: Eye,
      bgClass: 'bg-amber-100',
      textClass: 'text-amber-700',
    },
    ignore: {
      label: 'Pass',
      icon: Minus,
      bgClass: 'bg-slate-100',
      textClass: 'text-slate-600',
    },
    vetoed: {
      label: 'Vetoed',
      icon: XCircle,
      bgClass: 'bg-rose-100',
      textClass: 'text-rose-700',
    },
  };

  const { label, icon: Icon, bgClass, textClass } = config[decision];

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-sans text-sm font-semibold',
        bgClass,
        textClass,
        className
      )}
      aria-label={`${label} recommendation`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </div>
  );
}
