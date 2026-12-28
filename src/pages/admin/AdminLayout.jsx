import React, { useState } from 'react';
import {
  ClipboardList,
  ExternalLink,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';

const NAV_ITEMS = [
  { route: '/sistema', label: 'Painel', icon: LayoutDashboard, exact: true },
  { route: '/sistema/emitir', label: 'Emitir Laudo', icon: FilePlus2 },
  { route: '/sistema/cadastros', label: 'Cadastros', icon: Users },
  {
    route: '/sistema/referencias',
    label: 'Referências Clínicas',
    icon: SlidersHorizontal,
  },
  { route: '/sistema/historico', label: 'Histórico', icon: ClipboardList },
];

export function AdminLayout({
  activeRoute = '/sistema',
  onNavigate,
  globalSearch = '',
  onGlobalSearchChange,
  children,
}) {
  const { auth, reports, logout, resetDemoData, clinic } = usePortalStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const pendingCount = reports.filter(
    (r) => r.status === 'Aguardando liberação'
  ).length;

  const loggedUser = auth?.user || clinic.responsibleVet;

  const isRouteActive = (item) => {
    const cleanRoute = String(activeRoute || '').split('?')[0];
    if (item.exact) {
      return cleanRoute === item.route || cleanRoute === `${item.route}/`;
    }
    return cleanRoute.startsWith(item.route);
  };

  const handleNav = (route) => {
    setDrawerOpen(false);
    onNavigate(route);
  };

  const handleResetDemo = () => {
    resetDemoData();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2600);
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    onNavigate('/');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      const cleanRoute = String(activeRoute || '').split('?')[0];
      if (!cleanRoute.startsWith('/sistema/historico')) {
        onNavigate('/sistema/historico');
      }
    }
  };

  return (
    <div className="adm-shell">
      {drawerOpen && (
        <div
          className="adm-drawer-backdrop no-print"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`adm-sidebar no-print ${drawerOpen ? 'is-open' : ''}`}
        aria-label="Navegação do sistema interno"
      >
        <div className="adm-brand">
          <img
            src="./logo-petcenter.jpeg"
            alt="Logotipo Pet Center Marília"
            className="adm-brand-logo"
          />
          <div className="adm-brand-text">
            <div className="adm-brand-title">{clinic.name}</div>
            <div className="adm-brand-sub">Laboratório Clínico</div>
          </div>
          <button
            type="button"
            className="adm-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Fechar menu"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="adm-nav-label">Operação clínica</div>

        <nav className="adm-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item);
            return (
              <button
                key={item.route}
                type="button"
                className={`adm-nav-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.route)}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="adm-nav-text">{item.label}</span>
                {item.route === '/sistema' && pendingCount > 0 && (
                  <span
                    className="adm-nav-badge"
                    title={`${pendingCount} aguardando liberação`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-user-box">
            <div className="adm-user-name">{loggedUser.name}</div>
            <div className="adm-user-crmv">{loggedUser.crmv}</div>
          </div>

          {resetNotice && (
            <div className="adm-reset-toast" role="status">
              Dados de demonstração restaurados.
            </div>
          )}

          <div className="adm-footer-actions">
            <button
              type="button"
              className="adm-footer-btn"
              onClick={() => handleNav('/')}
            >
              <ExternalLink size={15} aria-hidden="true" />
              <span>Ver site público</span>
            </button>
            <button
              type="button"
              className="adm-footer-btn"
              onClick={handleResetDemo}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Restaurar demo</span>
            </button>
            <button
              type="button"
              className="adm-footer-btn is-danger"
              onClick={handleLogout}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-topbar no-print">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-toggle"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu de navegação"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <div className="adm-search-box">
              <Search
                size={15}
                className="adm-search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="adm-search-input"
                placeholder="Buscar por protocolo, paciente, tutor ou exame..."
                aria-label="Buscar laudos ou pacientes"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange?.(e.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
              {globalSearch && (
                <button
                  type="button"
                  className="adm-search-clear"
                  onClick={() => onGlobalSearchChange?.('')}
                  aria-label="Limpar busca"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => handleNav('/sistema/emitir')}
          >
            <FilePlus2 size={16} aria-hidden="true" />
            <span className="adm-topbar-cta-label">Emitir novo laudo</span>
          </button>
        </header>

        <main className="adm-sheet">{children}</main>
      </div>
    </div>
  );
}
