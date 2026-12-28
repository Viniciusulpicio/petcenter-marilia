import { formatClinicalNumber, formatRefRange } from '../domain/clinicalEngine.js';
import { CLINIC_INFO } from '../domain/seedData.js';
import RangeGauge from './RangeGauge.jsx';
import '../styles/print-report.css';

function formatPtBrDate(isoDate) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export default function ReportSheetA4({ report, compact = false }) {
  if (!report) {
    return (
      <div className={`report-a4-sheet${compact ? ' report-a4-sheet--compact' : ''}`}>
        <p className="report-a4-empty">Nenhum laudo selecionado para visualização.</p>
      </div>
    );
  }

  const responsibleVet = report.responsibleVet || CLINIC_INFO.responsibleVet;
  const evaluatedParams = (report.parameters || []).filter(
    (param) => param.status !== 'empty'
  );
  const speciesLabel = report.patient?.species || '—';
  const ageGroupLabel = report.patient?.ageGroup || '—';
  const emissionDate = formatPtBrDate(report.date);
  const emissionTime = report.time || '—';

  return (
    <article
      className={`report-a4-sheet${compact ? ' report-a4-sheet--compact' : ''}`}
      aria-label={`Laudo laboratorial ${report.id}`}
    >
      {/* Cabeçalho oficial */}
      <header className="report-a4-header">
        <div className="report-a4-brand">
          <img
            src="./logo-petcenter.jpeg"
            alt={CLINIC_INFO.name}
            className="report-a4-logo"
          />
          <div className="report-a4-clinic">
            <h1 className="report-a4-clinic-name">{CLINIC_INFO.name}</h1>
            <p className="report-a4-clinic-sub">
              Laboratório de Patologia Clínica Veterinária
            </p>
            <p className="report-a4-clinic-line">
              Rua João Patrocínio de Araújo, 16 · Marília/SP
            </p>
            <p className="report-a4-clinic-line">
              (14) 3417-8100 · WhatsApp (14) 99194-3623
            </p>
          </div>
        </div>

        <div className="report-a4-meta mono">
          <div className="report-a4-meta-row">
            <span className="report-a4-meta-label">Protocolo</span>
            <strong className="report-a4-protocol">{report.id || 'RASCUNHO'}</strong>
          </div>
          <div className="report-a4-meta-row">
            <span className="report-a4-meta-label">Emissão</span>
            <span>
              {emissionDate} · {emissionTime}
            </span>
          </div>
          <div className="report-a4-meta-exam">{report.examProfileName || 'Exame Laboratorial'}</div>
        </div>
      </header>

      {/* Identificação em duas colunas */}
      <section className="report-a4-id-grid" aria-label="Identificação do paciente e solicitação">
        <div className="report-a4-id-box">
          <h2 className="report-a4-box-title">Paciente e Tutor</h2>
          <dl className="report-a4-dl">
            <div className="report-a4-dl-row">
              <dt>Paciente</dt>
              <dd className="report-a4-strong">{report.patient?.name || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Espécie / Raça</dt>
              <dd>
                {report.patient?.species || '—'} · {report.patient?.breed || '—'}
              </dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Sexo</dt>
              <dd>{report.patient?.sex || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Idade / Faixa</dt>
              <dd>
                {report.patient?.ageLabel || '—'} · {report.patient?.ageGroup || '—'}
              </dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Tutor</dt>
              <dd>
                {report.tutor?.name || '—'}
                {report.tutor?.phone ? ` · ${report.tutor.phone}` : ''}
              </dd>
            </div>
          </dl>
        </div>

        <div className="report-a4-id-box">
          <h2 className="report-a4-box-title">Solicitação Clínica</h2>
          <dl className="report-a4-dl">
            <div className="report-a4-dl-row">
              <dt>Veterinário</dt>
              <dd className="report-a4-strong">{report.vet?.name || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>CRMV</dt>
              <dd className="mono">{report.vet?.crmv || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Clínica</dt>
              <dd>{report.vet?.clinic || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Material</dt>
              <dd>{report.sampleType || '—'}</dd>
            </div>
            <div className="report-a4-dl-row">
              <dt>Situação</dt>
              <dd>{report.status || '—'}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Tabela de resultados */}
      <section className="report-a4-results" aria-label="Resultados laboratoriais">
        <div className="report-a4-section-head">
          <h2 className="report-a4-section-title">
            Resultados — {report.examProfileName || 'Exame Laboratorial'}
          </h2>
          <span className="report-a4-ref-badge">
            Referência: {speciesLabel} · {ageGroupLabel}
          </span>
        </div>

        {evaluatedParams.length === 0 ? (
          <div className="report-a4-empty">
            Preencha os resultados para visualizar a tabela
          </div>
        ) : (
          <table className="report-a4-table">
            <thead>
              <tr>
                <th scope="col">Parâmetro</th>
                <th scope="col">Resultado</th>
                <th scope="col">Unidade</th>
                <th scope="col">
                  Referência ({speciesLabel} · {ageGroupLabel})
                </th>
                <th scope="col" className="report-a4-col-gauge">
                  Faixa
                </th>
              </tr>
            </thead>
            <tbody>
              {evaluatedParams.map((param) => {
                const isLow = param.status === 'low';
                const isHigh = param.status === 'high';
                const isAltered = isLow || isHigh;
                const refText =
                  param.refRangeLabel || formatRefRange(param.min, param.max);

                return (
                  <tr
                    key={param.key}
                    className={isAltered ? 'report-a4-row--alert' : ''}
                  >
                    <td className="report-a4-cell-param">{param.label}</td>
                    <td className="report-a4-cell-result">
                      <span
                        className={`mono report-a4-value${
                          isAltered ? ' report-a4-value--alert' : ''
                        }`}
                      >
                        {formatClinicalNumber(param.numericValue)}
                      </span>
                      {isLow && (
                        <span className="report-a4-pill report-a4-pill--alert">
                          ↓ Abaixo
                        </span>
                      )}
                      {isHigh && (
                        <span className="report-a4-pill report-a4-pill--alert">
                          ↑ Acima
                        </span>
                      )}
                      {!isAltered && (
                        <span className="report-a4-pill report-a4-pill--normal">
                          Normal
                        </span>
                      )}
                    </td>
                    <td className="report-a4-cell-unit">{param.unit || '—'}</td>
                    <td className="report-a4-cell-ref mono">{refText}</td>
                    <td className="report-a4-cell-gauge">
                      <RangeGauge
                        min={param.min}
                        max={param.max}
                        numericValue={param.numericValue}
                        status={param.status}
                        positionPct={param.positionPct}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Parecer Laboratorial */}
      {report.notes && report.notes.trim() !== '' && (
        <section className="report-a4-notes" aria-label="Parecer laboratorial">
          <h2 className="report-a4-box-title">Parecer Laboratorial</h2>
          <p className="report-a4-notes-text">{report.notes}</p>
        </section>
      )}

      {/* Bloco de Assinatura e Autenticidade */}
      <footer className="report-a4-footer">
        <div className="report-a4-signature">
          <div className="report-a4-sig-graphic" aria-hidden="true">
            <svg
              viewBox="0 0 220 44"
              className="report-a4-sig-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 32C22 14 34 8 42 22C47 30 56 12 66 20C74 26 84 18 96 24C108 30 120 12 134 22C146 30 162 18 178 24C188 28 198 22 208 20"
                stroke="#1e2168"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M28 36C66 32 132 30 192 33"
                stroke="#1e2168"
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
            <span className="report-a4-sig-script">{responsibleVet.name}</span>
          </div>
          <div className="report-a4-sig-line" />
          <p className="report-a4-sig-name">{responsibleVet.name}</p>
          <p className="report-a4-sig-meta">
            <span className="mono">{responsibleVet.crmv}</span>
            {responsibleVet.specialty ? ` · ${responsibleVet.specialty}` : ''}
          </p>
        </div>

        <div className="report-a4-auth">
          <span>
            Documento emitido eletronicamente · Conferência online:{' '}
            <strong className="mono">#/laudo/{report.id || 'RASCUNHO'}</strong>
          </span>
        </div>
      </footer>
    </article>
  );
}
