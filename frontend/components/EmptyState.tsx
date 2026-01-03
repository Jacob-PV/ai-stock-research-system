import { TrendingUp, Briefcase, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  variant: 'no-candidates' | 'no-trades' | 'no-results';
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
}

export function EmptyState({
  variant,
  onAction,
  actionLabel,
  className,
}: EmptyStateProps) {
  const config = {
    'no-candidates': {
      icon: TrendingUp,
      title: 'No trade candidates yet',
      message: 'Research runs daily at 5:00 PM ET. Check back tomorrow!',
      defaultActionLabel: null,
    },
    'no-trades': {
      icon: Briefcase,
      title: 'Your portfolio is empty',
      message: 'Start by adding a paper trade from Candidates.',
      defaultActionLabel: 'View Candidates',
    },
    'no-results': {
      icon: SearchX,
      title: 'No candidates match your filters',
      message: 'Try adjusting your filters to see more results.',
      defaultActionLabel: 'Clear All Filters',
    },
  };

  const { icon: Icon, title, message, defaultActionLabel } = config[variant];
  const finalActionLabel = actionLabel || defaultActionLabel;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 px-6 text-center',
        className
      )}
    >
      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-slate-400" />
      </div>
      <h3 className="font-sans text-lg font-semibold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-600 max-w-md mb-6">{message}</p>
      {finalActionLabel && onAction && (
        <Button onClick={onAction}>{finalActionLabel}</Button>
      )}
    </div>
  );
}
