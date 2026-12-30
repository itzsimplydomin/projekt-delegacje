import { Navigate, createBrowserRouter, type RouteObject } from 'react-router';

import { RequireAuth, RequireRole } from '@/features/auth';
import { ForbiddenPage, NotFoundPage, RouteErrorPage } from '@/pages/ErrorPages';
import { Spinner } from '@/shared/ui/Spinner/Spinner';

import { AppShell } from './layout/AppShell';

/** Widoki ładowane na żądanie (code splitting na poziomie tras). */
const lazyPage =
  <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  async () => ({ Component: (await load())[name] });

export const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    // Pokazywany, gdy pierwsza trasa ładuje jeszcze swój kod (lazy) — zamiast ostrzeżenia React Router.
    HydrateFallback: () => <Spinner size="lg" label="Ładowanie aplikacji" />,
    children: [
      { path: '/login', lazy: lazyPage(() => import('@/pages/LoginPage'), 'LoginPage') },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <Navigate to="/delegacje" replace /> },
              {
                path: 'delegacje',
                lazy: lazyPage(() => import('@/pages/DelegationsPage'), 'DelegationsPage'),
              },
              {
                path: 'ustawienia',
                lazy: lazyPage(() => import('@/pages/SettingsPage'), 'SettingsPage'),
              },
              {
                element: <RequireRole requiredRole="Admin" forbidden={<ForbiddenPage />} />,
                children: [
                  {
                    path: 'uzytkownicy',
                    lazy: lazyPage(() => import('@/pages/UsersPage'), 'UsersPage'),
                  },
                ],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
