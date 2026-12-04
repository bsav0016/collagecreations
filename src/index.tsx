import React from 'react';
import ReactDOM from 'react-dom/client';
import * as Sentry from '@sentry/react';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { ANALYTICS_PROVIDER, ANALYTICS_SITE_ID, ANALYTICS_SRC, SENTRY_DSN } from './utils/constants/constants';
import { applyAnalyticsSwitch, installAnalytics } from './utils/analytics';

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: import.meta.env.PROD ? 'production' : 'development',
  });
}

if (import.meta.env.PROD) {
  // before the counter loads, so the very first visit with ?analytics=off is already left out
  applyAnalyticsSwitch(window.location.search, (() => { try { return window.localStorage; } catch { return undefined; } })(), window.location.pathname);
  installAnalytics({ provider: ANALYTICS_PROVIDER, siteId: ANALYTICS_SITE_ID, src: ANALYTICS_SRC });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Failed to find the root element');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<p className="text-center py-5">Something went wrong. Please refresh the page.</p>}>
      <App />
    </Sentry.ErrorBoundary>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
