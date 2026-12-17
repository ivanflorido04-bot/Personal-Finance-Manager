import { lazy, Suspense } from 'react'
import { type RouteObject } from 'react-router'

import { AppLayout } from '@/components/layout'
import { DashboardPage } from '@/pages/DashboardPage'
import { GoalDetailPage } from '@/pages/GoalDetailPage'
import { GoalsPage } from '@/pages/GoalsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlannedPage } from '@/pages/PlannedPage'
import { PortfolioPage } from '@/pages/PortfolioPage'
import { RecurringDetailPage } from '@/pages/RecurringDetailPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TransactionsPage } from '@/pages/TransactionsPage'

// Las gráficas solo se descargan al abrir Estadísticas.
const StatsPage = lazy(() => import('@/pages/StatsPage').then((m) => ({ default: m.StatsPage })))

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'movimientos', element: <TransactionsPage /> },
      { path: 'objetivos', element: <GoalsPage /> },
      { path: 'objetivos/:id', element: <GoalDetailPage /> },
      { path: 'planes', element: <PlannedPage /> },
      { path: 'planes/recurrentes/:id', element: <RecurringDetailPage /> },
      { path: 'cartera', element: <PortfolioPage /> },
      {
        path: 'estadisticas',
        element: (
          <Suspense fallback={null}>
            <StatsPage />
          </Suspense>
        ),
      },
      { path: 'ajustes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
