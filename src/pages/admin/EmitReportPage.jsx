import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FilePlus2,
  MessageCircle,
  Printer,
  Sparkles,
} from 'lucide-react';
import RangeGauge from '../../components/RangeGauge.jsx';
import ReportSheetA4 from '../../components/ReportSheetA4.jsx';
import {
  buildReportSnapshot,
  calculateAgeInfo,
  evaluateParameter,
  formatClinicalNumber,
  formatRefRange,
} from '../../domain/clinicalEngine.js';
import { EXAM_PROFILES } from '../../domain/seedData.js';
import { usePortalStore } from '../../domain/storageContext.jsx';
import { buildReportWhatsAppUrl } from '../../domain/whatsappLinks.js';

const STATUS_OPTIONS = [
  'Aguardando liberação',
  'Liberado',
  'Enviado ao tutor',
];

function buildPublicUrl(reportId) {
  const hashPath = `#/laudo/${encodeURIComponent(reportId)}`;
  if (typeof window === 'undefined') return hashPath;
  return `${window.location.origin}${window.location.pathname}${hashPath}`;
}

function buildSampleValues(refParams) {
  const sample = {};
  refParams.forEach((param, index) => {
    const min = Number(param.min);
    const max = Number(param.max);
    const span = max - min;
    const isDecimal = !Number.isInteger(min) || !Number.isInteger(max) || span < 5;

    let value;
    // Gera um parâmetro discretamente acima na segunda posição para demonstrar alerta visual
    if (index === 1 && span > 0) {
      value = max + span * 0.18;
    } else {
      value = min + span * (0.42 + (index % 3) * 0.12);
    }

    const rounded = isDecimal ? Number(value.toFixed(1)) : Math.round(value);
    sample[param.key] = formatClinicalNumber(rounded);
  });
  return sample;
}

