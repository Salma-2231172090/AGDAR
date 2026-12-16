import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';
import { AppPreferencesProvider } from '@/features/preferences/LocaleProvider';

import './index.css';

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <AppPreferencesProvider>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </AppPreferencesProvider>,
);
