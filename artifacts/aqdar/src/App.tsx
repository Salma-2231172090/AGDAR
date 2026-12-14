import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { BudgetSessionProvider } from '@/features/budget/BudgetSession';
import { ForecastPage, HomePage, InstallmentsPage, NewInstallmentPage, WhatIfPage } from '@/pages/BudgetPages';

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <BudgetSessionProvider>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/installments" component={InstallmentsPage} />
          <Route path="/new-installment" component={NewInstallmentPage} />
          <Route path="/forecast" component={ForecastPage} />
          <Route path="/what-if" component={WhatIfPage} />
          <Route component={NotFound} />
        </Switch>
      </BudgetSessionProvider>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
