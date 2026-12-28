import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  MessageCircle,
  Printer,
  Search,
} from 'lucide-react';
import ReportSheetA4 from '../../components/ReportSheetA4.jsx';
import { CLINIC_INFO } from '../../domain/seedData.js';
import { usePortalStore } from '../../domain/storageContext.jsx';
import { buildReportWhatsAppUrl } from '../../domain/whatsappLinks.js';
import '../../styles/print-report.css';

export default function PublicReportPage({ protocolId, onNavigate }) {
  const { reports } = usePortalStore();
  const [query, setQuery] = useState(protocolId || '');
  const [copied, setCopied] = useState(false);

  const go = (path) => {
    if (typeof onNavigate === 'function') {
      onNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.location.hash = path.startsWith('#') ? path : `#${path}`;
    }
  };

  const normalizedId = String(protocolId || '').trim().toUpperCase();
  const matchedReport = normalizedId
    ? reports.find((r) => String(r.id || '').toUpperCase() === normalizedId)
    : null;

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim().toUpperCase();
    if (!trimmed) return;
    go(`/laudo/${encodeURIComponent(trimmed)}`);
  };

  if (matchedReport) {
    const publicUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : `#/laudo/${matchedReport.id}`;

    const tutorWaUrl = buildReportWhatsAppUrl({
      recipientPhone: matchedReport.tutor?.phone,
      recipientName: matchedReport.tutor?.name,
      report: matchedReport,
      publicUrl,
    });

    const vetWaUrl = buildReportWhatsAppUrl({
      recipientPhone: matchedReport.vet?.phone,
      recipientName: matchedReport.vet?.name,
      report: matchedReport,
      publicUrl,
    });

    return (
      <main className="public-report-page">
        <div className="public-report-toolbar no-print">
          <div className="public-report-toolbar-group">
            <button
              type="button"
              className="public-btn"
              onClick={() => go('/')}
            >
              <ArrowLeft size={15} />
              Voltar ao site
            </button>
            <button
              type="button"
              className="public-btn"
              onClick={() => {
                setQuery('');
                go('/consultar');
              }}
            >
              <Search size={15} />
              Consultar outro protocolo
            </button>
          </div>

          <div className="public-report-toolbar-group">
            <button
              type="button"
              className="public-btn public-btn--primary"
              onClick={() => window.print()}
            >
              <Printer size={15} />
              Baixar / Imprimir PDF
            </button>

            <button
              type="button"
              className={`public-btn${copied ? ' public-btn--copied' : ''}`}
              onClick={handleCopyLink}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Link copiado!' : 'Copiar link'}
            </button>

            <a
              href={tutorWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="public-btn public-btn--whatsapp"
            >
              <MessageCircle size={15} />
              Enviar Tutor (WhatsApp)
            </a>

            <a
              href={vetWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="public-btn public-btn--whatsapp"
            >
              <MessageCircle size={15} />
              Enviar Veterinário (WhatsApp)
            </a>
          </div>
        </div>

        <ReportSheetA4 report={matchedReport} />
      </main>
    );
  }

  const demoReports = reports.slice(0, 4);

  return (
    <main className="public-report-page no-print">
      <div className="public-lookup-shell">
        <div className="public-lookup-topbar">
          <div className="public-lookup-brand">
            <img
              src="./logo-petcenter.jpeg"
              alt={CLINIC_INFO.name}
              className="public-lookup-logo"
            />
            <div>
              <strong style={{ color: '#1e2168', display: 'block', fontSize: '15px' }}>
                {CLINIC_INFO.name}
              </strong>
              <span style={{ color: '#505c56', fontSize: '12.5px' }}>
                Conferência Online de Laudos
              </span>
            </div>
          </div>

          <button
            type="button"
            className="public-btn"
            onClick={() => go('/')}
          >
            <ArrowLeft size={15} />
            Voltar ao site
          </button>
        </div>

        <section className="public-lookup-card" aria-label="Consulta de protocolo">
          <h1 className="public-lookup-title">Consultar Laudo Laboratorial</h1>
          <p className="public-lookup-subtitle">
            Digite o código do protocolo informado no atendimento ou no WhatsApp
            para visualizar e baixar o laudo oficial em PDF.
          </p>

          <form className="public-lookup-form" onSubmit={handleSearchSubmit}>
            <label htmlFor="protocol-search-input" className="sr-only">
              Código do protocolo
            </label>
            <input
              id="protocol-search-input"
              type="text"
              className="public-lookup-input"
              placeholder="Ex.: PCM-2026-0148"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="public-btn public-btn--primary">
              <Search size={15} />
              Consultar laudo
            </button>
          </form>

          {normalizedId && (
            <div className="public-lookup-error" role="alert">
              Protocolo <strong className="mono">{normalizedId}</strong> não
              encontrado. Confira os números do comprovante ou abra um dos
              protocolos de demonstração abaixo.
            </div>
          )}

          {demoReports.length > 0 && (
            <div className="public-lookup-demos">
              <p className="public-lookup-demos-label">
                Protocolos disponíveis para demonstração
              </p>
              <div className="public-demo-chips">
                {demoReports.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="public-demo-chip"
                    onClick={() => {
                      setQuery(item.id);
                      go(`/laudo/${encodeURIComponent(item.id)}`);
                    }}
                  >
                    <span className="public-demo-chip-id mono">{item.id}</span>
                    <span className="public-demo-chip-meta">
                      {item.patient?.name || 'Paciente'} · {item.examProfileName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
