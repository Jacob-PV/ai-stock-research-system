'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPaperTrade } from '@/lib/api-client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface AddTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticker: string;
  companyName: string;
  currentPrice: number;
  tradeScore: number;
  positionSuggestion?: string;
}

const VIRTUAL_PORTFOLIO_VALUE = 100000; // $100k virtual portfolio

export function AddTradeModal({
  isOpen,
  onClose,
  ticker,
  companyName,
  currentPrice,
  tradeScore,
}: AddTradeModalProps) {
  const [positionSizePercent, setPositionSizePercent] = useState('2.0');
  const [entryPrice, setEntryPrice] = useState(currentPrice.toFixed(2));
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ positionSize?: string; entryPrice?: string }>({});

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: createPaperTrade,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['paper-trades'] });
      queryClient.invalidateQueries({ queryKey: ['performance-metrics'] });
      toast({
        title: 'Trade Created',
        description: `Successfully added ${ticker} to your paper portfolio`,
      });
      handleClose();
    },
    onError: (error: unknown) => {
      const errorMessage =
        error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast({
        title: 'Error',
        description: errorMessage || 'Failed to create trade. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const handleClose = () => {
    setPositionSizePercent('2.0');
    setEntryPrice(currentPrice.toFixed(2));
    setNotes('');
    setErrors({});
    onClose();
  };

  const validateForm = () => {
    const newErrors: { positionSize?: string; entryPrice?: string } = {};

    const posSize = parseFloat(positionSizePercent);
    if (isNaN(posSize) || posSize < 0.5 || posSize > 10) {
      newErrors.positionSize = 'Position size must be between 0.5% and 10%';
    }

    const price = parseFloat(entryPrice);
    if (isNaN(price) || price <= 0) {
      newErrors.entryPrice = 'Entry price must be greater than $0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const posSize = parseFloat(positionSizePercent);
    const price = parseFloat(entryPrice);
    const positionValue = VIRTUAL_PORTFOLIO_VALUE * (posSize / 100);
    const shares = Math.floor(positionValue / price);

    mutation.mutate({
      ticker: ticker.toUpperCase(),
      entry_price: price,
      position_size_percent: posSize,
      shares,
    });
  };

  const getSuggestedPositionSize = () => {
    if (tradeScore >= 80) return '3-5%';
    if (tradeScore >= 70) return '2-4%';
    if (tradeScore >= 60) return '1-3%';
    return '0.5-2%';
  };

  const posSize = parseFloat(positionSizePercent) || 0;
  const price = parseFloat(entryPrice) || 0;
  const positionValue = VIRTUAL_PORTFOLIO_VALUE * (posSize / 100);
  const shares = Math.floor(positionValue / price);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold">
            Add Paper Trade
          </DialogTitle>
          <DialogDescription>
            Create a virtual position for {companyName} ({ticker})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Position Size */}
          <div>
            <label htmlFor="positionSize" className="block text-sm font-medium text-slate-700 mb-1.5">
              Position Size (% of portfolio) <span className="text-rose-600">*</span>
            </label>
            <Input
              id="positionSize"
              type="number"
              step="0.5"
              min="0.5"
              max="10"
              value={positionSizePercent}
              onChange={(e) => setPositionSizePercent(e.target.value)}
              onBlur={validateForm}
              className={errors.positionSize ? 'border-rose-600' : ''}
              disabled={mutation.isPending}
            />
            {errors.positionSize && (
              <p className="text-sm text-rose-600 mt-1.5">{errors.positionSize}</p>
            )}
            <p className="text-sm text-slate-600 mt-1.5">
              Suggested for this score ({tradeScore}): {getSuggestedPositionSize()}
            </p>
          </div>

          {/* Entry Price */}
          <div>
            <label htmlFor="entryPrice" className="block text-sm font-medium text-slate-700 mb-1.5">
              Entry Price <span className="text-rose-600">*</span>
            </label>
            <Input
              id="entryPrice"
              type="number"
              step="0.01"
              min="0.01"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              onBlur={validateForm}
              className={errors.entryPrice ? 'border-rose-600' : ''}
              disabled={mutation.isPending}
            />
            {errors.entryPrice && (
              <p className="text-sm text-rose-600 mt-1.5">{errors.entryPrice}</p>
            )}
            <p className="text-sm text-slate-600 mt-1.5">
              Current price: ${currentPrice.toFixed(2)}
            </p>
          </div>

          {/* Notes (Optional) */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-none"
              placeholder="Add any notes about this trade..."
              disabled={mutation.isPending}
            />
            <p className="text-xs text-slate-500 mt-1">
              {notes.length}/500 characters
            </p>
          </div>

          {/* Preview */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-sans text-sm font-semibold text-slate-900 mb-3">
              Trade Preview
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Virtual Portfolio:</span>
                <span className="font-mono font-medium">
                  ${VIRTUAL_PORTFOLIO_VALUE.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Position Value:</span>
                <span className="font-mono font-medium">
                  ${positionValue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Shares:</span>
                <span className="font-mono font-medium">{shares}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-blue-200">
                <span className="text-slate-600">Total Cost:</span>
                <span className="font-mono font-semibold text-blue-700">
                  ${(shares * price).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {mutation.isPending ? 'Creating Trade...' : 'Create Trade'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
