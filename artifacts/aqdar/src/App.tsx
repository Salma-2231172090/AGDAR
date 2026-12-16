import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { BudgetSessionProvider, useBudgetSession } from '@/features/budget/BudgetSession';
import { ForecastPage, HomePage, InstallmentsPage, NewInstallmentPage, WhatIfPage } from '@/pages/BudgetPages';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { AuthPanel, type AuthView } from '@/features/auth/AuthPanel';
import { useEffect } from 'react';
import { useLocale } from '@/features/preferences/LocaleProvider';

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <AuthProvider>
        <AuthenticatedRoutes />
      </AuthProvider>
    </RoutedErrorBoundary>
  );
}

function AuthenticatedRoutes() {
  const auth = useAuth();
  const { locale, dir, t } = useLocale();
  const [path, setLocation] = useLocation();
  const specialView = auth.view === 'check-email' || auth.view === 'set-password';
  const showAccount = path === '/account' || path === '/auth';

  useEffect(() => {
    if (!auth.loading && path === '/auth/callback' && auth.view === 'account') {
      setLocation('/');
    }
  }, [auth.loading, auth.view, path, setLocation]);

  if (auth.loading) {
    return (
      <main className="aqdar-page" dir={dir} lang={locale}>
        <div className="page-shell" style={{ paddingBlock: '20vh', textAlign: 'center' }}>
          {t('أقدر؟')} · {t('جارٍ التحقق من جلسة الحساب…')}
        </div>
      </main>
    );
  }

  if (!auth.user || showAccount || specialView || auth.view === 'guest-email' || auth.view === 'sign-in' || auth.view === 'sign-up' || auth.view === 'password-reset') {
    const view: AuthView =
      auth.user && showAccount && auth.view === 'welcome'
        ? 'account'
        : auth.user && path === '/' && auth.view === 'account'
          ? 'account'
          : auth.view;
    return (
      <AuthPanel
        key={`${auth.user?.id ?? 'visitor'}-${view}`}
        view={view}
        session={!auth.user ? 'visitor' : auth.user.is_anonymous ? 'anonymous' : 'permanent'}
        email={auth.email || auth.user?.email || ''}
        busy={auth.busy}
        message={auth.message}
        fieldErrors={auth.fieldErrors}
        onNavigate={(nextView) => {
          auth.setView(nextView);
          if (nextView === 'welcome') {
            setLocation(auth.user ? '/' : '/auth');
          } else if (nextView === 'account') {
            setLocation('/account');
          } else {
            setLocation('/auth');
          }
        }}
        onContinueAsGuest={async () => {
          if (await auth.continueAsGuest()) setLocation('/');
        }}
        onSignIn={async ({ email, password }) => {
          if (await auth.signIn(email, password)) setLocation('/');
        }}
        onRegister={async ({ email, password }) => {
          if (await auth.register(email, password)) setLocation('/');
        }}
        onStartGuestEmailVerification={async (email) => {
          await auth.startGuestEmailVerification(email);
        }}
        onSetPassword={async ({ email, password }) => {
          if (await auth.setPassword(password, email)) setLocation('/');
        }}
        onRequestPasswordReset={async (email) => {
          await auth.requestPasswordReset(email);
        }}
        onSignOut={async () => {
          if (await auth.signOut()) setLocation('/auth');
        }}
      />
    );
  }

  return (
    <BudgetSessionProvider key={auth.user.id}>
      <BudgetRoutes />
    </BudgetSessionProvider>
  );
}

function BudgetRoutes() {
  const budget = useBudgetSession();
  const { locale, dir, t } = useLocale();
  if (budget.loading) {
    return (
      <main className="aqdar-page" dir={dir} lang={locale}>
        <div className="page-shell" style={{ paddingBlock: '20vh', textAlign: 'center' }}>
          {t('أقدر؟')} · {t('جارٍ تحميل بيانات ميزانيتك…')}
        </div>
      </main>
    );
  }
  if (budget.loadError) {
    return (
      <main className="aqdar-page" dir={dir} lang={locale}>
        <section className="page-shell panel" style={{ marginBlock: '15vh' }}>
          <h1>{t('تعذر تحميل بيانات الميزانية')}</h1>
          <p role="alert">{t(budget.loadError)}</p>
          <button className="button-primary" type="button" onClick={() => void budget.reload()}>
            {t('إعادة المحاولة')}
          </button>
        </section>
      </main>
    );
  }

  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/installments" component={InstallmentsPage} />
      <Route path="/new-installment" component={NewInstallmentPage} />
      <Route path="/forecast" component={ForecastPage} />
      <Route path="/what-if" component={WhatIfPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  const { locale } = useLocale();
  return (
    <div className="app-root" data-locale={locale}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </div>
  );
}

export default App;
