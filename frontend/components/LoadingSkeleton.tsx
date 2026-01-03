import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface LoadingSkeletonProps {
  variant?: 'card' | 'table' | 'detail';
  count?: number;
}

export function LoadingSkeleton({ variant = 'card', count = 1 }: LoadingSkeletonProps) {
  const shimmerClass = 'animate-shimmer bg-gradient-to-r from-slate-200 via-slate-50 to-slate-200 bg-[length:200%_100%]';

  if (variant === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, i) => (
          <Card key={i} className="p-6 min-h-[200px]">
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1 space-y-2">
                <div className={cn('h-8 w-20 rounded', shimmerClass)} />
                <div className={cn('h-4 w-32 rounded', shimmerClass)} />
              </div>
              <div className={cn('w-16 h-16 rounded-full', shimmerClass)} />
            </div>
            <div className={cn('h-6 w-24 rounded-full mb-3', shimmerClass)} />
            <div className="space-y-2">
              <div className={cn('h-4 w-full rounded', shimmerClass)} />
              <div className={cn('h-4 w-3/4 rounded', shimmerClass)} />
            </div>
            <div className={cn('h-3 w-20 rounded mt-4', shimmerClass)} />
          </Card>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="space-y-2">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4 border border-slate-200 rounded-lg">
            <div className={cn('h-5 w-16 rounded', shimmerClass)} />
            <div className={cn('h-5 w-32 rounded flex-1', shimmerClass)} />
            <div className={cn('h-6 w-20 rounded-full', shimmerClass)} />
            <div className={cn('h-6 w-24 rounded-full', shimmerClass)} />
            <div className={cn('h-5 w-20 rounded', shimmerClass)} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <div className={cn('h-10 w-48 rounded', shimmerClass)} />
            <div className={cn('h-6 w-32 rounded', shimmerClass)} />
          </div>
          <div className={cn('w-20 h-20 rounded-full', shimmerClass)} />
        </div>
        <div className={cn('h-64 w-full rounded-lg', shimmerClass)} />
        <div className="space-y-4">
          <div className={cn('h-8 w-full rounded', shimmerClass)} />
          <div className={cn('h-48 w-full rounded-lg', shimmerClass)} />
        </div>
      </div>
    );
  }

  return null;
}
