// Simple toast hook with global state
import React from 'react';

type ToastType = 'success' | 'error' | 'info';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: ToastType;
}

// Global state for toasts
let globalToasts: ToastMessage[] = [];
let listeners: Array<(toasts: ToastMessage[]) => void> = [];

const notify = () => {
  listeners.forEach((listener) => listener([...globalToasts]));
};

export const useToast = () => {
  const [toasts, setToasts] = React.useState<ToastMessage[]>(globalToasts);

  React.useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  const toast = React.useCallback(
    (title: string, description?: string, variant: ToastType = 'success') => {
      const id = Math.random().toString(36).substring(7);
      const newToast: ToastMessage = { id, title, description, variant };

      globalToasts = [...globalToasts, newToast];
      notify();

      // Auto dismiss after 3 seconds
      setTimeout(() => {
        globalToasts = globalToasts.filter((t) => t.id !== id);
        notify();
      }, 3000);
    },
    []
  );

  const dismiss = React.useCallback((id: string) => {
    globalToasts = globalToasts.filter((t) => t.id !== id);
    notify();
  }, []);

  return { toasts, toast, dismiss };
};
