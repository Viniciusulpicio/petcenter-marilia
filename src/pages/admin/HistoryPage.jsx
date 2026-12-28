import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  FileText,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';
import { buildReportWhatsAppUrl } from '../../domain/whatsappLinks.js';

const SPECIES_FILTERS = ['Todas', 'Canino', 'Felino'];
const STATUS_FILTERS = [
  'Todas',
  'Aguardando liberação',
  'Liberado',
  'Enviado ao tutor',
];

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatPtBrDate(isoDate) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function buildPublicUrl(reportId) {
  const hashPath = `#/laudo/${encodeURIComponent(reportId)}`;
  if (typeof window === 'undefined') return hashPath;
  return `${window.location.origin}${window.location.pathname}${hashPath}`;
}

function getStatusPillClass(status) {
  if (status === 'Enviado ao tutor') return 'pill pill-positive';
  if (status === 'Liberado') return 'pill pill-neutral';
  return 'pill pill-warning';
}

export default function HistoryPage({ initialQuery = '', onNavigate }) {
  const { reports, updateReportStatus } = usePortalStore();

  const [query, setQuery] = useState(initialQuery);
  const [speciesFilter, setSpeciesFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState('Todas');

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  const go = (path) => {
    if (typeof onNavigate === 'function') {
      onNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.location.hash = path.startsWith('#') ? path : `#${path}`;
    }
  };

  const filteredReports = useMemo(() => {
    const q = normalizeText(query);

    const list = reports.filter((report) => {
      if (
        speciesFilter !== 'Todas' &&
        report.patient?.species !== speciesFilter
      ) {
        return false;
      }

      if (statusFilter !== 'Todas' && report.status !== statusFilter) {
        return false;
      }

      if (!q) return true;

      const haystack = normalizeText(
        [
          report.id,
          report.patient?.name,
          report.patient?.breed,
          report.tutor?.name,
          report.vet?.name,
          report.vet?.crmv,
          report.vet?.clinic,
          report.examProfileName,
        ]
          .filter(Boolean)
          .join(' ')
      );

      return haystack.includes(q);
    });

    return list.sort((a, b) => {
      const timeA = Date.parse(a.issuedAt || '') || 0;
      const timeB = Date.parse(b.issuedAt || '') || 0;
      if (timeB !== timeA) return timeB - timeA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }, [reports, query, speciesFilter, statusFilter]);

  const alertsInView = useMemo(
    () => filteredReports.filter((r) => (r.alertsCount || 0) > 0).length,
    [filteredReports]
  );

  const hasActiveFilters =
    query.trim() !== '' || speciesFilter !== 'Todas' || statusFilter !== 'Todas';

  const handleClearFilters = () => {
    setQuery('');
    setSpeciesFilter('Todas');
    setStatusFilter('Todas');
  };

  return (
    <div className="history-page">
      <style>{`
        .history-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
        }
        .history-search-box {
          position: relative;
          flex: 1 1 320px;
          max-width: 480px;
        }
        .history-search-icon {
          position: absolute;
          left: 11px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--app-faint, var(--faint, #64706a));
          pointer-events: none;
        }
        .history-search-input {
          width: 100%;
          height: 36px;
          padding: 0 34px 0 34px;
          border: 1px solid var(--app-control, var(--control, #c5cfc9));
          border-radius: 6px;
          background: var(--app-surface, var(--surface, #ffffff));
          color: var(--app-text, var(--text, #111815));
          font-size: 13.5px;
          outline: none;
        }
        .history-search-input:focus {
          border-color: var(--brand-blue, #2e3191);
          outline: 2px solid rgba(46, 49, 145, 0.14);
        }
        .history-search-clear {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          width: 22px;
          height: 22px;
          border: 0;
          border-radius: 4px;
          background: transparent;
          color: var(--app-muted, var(--muted, #505c56));
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .history-search-clear:hover {
          background: var(--app-active, var(--active, #e4ede7));
          color: var(--app-text, var(--text, #111815));
        }
        .history-filters {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
        }
        .history-filter-group {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px;
          border-radius: 8px;
          background: var(--app-raised, var(--raised, #f7faf8));
          border: 1px solid var(--app-border, var(--border, #dfe5e1));
        }
        .history-chip-btn {
          height: 28px;
          padding: 0 10px;
          border: 0;
          border-radius: 6px;
          background: transparent;
          color: var(--app-muted, var(--muted, #505c56));
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
        }
        .history-chip-btn:hover {
          color: var(--app-text, var(--text, #111815));
        }
        .history-chip-btn.is-active {
          background: var(--app-surface, var(--surface, #ffffff));
          color: var(--app-text, var(--text, #111815));
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(17, 24, 21, 0.06);
        }
        .history-status-cell {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
        }
        .history-status-toggle {
          border: 0;
          background: transparent;
          padding: 0;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          font-weight: 500;
          color: var(--brand-green-ink, #007a3b);
          cursor: pointer;
        }
        .history-status-toggle:hover {
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .history-actions-cell {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          flex-wrap: wrap;
        }
        .history-wa-btn {
          background: #e6f6ed;
          border-color: #9ed9b7;
          color: #064e26;
          text-decoration: none;
        }
        .history-wa-btn:hover {
          background: #d2f0df;
        }
        .history-empty {
          padding: 40px 20px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .history-empty-title {
          margin: 0;
          font-size: 15px;
          font-weight: 600;
          color: var(--app-text, var(--text, #111815));
        }
        .history-empty-desc {
          margin: 0;
          font-size: 13.5px;
          color: var(--app-muted, var(--muted, #505c56));
          max-width: 420px;
        }
      `}</style>

      <div className="title-row">
        <div>
          <h1 className="page-title">Histórico de Laudos</h1>
          <p className="page-finding">
            <span className="num">{filteredReports.length}</span>{' '}
            {filteredReports.length === 1
              ? 'laudo encontrado'
              : 'laudos encontrados'}
            {alertsInView > 0 && (
              <>
                {' '}
                ·{' '}
                <span className="finding-alert">
                  {alertsInView}{' '}
                  {alertsInView === 1 ? 'com alteração' : 'com alterações'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="title-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => go('/sistema/emitir')}
          >
            <FilePlus2 size={15} />
            Emitir novo laudo
          </button>
        </div>
      </div>

      {/* Barra de busca unificada e filtros rápidos */}
      <div className="history-toolbar">
        <div className="history-search-box">
          <Search size={15} className="history-search-icon" />
          <label htmlFor="history-search-input" className="sr-only">
            Buscar laudos por animal, tutor, veterinário, CRMV, exame ou protocolo
          </label>
          <input
            id="history-search-input"
            type="text"
            className="history-search-input"
            placeholder="Buscar por animal, tutor, veterinário, CRMV, exame ou protocolo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              className="history-search-clear"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="history-filters">
          <div
            className="history-filter-group"
            role="group"
            aria-label="Filtrar por espécie"
          >
            {SPECIES_FILTERS.map((sp) => (
              <button
                key={sp}
                type="button"
                className={`history-chip-btn${
                  speciesFilter === sp ? ' is-active' : ''
                }`}
                onClick={() => setSpeciesFilter(sp)}
              >
                {sp}
              </button>
            ))}
          </div>

          <select
            aria-label="Filtrar por situação"
            className="select-control"
            style={{ width: 'auto', minWidth: '188px', height: '36px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st} value={st}>
                {st === 'Todas' ? 'Situação: Todas' : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabela clínica de resultados */}
      <section className="card" style={{ padding: filteredReports.length ? '16px 20px' : '0' }}>
        {filteredReports.length === 0 ? (
          <div className="history-empty">
            <FileText size={28} color="#64706a" />
            <h2 className="history-empty-title">
              Nenhum laudo corresponde aos filtros atuais
            </h2>
            <p className="history-empty-desc">
              Verifique o termo digitado (animal, tutor, veterinário, CRMV, exame
              ou protocolo) ou limpe os filtros para visualizar todos os registros.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearFilters}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Protocolo</th>
                  <th scope="col">Paciente</th>
                  <th scope="col">Tutor</th>
                  <th scope="col">Exame e Resumo</th>
                  <th scope="col">Veterinário</th>
                  <th scope="col">Situação</th>
                  <th scope="col" className="num">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => {
                  const hasAlert = (report.alertsCount || 0) > 0;
                  const tutorWaUrl = buildReportWhatsAppUrl({
                    recipientPhone: report.tutor?.phone,
                    recipientName: report.tutor?.name,
                    report,
                    publicUrl: buildPublicUrl(report.id),
                  });

                  const nextStatus =
                    report.status === 'Aguardando liberação'
                      ? 'Liberado'
                      : report.status === 'Liberado'
                        ? 'Enviado ao tutor'
                        : null;

                  return (
                    <tr key={report.id}>
                      <td>
                        <div className="cell-primary mono">{report.id}</div>
                        <div className="cell-secondary num">
                          {formatPtBrDate(report.date)} · {report.time}
                        </div>
                      </td>

                      <td>
                        <div
                          className="cell-primary"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>{report.patient?.name || '—'}</span>
                          {report.patient?.ageGroup && (
                            <span className="pill pill-neutral">
                              {report.patient.ageGroup}
                            </span>
                          )}
                        </div>
                        <div className="cell-secondary">
                          {report.patient?.species || '—'} ·{' '}
                          {report.patient?.breed || '—'}
                        </div>
                      </td>

                      <td>
                        <div className="cell-primary">
                          {report.tutor?.name || '—'}
                        </div>
                        <div className="cell-secondary mono">
                          {report.tutor?.phone || '—'}
                        </div>
                      </td>

                      <td>
                        <div className="cell-primary">
                          {report.examProfileName}
                        </div>
                        <div
                          className={
                            hasAlert ? 'queue-alert' : 'cell-secondary'
                          }
                        >
                          {report.highlight}
                        </div>
                      </td>

                      <td>
                        <div className="cell-primary">
                          {report.vet?.name || '—'}
                        </div>
                        <div className="cell-secondary mono">
                          {report.vet?.crmv || '—'}
                        </div>
                      </td>

                      <td>
                        <div className="history-status-cell">
                          <span className={getStatusPillClass(report.status)}>
                            {report.status}
                          </span>
                          {nextStatus && (
                            <button
                              type="button"
                              className="history-status-toggle"
                              onClick={() =>
                                updateReportStatus(report.id, nextStatus)
                              }
                            >
                              {nextStatus === 'Liberado' ? (
                                <>
                                  <CheckCircle2 size={12} />
                                  Marcar Liberado
                                </>
                              ) : (
                                <>
                                  <Send size={12} />
                                  Marcar Enviado
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="num">
                        <div className="history-actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => go(`/laudo/${report.id}`)}
                          >
                            Ver / PDF
                          </button>

                          <a
                            href={tutorWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm history-wa-btn"
                            title="Enviar laudo ao tutor via WhatsApp"
                          >
                            <MessageCircle size={13} />
                            WhatsApp
                          </a>

                          {report.patient?.id && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                go(
                                  `/sistema/emitir?patient=${encodeURIComponent(
                                    report.patient.id
                                  )}`
                                )
                              }
                            >
                              Novo exame
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
