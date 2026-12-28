import React, { useEffect, useState, useCallback } from 'react';
import { usePortalStore } from './domain/storageContext';
import { HomePage } from './pages/public/HomePage';
import PublicReportPage from './pages/public/PublicReportPage';
import { LoginPage } from './pages/public/LoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { DashboardPage } from './pages/admin/DashboardPage';
import { RecordsPage } from './pages/admin/RecordsPage';
import { ReferenceBankPage } from './pages/admin/ReferenceBankPage';
import EmitReportPage from './pages/admin/EmitReportPage';
import HistoryPage from './pages/admin/HistoryPage';

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = new URLSearchParams(queryPart || '');
  return { path, params, full: raw };
}

export default function App() {
  const { auth } = usePortalStore();
  const [route, setRoute] = useState(() => parseHash());
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash();
      if (document.startViewTransition) {
        document.startViewTransition(() => setRoute(next));
      } else {
        setRoute(next);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((targetPath) => {
    const clean = targetPath.startsWith('#') ? targetPath.slice(1) : targetPath;
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    if (window.location.hash === `#${normalized}`) {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = `#${normalized}`;
  }, []);

  const handleGlobalSearchChange = useCallback(
    (value) => {
      setGlobalSearch(value);
      if (value.trim() && route.path !== '/sistema/historico') {
        navigate('/sistema/historico');
      }
    },
    [route.path, navigate]
  );

  // Public report route: #/laudo/PCM-2026-0146
  if (route.path.startsWith('/laudo/')) {
    const protocolId = decodeURIComponent(route.path.slice('/laudo/'.length));
    return <PublicReportPage protocolId={protocolId} onNavigate={navigate} />;
  }

  // Public lookup route: #/consultar
  if (route.path === '/consultar') {
    return <PublicReportPage protocolId="" onNavigate={navigate} />;
  }

  const isAuthed = Boolean(auth?.isAuthenticated || auth?.user);

  // Login route: #/login
  if (route.path === '/login') {
    if (isAuthed) {
      return (
        <AdminLayout
          activeRoute="/sistema"
          onNavigate={navigate}
          globalSearch={globalSearch}
          onGlobalSearchChange={handleGlobalSearchChange}
        >
          <DashboardPage onNavigate={navigate} />
        </AdminLayout>
      );
    }
    return <LoginPage onNavigate={navigate} />;
  }

  // Protected admin routes: #/sistema/*
  if (route.path === '/sistema' || route.path.startsWith('/sistema/')) {
    if (!isAuthed) {
      return <LoginPage onNavigate={navigate} />;
    }

    let content = <DashboardPage onNavigate={navigate} />;
    if (route.path === '/sistema/emitir') {
      const patientId = route.params.get('patient') || '';
      content = <EmitReportPage initialPatientId={patientId} onNavigate={navigate} />;
    } else if (route.path === '/sistema/cadastros') {
      content = <RecordsPage onNavigate={navigate} />;
    } else if (route.path === '/sistema/referencias') {
      content = <ReferenceBankPage onNavigate={navigate} />;
    } else if (route.path === '/sistema/historico') {
      content = <HistoryPage initialQuery={globalSearch} onNavigate={navigate} />;
    }

    return (
      <AdminLayout
        activeRoute={route.path}
        onNavigate={navigate}
        globalSearch={globalSearch}
        onGlobalSearchChange={handleGlobalSearchChange}
      >
        {content}
      </AdminLayout>
    );
  }

  // Default: Pet Center Marília full public website
  return <HomePage onNavigate={navigate} />;
}