export default function EmitReportPage({ initialPatientId = '', onNavigate }) {
  const {
    patients,
    tutors,
    vets,
    referenceBank,
    auth,
    clinic,
    emitReport,
  } = usePortalStore();

  const resolveInitialPatientId = (requestedId) => {
    if (requestedId && patients.some((p) => p.id === requestedId)) {
      return requestedId;
    }
    return patients[0]?.id || '';
  };

  const [patientId, setPatientId] = useState(() =>
    resolveInitialPatientId(initialPatientId)
  );
  const [examProfileKey, setExamProfileKey] = useState(
    EXAM_PROFILES[0]?.key || 'hemograma'
  );
  const [vetId, setVetId] = useState(() => vets[0]?.id || '');
  const [status, setStatus] = useState('Aguardando liberação');
  const [valuesMap, setValuesMap] = useState({});
  const [notes, setNotes] = useState('');
  const [emittedReport, setEmittedReport] = useState(null);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialPatientId && patients.some((p) => p.id === initialPatientId)) {
      setPatientId(initialPatientId);
      setEmittedReport(null);
    }
  }, [initialPatientId, patients]);

  const go = (path) => {
    if (typeof onNavigate === 'function') {
      onNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.location.hash = path.startsWith('#') ? path : `#${path}`;
    }
  };

  const tutorsById = useMemo(() => {
    const map = new Map();
    tutors.forEach((t) => map.set(t.id, t));
    return map;
  }, [tutors]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === patientId) || null,
    [patients, patientId]
  );

  const selectedTutor = useMemo(
    () => (selectedPatient ? tutorsById.get(selectedPatient.tutorId) || null : null),
    [selectedPatient, tutorsById]
  );

  const selectedVet = useMemo(
    () => vets.find((v) => v.id === vetId) || null,
    [vets, vetId]
  );

  const selectedProfile = useMemo(
    () => EXAM_PROFILES.find((e) => e.key === examProfileKey) || EXAM_PROFILES[0],
    [examProfileKey]
  );

  const ageInfo = useMemo(() => {
    if (!selectedPatient) return null;
    return calculateAgeInfo(selectedPatient.species, selectedPatient.birthDate);
  }, [selectedPatient]);

  const refParams = useMemo(() => {
    if (!selectedPatient || !ageInfo) return [];
    return (
      referenceBank?.[examProfileKey]?.[selectedPatient.species]?.[
        ageInfo.ageGroup
      ] || []
    );
  }, [referenceBank, examProfileKey, selectedPatient, ageInfo]);

  const livePreviewReport = useMemo(() => {
    if (emittedReport) return emittedReport;
    return buildReportSnapshot(
      {
        id: 'RASCUNHO',
        patient: selectedPatient,
        tutor: selectedTutor,
        vet: selectedVet,
        examProfileKey,
        examProfileName: selectedProfile?.name || examProfileKey,
        sampleType: selectedProfile?.sampleType || 'Amostra biológica',
        valuesMap,
        notes,
        responsibleVet: auth?.user || clinic?.responsibleVet,
        issuedAt: new Date().toISOString(),
        status,
      },
      referenceBank
    );
  }, [
    emittedReport,
    selectedPatient,
    selectedTutor,
    selectedVet,
    examProfileKey,
    selectedProfile,
    valuesMap,
    notes,
    auth,
    clinic,
    status,
    referenceBank,
  ]);

  const handlePatientChange = (nextId) => {
    setPatientId(nextId);
    setEmittedReport(null);
    setFormError('');
  };

  const handleExamChange = (nextKey) => {
    setExamProfileKey(nextKey);
    setValuesMap({});
    setEmittedReport(null);
    setFormError('');
  };

  const handleParamChange = (paramKey, rawVal) => {
    setValuesMap((prev) => ({
      ...prev,
      [paramKey]: rawVal,
    }));
    if (emittedReport) setEmittedReport(null);
    if (formError) setFormError('');
  };

  const handleFillSample = () => {
    if (!refParams.length) return;
    setValuesMap(buildSampleValues(refParams));
    if (!notes.trim() && selectedPatient && ageInfo) {
      setNotes(
        `Amostra analisada conforme referência automática para ${selectedPatient.species} · ${ageInfo.ageGroup}. Correlacionar achados laboratoriais com exame físico e histórico clínico.`
      );
    }
    setEmittedReport(null);
    setFormError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedPatient) {
      setFormError('Selecione um paciente antes de emitir o laudo.');
      return;
    }

    const filledCount = refParams.filter(
      (p) => evaluateParameter(valuesMap[p.key], p).status !== 'empty'
    ).length;

    if (filledCount === 0) {
      setFormError(
        'Preencha pelo menos um parâmetro clínico ou clique em "Preencher valores de exemplo".'
      );
      return;
    }

    const created = emitReport({
      patientId: selectedPatient.id,
      tutorId: selectedTutor?.id,
      vetId: selectedVet?.id,
      examProfileKey,
      examProfileName: selectedProfile?.name,
      sampleType: selectedProfile?.sampleType,
      valuesMap,
      notes,
      status,
    });

    setEmittedReport(created);
    setCopied(false);
    setFormError('');
  };

  const handleResetForNew = () => {
    setEmittedReport(null);
    setValuesMap({});
    setNotes('');
    setCopied(false);
    setFormError('');
  };

  const handleCopyLink = async () => {
    if (!emittedReport || typeof window === 'undefined') return;
    const url = buildPublicUrl(emittedReport.id);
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

  const emittedPublicUrl = emittedReport ? buildPublicUrl(emittedReport.id) : '';
  const tutorWaUrl = emittedReport
    ? buildReportWhatsAppUrl({
        recipientPhone: emittedReport.tutor?.phone,
        recipientName: emittedReport.tutor?.name,
        report: emittedReport,
        publicUrl: emittedPublicUrl,
      })
    : '';
  const vetWaUrl = emittedReport
    ? buildReportWhatsAppUrl({
        recipientPhone: emittedReport.vet?.phone,
        recipientName: emittedReport.vet?.name,
        report: emittedReport,
        publicUrl: emittedPublicUrl,
      })
    : '';

  return (
    <div className="emit-page">
      <style>{`
        .emit-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          gap: 20px;
          align-items: start;
        }
        .emit-form-col {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }
        .emit-preview-col {
          position: sticky;
          top: 16px;
          min-width: 0;
        }
        .emit-step-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 12px;
        }
        .emit-step-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: var(--brand-blue-soft, #eef0fb);
          color: var(--brand-blue-deep, #1e2168);
          font-size: 12px;
          font-weight: 700;
          margin-right: 8px;
          flex: none;
        }
        .emit-step-title {
          margin: 0;
          font-size: 15px;
          font-weight: 600;
          color: var(--app-text, var(--text, #111815));
          display: flex;
          align-items: center;
        }
        .emit-patient-strip {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 8px;
          background: var(--app-raised, var(--raised, #f7faf8));
          border: 1px solid var(--app-border, var(--border, #dfe5e1));
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px 14px;
        }
        .emit-strip-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .emit-strip-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--app-muted, var(--muted, #505c56));
        }
        .emit-strip-value {
          font-size: 13px;
          font-weight: 500;
          color: var(--app-text, var(--text, #111815));
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .emit-fields-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .emit-fields-grid--3 {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .emit-ref-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 10px 12px;
          border-radius: 8px;
          background: var(--brand-green-soft, #e6f6ed);
          border: 1px solid #bfe6cf;
          color: var(--status-ok-ink, #064e26);
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 12px;
        }
        .emit-params-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .emit-param-row {
          display: grid;
          grid-template-columns: minmax(120px, 1.15fr) 136px minmax(92px, 0.85fr) 86px 110px;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border: 1px solid var(--app-border, var(--border, #dfe5e1));
          border-radius: 8px;
          background: var(--app-surface, var(--surface, #ffffff));
        }
        .emit-param-row--alert {
          border-color: #f5c2c0;
          background: #fff9f9;
        }
        .emit-param-label {
          font-size: 13.5px;
          font-weight: 600;
          color: var(--app-text, var(--text, #111815));
        }
        .emit-input-group {
          display: flex;
          align-items: center;
          border: 1px solid var(--app-control, var(--control, #c5cfc9));
          border-radius: 6px;
          background: #ffffff;
          overflow: hidden;
        }
        .emit-input-group:focus-within {
          border-color: var(--brand-blue, #2e3191);
          outline: 2px solid rgba(46, 49, 145, 0.14);
        }
        .emit-param-input {
          width: 100%;
          min-width: 0;
          height: 32px;
          padding: 0 8px;
          border: 0;
          outline: none;
          font-size: 13.5px;
          font-weight: 600;
          color: var(--app-text, var(--text, #111815));
          background: transparent;
        }
        .emit-param-unit {
          padding: 0 8px 0 4px;
          font-size: 11.5px;
          color: var(--app-muted, var(--muted, #505c56));
          white-space: nowrap;
        }
        .emit-param-ref {
          font-size: 12px;
          color: var(--app-muted, var(--muted, #505c56));
          white-space: nowrap;
        }
        .emit-textarea {
          width: 100%;
          min-height: 88px;
          padding: 10px 12px;
          border: 1px solid var(--app-control, var(--control, #c5cfc9));
          border-radius: 6px;
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--app-text, var(--text, #111815));
          background: #ffffff;
          resize: vertical;
        }
        .emit-textarea:focus {
          outline: 2px solid rgba(46, 49, 145, 0.15);
          border-color: var(--brand-blue, #2e3191);
        }
        .emit-error {
          padding: 10px 12px;
          border-radius: 8px;
          background: var(--status-bad-bg, #fee2e2);
          border: 1px solid #f5c2c0;
          color: var(--status-bad-ink, #881c1c);
          font-size: 13px;
          margin-bottom: 12px;
        }
        .emit-submit-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 14px;
        }
        .emit-success-bar {
          margin-bottom: 18px;
          padding: 14px 16px;
          border-radius: 10px;
          background: var(--brand-green-soft, #e6f6ed);
          border: 1px solid #9ed9b7;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .emit-success-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .emit-success-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 600;
          color: var(--status-ok-ink, #064e26);
        }
        .emit-success-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }
        .emit-btn-whatsapp {
          background: #ffffff;
          border: 1px solid #6bc492;
          color: #064e26;
          text-decoration: none;
        }
        .emit-btn-whatsapp:hover {
          background: #d2f0df;
        }
        .emit-preview-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .emit-preview-label {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--app-muted, var(--muted, #505c56));
        }
        @media (max-width: 1180px) {
          .emit-layout {
            grid-template-columns: 1fr;
          }
          .emit-preview-col {
            position: static;
          }
        }
        @media (max-width: 720px) {
          .emit-patient-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .emit-fields-grid,
          .emit-fields-grid--3 {
            grid-template-columns: 1fr;
          }
          .emit-param-row {
            grid-template-columns: 1fr 1fr;
          }
        }
        @media print {
          .emit-layout {
            display: block !important;
          }
          .emit-preview-col {
            position: static !important;
          }
        }
      `}</style>

      {/* Cabeçalho da página */}
      <div className="title-row no-print">
        <div>
          <h1 className="page-title">Emitir Laudo Laboratorial</h1>
          <p className="page-finding">
            Faixa etária e valores de referência são carregados automaticamente
            conforme espécie e idade do paciente.
          </p>
        </div>
        <div className="title-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => go('/sistema/historico')}
          >
            Ver histórico
          </button>
        </div>
      </div>

      {/* Barra de sucesso imediato após emissão */}
      {emittedReport && (
        <section
          className="emit-success-bar no-print"
          role="status"
          aria-live="polite"
        >
          <div className="emit-success-head">
            <div className="emit-success-title">
              <CheckCircle2 size={18} />
              <span>
                Laudo <strong className="mono">{emittedReport.id}</strong>{' '}
                emitido com sucesso para{' '}
                <strong>{emittedReport.patient?.name}</strong> (
                {emittedReport.examProfileName}).
              </span>
            </div>
            <span className="pill pill-positive">
              {emittedReport.alertsCount > 0
                ? `${emittedReport.alertsCount} ${
                    emittedReport.alertsCount === 1
                      ? 'alteração sinalizada'
                      : 'alterações sinalizadas'
                  }`
                : 'Sem alterações'}
            </span>
          </div>

          <div className="emit-success-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              Baixar / Imprimir PDF
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => go(`/laudo/${emittedReport.id}`)}
            >
              <ExternalLink size={14} />
              Abrir link público
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopyLink}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Link copiado!' : 'Copiar link'}
            </button>

            <a
              href={tutorWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm emit-btn-whatsapp"
            >
              <MessageCircle size={14} />
              Enviar Tutor (WhatsApp)
            </a>

            <a
              href={vetWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm emit-btn-whatsapp"
            >
              <MessageCircle size={14} />
              Enviar Veterinário (WhatsApp)
            </a>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResetForNew}
            >
              <FilePlus2 size={14} />
              Emitir outro laudo
            </button>
          </div>
        </section>
      )}

      {/* Layout 2 colunas: Formulário clínico (esq) + Prévia A4 viva (dir) */}
      <div className="emit-layout">
        <form className="emit-form-col no-print" onSubmit={handleSubmit}>
          {/* Passo 1 — Paciente */}
          <section className="card">
            <div className="emit-step-head">
              <h2 className="emit-step-title">
                <span className="emit-step-badge">1</span>
                Paciente
              </h2>
              {ageInfo && (
                <span className="pill pill-positive">
                  Faixa etária automática: {ageInfo.ageGroup}
                </span>
              )}
            </div>

            <label htmlFor="emit-patient-select" className="field-label">
              Selecione o paciente cadastrado
            </label>
            <select
              id="emit-patient-select"
              className="select-control"
              value={patientId}
              onChange={(e) => handlePatientChange(e.target.value)}
            >
              {patients.length === 0 && (
                <option value="">Nenhum paciente cadastrado</option>
              )}
              {patients.map((p) => {
                const tutor = tutorsById.get(p.tutorId);
                return (
                  <option key={p.id} value={p.id}>
                    {`${p.name} (${p.species} · ${p.breed}) — Tutor: ${
                      tutor?.name || 'Não informado'
                    }`}
                  </option>
                );
              })}
            </select>

            {selectedPatient && ageInfo && (
              <div className="emit-patient-strip">
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Tutor</span>
                  <span className="emit-strip-value">
                    {selectedTutor?.name || '—'}
                  </span>
                </div>
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Espécie / Raça</span>
                  <span className="emit-strip-value">
                    {selectedPatient.species} · {selectedPatient.breed}
                  </span>
                </div>
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Sexo / Peso</span>
                  <span className="emit-strip-value num">
                    {selectedPatient.sex} ·{' '}
                    {selectedPatient.weightKg
                      ? `${formatClinicalNumber(selectedPatient.weightKg)} kg`
                      : '—'}
                  </span>
                </div>
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Idade calculada</span>
                  <span className="emit-strip-value">{ageInfo.label}</span>
                </div>
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Faixa etária</span>
                  <span className="emit-strip-value">
                    <span className="pill pill-neutral">{ageInfo.ageGroup}</span>
                  </span>
                </div>
                <div className="emit-strip-item">
                  <span className="emit-strip-label">Contato do tutor</span>
                  <span className="emit-strip-value mono">
                    {selectedTutor?.phone || '—'}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Passo 2 — Exame & Veterinário Solicitante */}
          <section className="card">
            <div className="emit-step-head">
              <h2 className="emit-step-title">
                <span className="emit-step-badge">2</span>
                Exame e Veterinário Solicitante
              </h2>
            </div>

            <div className="emit-fields-grid emit-fields-grid--3">
              <div>
                <label htmlFor="emit-exam-select" className="field-label">
                  Perfil do exame
                </label>
                <select
                  id="emit-exam-select"
                  className="select-control"
                  value={examProfileKey}
                  onChange={(e) => handleExamChange(e.target.value)}
                >
                  {EXAM_PROFILES.map((profile) => (
                    <option key={profile.key} value={profile.key}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="emit-vet-select" className="field-label">
                  Veterinário solicitante
                </label>
                <select
                  id="emit-vet-select"
                  className="select-control"
                  value={vetId}
                  onChange={(e) => {
                    setVetId(e.target.value);
                    if (emittedReport) setEmittedReport(null);
                  }}
                >
                  {vets.map((v) => (
                    <option key={v.id} value={v.id}>
                      {`${v.name} · ${v.crmv} (${v.clinic})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="emit-status-select" className="field-label">
                  Situação inicial
                </label>
                <select
                  id="emit-status-select"
                  className="select-control"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    if (emittedReport) setEmittedReport(null);
                  }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Passo 3 — Parâmetros Clínicos com lookup automático */}
          <section className="card">
            <div className="emit-step-head">
              <h2 className="emit-step-title">
                <span className="emit-step-badge">3</span>
                Parâmetros Clínicos
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleFillSample}
                disabled={!refParams.length}
              >
                <Sparkles size={14} />
                Preencher valores de exemplo
              </button>
            </div>

            {selectedPatient && ageInfo && (
              <div className="emit-ref-banner">
                <span>
                  Referências carregadas automaticamente para{' '}
                  <strong>
                    {selectedPatient.species} · {ageInfo.ageGroup}
                  </strong>
                </span>
                <span className="mono" style={{ fontSize: '12px' }}>
                  {selectedProfile?.sampleType}
                </span>
              </div>
            )}

            <div className="emit-params-list">
              {refParams.map((param) => {
                const rawValue = valuesMap[param.key] ?? '';
                const evaluated = evaluateParameter(rawValue, param);
                const isAltered =
                  evaluated.status === 'low' || evaluated.status === 'high';

                let badgeClass = 'pill pill-neutral';
                let badgeLabel = '—';
                if (evaluated.status === 'normal') {
                  badgeClass = 'pill pill-positive';
                  badgeLabel = 'Normal';
                } else if (evaluated.status === 'low') {
                  badgeClass = 'pill pill-negative';
                  badgeLabel = '↓ Abaixo';
                } else if (evaluated.status === 'high') {
                  badgeClass = 'pill pill-negative';
                  badgeLabel = '↑ Acima';
                }

                return (
                  <div
                    key={param.key}
                    className={`emit-param-row${
                      isAltered ? ' emit-param-row--alert' : ''
                    }`}
                  >
                    <label
                      htmlFor={`param-${param.key}`}
                      className="emit-param-label"
                    >
                      {param.label}
                    </label>

                    <div className="emit-input-group">
                      <input
                        id={`param-${param.key}`}
                        type="text"
                        inputMode="decimal"
                        className="emit-param-input mono"
                        placeholder="0,0"
                        value={rawValue}
                        onChange={(e) =>
                          handleParamChange(param.key, e.target.value)
                        }
                        autoComplete="off"
                      />
                      {param.unit && (
                        <span className="emit-param-unit">{param.unit}</span>
                      )}
                    </div>

                    <div
                      className="emit-param-ref mono"
                      title={`Referência: ${formatRefRange(
                        param.min,
                        param.max
                      )} ${param.unit || ''}`}
                    >
                      Ref: {formatRefRange(param.min, param.max)}
                    </div>

                    <div>
                      <span className={badgeClass}>{badgeLabel}</span>
                    </div>

                    <div>
                      <RangeGauge
                        min={param.min}
                        max={param.max}
                        numericValue={evaluated.numericValue}
                        status={evaluated.status}
                        positionPct={evaluated.positionPct}
                      />
                    </div>
                  </div>
                );
              })}

              {refParams.length === 0 && (
                <p className="cell-secondary" style={{ margin: 0 }}>
                  Nenhum parâmetro de referência configurado para esta combinação
                  de exame, espécie e faixa etária.
                </p>
              )}
            </div>
          </section>

          {/* Passo 4 — Parecer Clínico / Observações e Emissão */}
          <section className="card">
            <div className="emit-step-head">
              <h2 className="emit-step-title">
                <span className="emit-step-badge">4</span>
                Parecer Clínico / Observações
              </h2>
            </div>

            {formError && (
              <div className="emit-error" role="alert">
                {formError}
              </div>
            )}

            <label htmlFor="emit-notes-textarea" className="field-label">
              Considerações do patologista clínico (opcional)
            </label>
            <textarea
              id="emit-notes-textarea"
              className="emit-textarea"
              placeholder="Descreva observações laboratoriais, recomendações de retorno ou correlações clínicas..."
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (emittedReport) setEmittedReport(null);
              }}
            />

            <div className="emit-submit-row">
              <span className="cell-secondary">
                O laudo emitido salva um registro imutável com a referência
                vigente.
              </span>
              <button type="submit" className="btn btn-primary">
                <FilePlus2 size={15} />
                Emitir laudo e gerar PDF/Link
              </button>
            </div>
          </section>
        </form>

        {/* Coluna direita: Prévia ao vivo da Folha A4 (imprime limpa!) */}
        <div className="emit-preview-col">
          <div className="emit-preview-head no-print">
            <span className="emit-preview-label">
              {emittedReport
                ? `Laudo oficial emitido · ${emittedReport.id}`
                : 'Prévia em tempo real — Folha A4'}
            </span>
            {livePreviewReport.alertsCount > 0 ? (
              <span className="pill pill-negative">
                {livePreviewReport.alertsCount}{' '}
                {livePreviewReport.alertsCount === 1
                  ? 'parâmetro alterado'
                  : 'parâmetros alterados'}
              </span>
            ) : (
              <span className="pill pill-neutral">A4 pronto para PDF</span>
            )}
          </div>

          <ReportSheetA4 report={livePreviewReport} compact />
        </div>
      </div>
    </div>
  );
}
