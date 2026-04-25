'use client';

import React from 'react';
import { useToast } from '@/hooks/use-toast';

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="fixed top-4 right-4 z-[10000] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto min-w-[300px] max-w-[420px] rounded-lg shadow-lg p-4 
            animate-in slide-in-from-top-2 fade-in duration-300
            ${toast.variant === 'success' ? 'bg-green-500 text-white' : ''}
            ${toast.variant === 'error' ? 'bg-red-500 text-white' : ''}
            ${toast.variant === 'info' ? 'bg-blue-500 text-white' : ''}
          `}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="text-sm mt-1 opacity-90">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="ml-4 hover:opacity-70 transition-opacity flex-shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
