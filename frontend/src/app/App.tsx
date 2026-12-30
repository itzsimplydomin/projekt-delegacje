import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

import { AuthProvider } from '@/features/auth';
import { ToastProvider } from '@/shared/ui/Toast/ToastProvider';

import { ErrorBoundary } from './ErrorBoundary';
import { queryClient } from './queryClient';
import { createRouter } from './router';

const router = createRouter();

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
