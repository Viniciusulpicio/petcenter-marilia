import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { PortalProvider } from './domain/storageContext';
import './styles/tokens.css';
import './styles/public-site.css';
import './styles/admin-app.css';
import './styles/print-report.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PortalProvider>
      <App />
    </PortalProvider>
  </React.StrictMode>
);
