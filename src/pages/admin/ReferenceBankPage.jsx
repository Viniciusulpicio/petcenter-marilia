import React, { useEffect, useState } from 'react';
import { Check, Plus, Save, Trash2, X } from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';
import {
  formatClinicalNumber,
  parseClinicalNumber,
} from '../../domain/clinicalEngine.js';

const SPECIES_OPTIONS = ['Canino', 'Felino'];
const AGE_GROUP_OPTIONS = ['Filhote', 'Adulto', 'Idoso'];

function ReferenceRow({ param, onSave, onDelete }) {
  const [label, setLabel] = useState(param.label);
  const [minText, setMinText] = useState(formatClinicalNumber(param.min));
  const [maxText, setMaxText] = useState(formatClinicalNumber(param.max));
  const [unit, setUnit] = useState(param.unit || '');
  const [rowError, setRowError] = useState('');

  useEffect(() => {
    setLabel(param.label);
    setMinText(formatClinicalNumber(param.min));
    setMaxText(formatClinicalNumber(param.max));
    setUnit(param.unit || '');
    setRowError('');
  }, [param]);

  const isDirty =
    label !== param.label ||
    minText !== formatClinicalNumber(param.min) ||
    maxText !== formatClinicalNumber(param.max) ||
    unit !== (param.unit || '');

  const handleSave = () => {
    const parsedMin = parseClinicalNumber(minText);
    const parsedMax = parseClinicalNumber(maxText);
    if (!label.trim()) {
      setRowError('Informe o nome do parâmetro.');
      return;
    }
    if (parsedMin === null || parsedMax === null) {
      setRowError('Mínimo e máximo devem ser valores numéricos.');
      return;
    }
    if (parsedMin > parsedMax) {
      setRowError('Mínimo não pode ser maior que o máximo.');
      return;
    }
    setRowError('');
    onSave(param.key, {
      label: label.trim(),
      min: parsedMin,
      max: parsedMax,
      unit: unit.trim(),
    });
  };

  return (
    <tr>
      <td>
        <input
          type="text"
          className="adm-input adm-input-sm"
          aria-label={`Nome do parâmetro ${param.label}`}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        {rowError && (
          <div className="adm-queue-highlight" role="alert">
            {rowError}
          </div>
        )}
      </td>
      <td style={{ width: '125px' }}>
        <input
          type="text"
          inputMode="decimal"
          className="adm-input adm-input-sm mono"
          aria-label={`Valor mínimo de ${param.label}`}
          value={minText}
          onChange={(e) => setMinText(e.target.value)}
        />
      </td>
      <td style={{ width: '125px' }}>
        <input
          type="text"
          inputMode="decimal"
          className="adm-input adm-input-sm mono"
          aria-label={`Valor máximo de ${param.label}`}
          value={maxText}
          onChange={(e) => setMaxText(e.target.value)}
        />
      </td>
      <td style={{ width: '135px' }}>
        <input
          type="text"
          className="adm-input adm-input-sm mono"
          aria-label={`Unidade de ${param.label}`}
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
      </td>
      <td className="adm-cell-nowrap">
        <div className="adm-row-actions">
          <button
            type="button"
            className={`adm-btn adm-btn-sm ${
              isDirty ? 'adm-btn-primary' : ''
            }`}
            onClick={handleSave}
          >
            <Save size={13} aria-hidden="true" />
            <span>Salvar</span>
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-danger adm-btn-sm"
            onClick={() => onDelete(param.key, param.label)}
          >
            <Trash2 size={13} aria-hidden="true" />
            <span>Remover</span>
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ReferenceBankPage({ onNavigate }) {
  const {
    examProfiles,
    referenceBank,
    updateReferenceParam,
    addReferenceParam,
    deleteReferenceParam,
  } = usePortalStore();

  const [examKey, setExamKey] = useState(examProfiles[0]?.key || 'hemograma');
  const [species, setSpecies] = useState('Canino');
  const [ageGroup, setAgeGroup] = useState('Adulto');
  const [feedback, setFeedback] = useState(null);

  const [newLabel, setNewLabel] = useState('');
  const [newMin, setNewMin] = useState('');
  const [newMax, setNewMax] = useState('');
  const [newUnit, setNewUnit] = useState('');

  const selectedExam = examProfiles.find((e) => e.key === examKey);
  const currentParams =
    referenceBank?.[examKey]?.[species]?.[ageGroup] || [];

  const handleSaveParam = (paramKey, patch) => {
    updateReferenceParam(examKey, species, ageGroup, paramKey, patch);
    setFeedback({
      type: 'ok',
      text: `Salvo (${patch.label}) — novos laudos já usam esta faixa. Laudos já emitidos permanecem inalterados.`,
    });
  };

  const handleDeleteParam = (paramKey, label) => {
    deleteReferenceParam(examKey, species, ageGroup, paramKey);
    setFeedback({
      type: 'ok',
      text: `Parâmetro "${label}" removido de ${selectedExam?.name} · ${species} · ${ageGroup}.`,
    });
  };

  const handleAddParam = (e) => {
    e.preventDefault();
    const parsedMin = parseClinicalNumber(newMin);
    const parsedMax = parseClinicalNumber(newMax);

    if (!newLabel.trim()) {
      setFeedback({
        type: 'bad',
        text: 'Informe o nome do novo parâmetro laboratorial.',
      });
      return;
    }
    if (parsedMin === null || parsedMax === null) {
      setFeedback({
        type: 'bad',
        text: 'Informe valores numéricos válidos para mínimo e máximo (use vírgula ou ponto).',
      });
      return;
    }
    if (parsedMin > parsedMax) {
      setFeedback({
        type: 'bad',
        text: 'O valor mínimo não pode ser maior que o valor máximo.',
      });
      return;
    }

    addReferenceParam(examKey, species, ageGroup, {
      label: newLabel.trim(),
      min: parsedMin,
      max: parsedMax,
      unit: newUnit.trim(),
    });

    setNewLabel('');
    setNewMin('');
    setNewMax('');
    setNewUnit('');
    setFeedback({
      type: 'ok',
      text: 'Parâmetro adicionado — novos laudos já usam esta faixa.',
    });
  };

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Banco de Referências Clínicas</h1>
          <p className="adm-page-finding">
            Ajuste as faixas fisiológicas por exame, espécie e faixa etária.
            Alterações valem imediatamente para novas emissões.
          </p>
        </div>

        <button
          type="button"
          className="adm-btn adm-btn-brand"
          onClick={() => onNavigate('/sistema/emitir')}
        >
          <span>Testar em novo laudo</span>
        </button>
      </div>

      <section
        className="adm-matrix-controls"
        aria-label="Seleção da matriz de referência"
      >
        <div className="adm-field">
          <label htmlFor="ref-exam-select" className="adm-label">
            Exame / Perfil laboratorial
          </label>
          <select
            id="ref-exam-select"
            className="adm-select"
            value={examKey}
            onChange={(e) => {
              setExamKey(e.target.value);
              setFeedback(null);
            }}
          >
            {examProfiles.map((profile) => (
              <option key={profile.key} value={profile.key}>
                {profile.name} ({profile.sampleType})
              </option>
            ))}
          </select>
        </div>

        <div className="adm-field">
          <span className="adm-label">Espécie</span>
          <div className="adm-seg-group" role="group" aria-label="Espécie">
            {SPECIES_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                className={`adm-seg-btn ${species === sp ? 'is-active' : ''}`}
                aria-pressed={species === sp}
                onClick={() => {
                  setSpecies(sp);
                  setFeedback(null);
                }}
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="adm-field">
          <span className="adm-label">Faixa Etária</span>
          <div className="adm-seg-group" role="group" aria-label="Faixa etária">
            {AGE_GROUP_OPTIONS.map((grp) => (
              <button
                key={grp}
                type="button"
                className={`adm-seg-btn ${ageGroup === grp ? 'is-active' : ''}`}
                aria-pressed={ageGroup === grp}
                onClick={() => {
                  setAgeGroup(grp);
                  setFeedback(null);
                }}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="adm-matrix-note">
        <span>
          Matriz ativa: <strong>{selectedExam?.name}</strong>
        </span>
        <span
          className={
            species === 'Felino'
              ? 'adm-species-pill is-felino'
              : 'adm-species-pill is-canino'
          }
        >
          <span className="adm-species-dot" aria-hidden="true" />
          {species}
        </span>
        <span
          className={
            ageGroup === 'Filhote'
              ? 'adm-badge adm-badge-blue'
              : ageGroup === 'Idoso'
              ? 'adm-badge adm-badge-warn'
              : 'adm-badge adm-badge-emerald'
          }
        >
          {ageGroup}
        </span>
        <span>
          (<strong className="num">{currentParams.length}</strong> parâmetros) ·
          Filhote &lt; 12 meses; Idoso &ge; 8 anos (Canino) ou &ge; 10 anos
          (Felino).
        </span>
      </div>

      {feedback && (
        <div
          className={`adm-feedback ${
            feedback.type === 'ok' ? 'adm-feedback-ok' : 'adm-feedback-bad'
          }`}
          role="status"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {feedback.type === 'ok' && <Check size={15} aria-hidden="true" />}
            {feedback.text}
          </span>
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="adm-table-wrap">
        {currentParams.length === 0 ? (
          <div className="adm-empty">
            Nenhum parâmetro cadastrado para esta combinação. Adicione abaixo.
          </div>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Parâmetro</th>
                <th>Mínimo</th>
                <th>Máximo</th>
                <th>Unidade</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {currentParams.map((param) => (
                <ReferenceRow
                  key={`${examKey}-${species}-${ageGroup}-${param.key}`}
                  param={param}
                  onSave={handleSaveParam}
                  onDelete={handleDeleteParam}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form className="adm-add-param-box" onSubmit={handleAddParam}>
        <h2 className="adm-form-title">
          Adicionar novo parâmetro em {selectedExam?.name} ({species} · {ageGroup})
        </h2>

        <div className="adm-add-param-grid">
          <div className="adm-field">
            <label htmlFor="new-param-label" className="adm-label">
              Parâmetro *
            </label>
            <input
              id="new-param-label"
              type="text"
              className="adm-input"
              placeholder="Ex.: Potássio (K+)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="new-param-min" className="adm-label">
              Mínimo *
            </label>
            <input
              id="new-param-min"
              type="text"
              inputMode="decimal"
              className="adm-input mono"
              placeholder="Ex.: 3,5"
              value={newMin}
              onChange={(e) => setNewMin(e.target.value)}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="new-param-max" className="adm-label">
              Máximo *
            </label>
            <input
              id="new-param-max"
              type="text"
              inputMode="decimal"
              className="adm-input mono"
              placeholder="Ex.: 5,5"
              value={newMax}
              onChange={(e) => setNewMax(e.target.value)}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="new-param-unit" className="adm-label">
              Unidade
            </label>
            <input
              id="new-param-unit"
              type="text"
              className="adm-input mono"
              placeholder="Ex.: mEq/L"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
            />
          </div>

          <button type="submit" className="adm-btn adm-btn-primary">
            <Plus size={16} aria-hidden="true" />
            <span>Adicionar parâmetro</span>
          </button>
        </div>
      </form>
    </div>
  );
}
