import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Clock,
  FilePlus2,
  FileText,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';
import { VolumeChart } from '../../components/VolumeChart.jsx';

function formatShortBrDate(isoDate) {
  if (!isoDate || !isoDate.includes('-')) return '—';
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

function addUtcDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getStatusBadgeClass(status) {
  if (status === 'Aguardando liberação') return 'adm-badge adm-badge-warn';
  if (status === 'Liberado') return 'adm-badge adm-badge-blue';
  return 'adm-badge adm-badge-ok';
}

function getSpeciesPillClass(species) {
  return species === 'Felino'
    ? 'adm-species-pill is-felino'
    : 'adm-species-pill is-canino';
}

export function DashboardPage({ onNavigate }) {
  const { reports, patients, tutors, vets, examProfiles, clinic } =
    usePortalStore();

  const stats = useMemo(() => {
    const pendingReports = reports.filter(
      (r) => r.status === 'Aguardando liberação'
    );
    const totalAlerts = reports.reduce(
      (sum, r) => sum + (Number(r.alertsCount) || 0),
      0
    );
    const alteredReportsCount = reports.filter(
      (r) => (Number(r.alertsCount) || 0) > 0
    ).length;
    const releasedCount = reports.length - pendingReports.length;

    return {
      pendingReports,
      pendingCount: pendingReports.length,
      totalReports: reports.length,
      releasedCount,
      totalAlerts,
      alteredReportsCount,
    };
  }, [reports]);

  const chartData = useMemo(() => {
    const validDates = reports
      .map((r) => r.date)
      .filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();

    const anchorDate =
      validDates.length > 0 ? validDates[validDates.length - 1] : '2026-12-28';

    const countsByDate = reports.reduce((acc, r) => {
      if (r.date) {
        acc[r.date] = (acc[r.date] || 0) + 1;
      }
      return acc;
    }, {});

    return Array.from({ length: 7 }, (_, idx) => {
      const offset = idx - 6;
      const day = addUtcDays(anchorDate, offset);
      const isToday = offset === 0;
      return {
        day,
        label: isToday ? 'Hoje' : formatShortBrDate(day),
        count: countsByDate[day] || 0,
        isToday,
      };
    });
  }, [reports]);

  const recentReports = useMemo(() => reports.slice(0, 5), [reports]);

  const findingText = `${stats.pendingCount} ${
    stats.pendingCount === 1
      ? 'laudo aguarda liberação médica'
      : 'laudos aguardam liberação médica'
  } · ${stats.totalAlerts} ${
    stats.totalAlerts === 1 ? 'parâmetro alterado' : 'parâmetros alterados'
  } em ${stats.alteredReportsCount} ${
    stats.alteredReportsCount === 1 ? 'exame' : 'exames'
  }.`;

  const openReport = (reportId) => {
    onNavigate(`/laudo/${reportId}`);
  };

  const responsibleVet = clinic?.responsibleVet;

  return (
    <div>
      <section
        className="adm-clinical-header"
        aria-label="Cabeçalho clínico do laboratório"
      >
        <div className="adm-clinical-header-main">
          <div className="adm-clinical-eyebrow">
            {clinic?.name || 'Pet Center Marília'} · Patologia Clínica
            Veterinária
          </div>
          <h1 className="adm-clinical-title">Painel Clínico</h1>
          <p className="adm-clinical-finding">{findingText}</p>

          <div className="adm-clinical-meta">
            <span className="adm-clinical-chip num">
              <Clock size={13} aria-hidden="true" />
              <span>
                {stats.pendingCount}{' '}
                {stats.pendingCount === 1 ? 'pendente' : 'pendentes'}
              </span>
            </span>
            <span className="adm-clinical-chip num">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>
                {stats.totalAlerts}{' '}
                {stats.totalAlerts === 1 ? 'alerta clínico' : 'alertas clínicos'}
              </span>
            </span>
            {responsibleVet && (
              <span className="adm-clinical-chip">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>
                  RT: {responsibleVet.name} ·{' '}
                  <span className="mono">{responsibleVet.crmv}</span>
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="adm-clinical-header-actions">
          <button
            type="button"
            className="adm-btn adm-btn-emerald"
            onClick={() => onNavigate('/sistema/emitir')}
          >
            <FilePlus2 size={16} aria-hidden="true" />
            <span>Emitir novo laudo</span>
          </button>
        </div>
      </section>

      <section className="adm-kpi-strip" aria-label="Indicadores do laboratório">
        <div
          className={`adm-kpi-cell ${
            stats.pendingCount > 0 ? 'is-accent-warn' : 'is-accent-green'
          }`}
        >
          <span className="adm-kpi-label">Aguardando liberação</span>
          <span
            className={`adm-kpi-value ${stats.pendingCount > 0 ? 'is-warn' : 'is-green'}`}
          >
            {stats.pendingCount}
          </span>
          <span className="adm-kpi-sub">Fila de revisão médica</span>
        </div>

        <div className="adm-kpi-cell is-accent-brand">
          <span className="adm-kpi-label">Laudos emitidos</span>
          <span className="adm-kpi-value is-brand">{stats.totalReports}</span>
          <span className="adm-kpi-sub num">
            {stats.releasedCount} liberados ou enviados
          </span>
        </div>

        <div
          className={`adm-kpi-cell ${
            stats.totalAlerts > 0 ? 'is-accent-bad' : 'is-accent-green'
          }`}
        >
          <span className="adm-kpi-label">Parâmetros alterados</span>
          <span
            className={`adm-kpi-value ${stats.totalAlerts > 0 ? 'is-bad' : 'is-green'}`}
          >
            {stats.totalAlerts}
          </span>
          <span className="adm-kpi-sub num">
            Em {stats.alteredReportsCount}{' '}
            {stats.alteredReportsCount === 1 ? 'laudo ativo' : 'laudos ativos'}
          </span>
        </div>

        <div className="adm-kpi-cell is-accent-neutral">
          <span className="adm-kpi-label">Pacientes cadastrados</span>
          <span className="adm-kpi-value">{patients.length}</span>
          <span className="adm-kpi-sub num">
            {tutors.length} tutores · {vets.length} veterinários
          </span>
        </div>
      </section>

      <div className="adm-dash-grid">
        <div className="adm-dash-col">
          <section className="adm-card" aria-labelledby="chart-title">
            <div className="adm-card-head">
              <h2 id="chart-title" className="adm-card-title">
                Volume diário de laudos
              </h2>
              <span className="adm-card-sub">Últimos 7 dias</span>
            </div>
            <VolumeChart data={chartData} />
          </section>

          <section className="adm-card" aria-labelledby="recent-reports-title">
            <div className="adm-card-head">
              <h2 id="recent-reports-title" className="adm-card-title">
                Últimos laudos registrados
              </h2>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm"
                onClick={() => onNavigate('/sistema/historico')}
              >
                <span>Ver histórico completo</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            {recentReports.length === 0 ? (
              <div className="adm-empty">
                Nenhum laudo emitido até o momento.
              </div>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table adm-table-clickable">
                  <thead>
                    <tr>
                      <th>Protocolo</th>
                      <th>Paciente / Exame</th>
                      <th>Status</th>
                      <th>Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentReports.map((report) => (
                      <tr
                        key={report.id}
                        tabIndex={0}
                        onClick={() => openReport(report.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openReport(report.id);
                          }
                        }}
                      >
                        <td className="mono adm-cell-nowrap">{report.id}</td>
                        <td>
                          <div className="adm-cell-primary">
                            {report.patient?.name || 'Paciente'} ·{' '}
                            {report.examProfileName}
                          </div>
                          <div className="adm-cell-secondary adm-cell-meta-row">
                            <span
                              className={getSpeciesPillClass(
                                report.patient?.species
                              )}
                            >
                              <span
                                className="adm-species-dot"
                                aria-hidden="true"
                              />
                              {report.patient?.species || 'Canino'}
                            </span>
                            <span>
                              {report.patient?.ageGroup} · Tutor:{' '}
                              {report.tutor?.name || '—'}
                            </span>
                          </div>
                        </td>
                        <td className="adm-cell-nowrap">
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                            <span className={getStatusBadgeClass(report.status)}>
                              {report.status}
                            </span>
                            {report.alertsCount > 0 && (
                              <span className="adm-badge adm-badge-bad">
                                {report.alertsCount}{' '}
                                {report.alertsCount === 1 ? 'alteração' : 'alterações'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="mono adm-cell-nowrap">
                          {formatShortBrDate(report.date)} {report.time}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="adm-dash-col">
          <section className="adm-card" aria-labelledby="queue-title">
            <div className="adm-card-head">
              <h2 id="queue-title" className="adm-card-title">
                Fila de liberação
              </h2>
              <span className="adm-badge adm-badge-warn num">
                {stats.pendingCount} pendentes
              </span>
            </div>

            {stats.pendingReports.length === 0 ? (
              <div className="adm-empty">
                Todos os laudos já foram liberados pela patologia clínica.
              </div>
            ) : (
              <div className="adm-queue-list">
                {stats.pendingReports.map((report) => (
                  <div
                    key={report.id}
                    className={`adm-queue-item ${
                      report.alertsCount > 0 ? 'has-alerts' : 'is-pending'
                    }`}
                  >
                    <div className="adm-queue-meta">
                      <div className="adm-queue-title">
                        {report.patient?.name} · {report.examProfileName}
                      </div>
                      <div className="adm-queue-sub adm-cell-meta-row">
                        <span className="mono adm-cell-nowrap">
                          {report.id}
                        </span>
                        <span
                          className={getSpeciesPillClass(
                            report.patient?.species
                          )}
                        >
                          <span
                            className="adm-species-dot"
                            aria-hidden="true"
                          />
                          {report.patient?.species || 'Canino'}
                        </span>
                        <span>{report.patient?.ageGroup}</span>
                      </div>
                      {report.alertsCount > 0 && (
                        <div className="adm-queue-highlight">
                          {report.highlight}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn-brand adm-btn-sm"
                      onClick={() => openReport(report.id)}
                    >
                      <span>Abrir / PDF</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="adm-card" aria-labelledby="quick-access-title">
            <div className="adm-card-head">
              <h2 id="quick-access-title" className="adm-card-title">
                Acesso rápido
              </h2>
            </div>

            <div className="adm-quick-grid">
              <button
                type="button"
                className="adm-quick-card"
                onClick={() => onNavigate('/sistema/cadastros')}
              >
                <div className="adm-quick-left">
                  <span className="adm-quick-icon" aria-hidden="true">
                    <Users size={18} />
                  </span>
                  <div>
                    <div className="adm-quick-title">Cadastros da Clínica</div>
                    <div className="adm-quick-desc num">
                      {tutors.length} tutores · {patients.length} pacientes ·{' '}
                      {vets.length} veterinários
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="adm-quick-card"
                onClick={() => onNavigate('/sistema/referencias')}
              >
                <div className="adm-quick-left">
                  <span className="adm-quick-icon is-green" aria-hidden="true">
                    <SlidersHorizontal size={18} />
                  </span>
                  <div>
                    <div className="adm-quick-title">
                      Banco de Referências Clínicas
                    </div>
                    <div className="adm-quick-desc num">
                      {examProfiles.length} perfis · Canino e Felino · 3 faixas
                      etárias
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="adm-quick-card"
                onClick={() => onNavigate('/sistema/historico')}
              >
                <div className="adm-quick-left">
                  <span className="adm-quick-icon" aria-hidden="true">
                    <FileText size={18} />
                  </span>
                  <div>
                    <div className="adm-quick-title">Histórico de Laudos</div>
                    <div className="adm-quick-desc num">
                      Consultar, filtrar e reimprimir os {stats.totalReports}{' '}
                      laudos
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
