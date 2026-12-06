
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { initPWAInstall } from './usePWAInstall.ts';
import { initServiceWorker } from './useServiceWorker.ts';
import './index.css';

initServiceWorker();
initPWAInstall();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
