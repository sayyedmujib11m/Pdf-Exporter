import type { ProcessingStatus } from '../types';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface ProcessingOverlayProps {
  status: ProcessingStatus;
}

export default function ProcessingOverlay({ status }: ProcessingOverlayProps) {
  if (status.stage === 'idle') return null;

  const isComplete = status.stage === 'complete';
  const isError = status.stage === 'error';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex justify-center">
          {isComplete ? (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          ) : isError ? (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
            </div>
          )}
        </div>

        <h3 className="mb-2 text-center text-lg font-semibold text-slate-900">
          {isComplete ? 'PDF Generated!' : isError ? 'Error' : 'Processing...'}
        </h3>
        <p className="mb-6 text-center text-sm text-slate-500">{status.message}</p>

        {/* Progress bar */}
        {!isError && (
          <div className="mb-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${
                isComplete ? 'bg-green-500' : 'bg-gradient-to-r from-orange-500 to-red-500'
              }`}
              style={{ width: `${status.progress}%` }}
            />
          </div>
        )}

        {!isComplete && !isError && (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {status.processedFiles}/{status.totalFiles} files
            </span>
            <span>{Math.round(status.progress)}%</span>
          </div>
        )}
      </div>
    </div>
  );
}
