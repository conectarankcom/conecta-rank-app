import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { ToastProvider } from './components/Toast';
import { initSentry, initPosthog } from './utils/monitoring';
import './i18n';
import './index.css';

initSentry().finally(() => {
  initPosthog();
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </React.StrictMode>,
);
