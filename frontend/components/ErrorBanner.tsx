import { AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorBannerProps {
  message: string;
  variant?: 'error' | 'warning' | 'info';
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({
  message,
  variant = 'error',
  onRetry,
  className,
}: ErrorBannerProps) {
  const config = {
    error: {
      icon: XCircle,
      bgClass: 'bg-rose-50 border-rose-200',
      textClass: 'text-rose-900',
      iconClass: 'text-rose-600',
    },
    warning: {
      icon: AlertTriangle,
      bgClass: 'bg-amber-50 border-amber-200',
      textClass: 'text-amber-900',
      iconClass: 'text-amber-600',
    },
    info: {
      icon: AlertTriangle,
      bgClass: 'bg-blue-50 border-blue-200',
      textClass: 'text-blue-900',
      iconClass: 'text-blue-600',
    },
  };

  const { icon: Icon, bgClass, textClass, iconClass } = config[variant];

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-4 rounded-lg border',
        bgClass,
        className
      )}
      role="alert"
    >
      <Icon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', iconClass)} />
      <div className="flex-1">
        <p className={cn('text-sm font-medium', textClass)}>{message}</p>
      </div>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          className="flex-shrink-0"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      )}
    </div>
  );
}
