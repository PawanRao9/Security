import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button.jsx';

export function ErrorState({
  title = 'Unable to load content',
  description = 'Please check your connection or try again.',
  onRetry,
  retryLabel = 'Try Again',
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center max-w-xl mx-auto">
      <div className="mx-auto mb-3 h-12 w-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-600 mt-1">{description}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" />
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
