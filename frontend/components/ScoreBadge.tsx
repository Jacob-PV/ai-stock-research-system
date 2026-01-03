import { cn } from '@/lib/utils';

interface ScoreBadgeProps {
  score: number;
  variant?: 'circular' | 'bar' | 'pill';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ScoreBadge({
  score,
  variant = 'circular',
  size = 'md',
  className,
}: ScoreBadgeProps) {
  const getColor = (score: number) => {
    if (score >= 70) return 'emerald';
    if (score >= 50) return 'amber';
    return 'slate';
  };

  const getLabel = (score: number) => {
    if (score >= 70) return 'Strong Buy';
    if (score >= 50) return 'Watchlist';
    return 'Pass';
  };

  const color = getColor(score);
  const label = getLabel(score);

  const colorClasses = {
    emerald: {
      border: 'border-emerald-600',
      text: 'text-emerald-600',
      bg: 'bg-emerald-600',
      bgLight: 'bg-emerald-100',
    },
    amber: {
      border: 'border-amber-600',
      text: 'text-amber-600',
      bg: 'bg-amber-600',
      bgLight: 'bg-amber-100',
    },
    slate: {
      border: 'border-slate-400',
      text: 'text-slate-400',
      bg: 'bg-slate-400',
      bgLight: 'bg-slate-100',
    },
  };

  const colors = colorClasses[color];

  if (variant === 'circular') {
    const sizeClasses = {
      sm: 'w-12 h-12 text-base',
      md: 'w-16 h-16 text-xl',
      lg: 'w-20 h-20 text-2xl',
    };

    return (
      <div
        className={cn('flex flex-col items-center', className)}
        aria-label={`Trade score ${score} out of 100, ${label}`}
      >
        <div
          className={cn(
            'rounded-full border-4 flex items-center justify-center bg-white',
            colors.border,
            sizeClasses[size]
          )}
        >
          <span className={cn('font-mono font-bold', colors.text)}>{score}</span>
        </div>
        <span className="text-xs text-slate-600 mt-1">{label}</span>
      </div>
    );
  }

  if (variant === 'bar') {
    return (
      <div
        className={cn('relative w-20 h-6 rounded-full bg-slate-100 overflow-hidden', className)}
        aria-label={`Trade score ${score} out of 100, ${label}`}
      >
        <div
          className={cn('h-full transition-all duration-300', colors.bg)}
          style={{ width: `${score}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold text-white">
          {score}
        </span>
      </div>
    );
  }

  // Pill variant
  return (
    <div
      className={cn(
        'inline-flex items-center px-3 py-1 rounded-full font-mono text-sm font-semibold',
        colors.bgLight,
        colors.text,
        className
      )}
      aria-label={`Trade score ${score} out of 100, ${label}`}
    >
      {score}/100
    </div>
  );
}
