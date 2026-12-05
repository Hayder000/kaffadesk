import { createContext, useContext } from 'react';
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import { z } from 'zod';
import { AppShell } from '@/app/AppShell';
import { DetailSkeleton, TableSkeleton } from '@/components/common/LoadingState';
import { useAppStore } from '@/stores/app-store';

export const invoicesSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  status: z.enum(['all', 'draft', 'sent', 'paid', 'overdue', 'cancelled']).optional().catch('all'),
  aging: z
    .enum(['current', 'days_1_30', 'days_31_60', 'days_61_90', 'days_90_plus'])
    .optional()
    .catch(undefined),
  customerId: z.string().optional().catch(undefined),
  dateFrom: z.string().optional().catch(undefined),
  dateTo: z.string().optional().catch(undefined),
  dateBasis: z.enum(['issue', 'paid']).optional().catch(undefined),
  sortBy: z
    .enum(['invoiceNumber', 'customer', 'issueDate', 'dueDate', 'totalFils', 'status'])
    .optional()
    .catch('issueDate'),
  sortDir: z.enum(['asc', 'desc']).optional().catch('desc'),
  page: z.coerce.number().int().min(1).optional().catch(1),
  pageSize: z.coerce.number().int().min(5).max(50).optional().catch(15),
});

export type InvoicesSearchParams = z.infer<typeof invoicesSearchSchema>;

const loginSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
});

function requireAuth(locationHref: string) {
  const user = useAppStore.getState().user;
  if (!user) {
    throw redirect({
      to: '/login',
      search: { redirect: locationHref !== '/' ? locationHref : undefined },
    });
  }
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const user = useAppStore.getState().user;
    throw redirect({ to: user ? '/dashboard' : '/login' });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>) => loginSearchSchema.parse(search),
  beforeLoad: () => {
    const user = useAppStore.getState().user;
    if (user) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: lazyRouteComponent(() =>
    import('@/features/auth/LoginPage').then((m) => ({
      default: function LoginRouteWrapper() {
        const search = loginRoute.useSearch();
        return <m.LoginPage redirectTo={search.redirect} />;
      },
    })),
  ),
});

const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authenticated-shell',
  beforeLoad: ({ location }) => {
    requireAuth(location.href);
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/dashboard',
  component: lazyRouteComponent(() =>
    import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
  ),
});

const InvoicesSearchCtx = createContext<InvoicesSearchParams>({});

export function useInvoicesSearchParams() {
  return useContext(InvoicesSearchCtx);
}

const invoicesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/invoices',
  validateSearch: (search: Record<string, unknown>) => invoicesSearchSchema.parse(search),
  pendingComponent: () => <TableSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/invoices/InvoicesPage').then((m) => ({
      default: function InvoicesRouteWrapper() {
        const search = invoicesRoute.useSearch();
        return (
          <InvoicesSearchCtx.Provider value={search}>
            <m.InvoicesPage />
          </InvoicesSearchCtx.Provider>
        );
      },
    })),
  ),
});

const invoiceNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/invoices/new',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/invoices/InvoiceFormPage').then((m) => ({
      default: function NewInvoiceRouteWrapper() {
        return <m.InvoiceFormPage mode="create" />;
      },
    })),
  ),
});

const invoiceDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/invoices/$invoiceId',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/invoices/InvoiceDetailPage').then((m) => ({
      default: function InvoiceDetailRouteWrapper() {
        const { invoiceId } = invoiceDetailRoute.useParams();
        return <m.InvoiceDetailPage invoiceId={invoiceId} />;
      },
    })),
  ),
});

const invoiceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/invoices/$invoiceId/edit',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/invoices/InvoiceFormPage').then((m) => ({
      default: function EditInvoiceRouteWrapper() {
        const { invoiceId } = invoiceEditRoute.useParams();
        return <m.InvoiceFormPage mode="edit" invoiceId={invoiceId} />;
      },
    })),
  ),
});

const customersRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/customers',
  pendingComponent: () => <TableSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/customers/CustomersPage').then((m) => ({ default: m.CustomersPage })),
  ),
});

const customerDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/customers/$customerId',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/customers/CustomerDetailPage').then((m) => ({
      default: function CustomerDetailRouteWrapper() {
        const { customerId } = customerDetailRoute.useParams();
        return <m.CustomerDetailPage customerId={customerId} />;
      },
    })),
  ),
});

const reportsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/reports',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
  ),
});

const settingsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/settings',
  pendingComponent: () => <DetailSkeleton />,
  component: lazyRouteComponent(() =>
    import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  appLayoutRoute.addChildren([
    dashboardRoute,
    invoicesRoute,
    invoiceNewRoute,
    invoiceDetailRoute,
    invoiceEditRoute,
    customersRoute,
    customerDetailRoute,
    reportsRoute,
    settingsRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
