import React, { useMemo, useState } from 'react';
import {
  FilePlus2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';
import { calculateAgeInfo } from '../../domain/clinicalEngine.js';

const EMPTY_TUTOR = {
  name: '',
  phone: '',
  document: '',
  neighborhood: '',
  city: 'Marília/SP',
};

const EMPTY_PATIENT = {
  tutorId: '',
  name: '',
  species: 'Canino',
  breed: '',
  sex: 'Macho',
  weightKg: '',
  birthDate: '',
};

const EMPTY_VET = {
  name: '',
  crmv: '',
  clinic: 'Pet Center Marília',
  phone: '',
  email: '',
};

function getAgeGroupBadgeClass(ageGroup) {
  if (ageGroup === 'Filhote') return 'adm-badge adm-badge-blue';
  if (ageGroup === 'Idoso') return 'adm-badge adm-badge-warn';
  return 'adm-badge adm-badge-emerald';
}

function getSpeciesPillClass(species) {
  return species === 'Felino'
    ? 'adm-species-pill is-felino'
    : 'adm-species-pill is-canino';
}

export function RecordsPage({ onNavigate }) {
  const {
    tutors,
    patients,
    vets,
    addTutor,
    updateTutor,
    deleteTutor,
    addPatient,
    updatePatient,
    deletePatient,
    addVet,
    updateVet,
    deleteVet,
  } = usePortalStore();

  const [activeTab, setActiveTab] = useState('tutors');
  const [searchByTab, setSearchByTab] = useState({
    tutors: '',
    patients: '',
    vets: '',
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [tutorForm, setTutorForm] = useState(EMPTY_TUTOR);
  const [patientForm, setPatientForm] = useState(EMPTY_PATIENT);
  const [vetForm, setVetForm] = useState(EMPTY_VET);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
  };

  const resetFormState = () => {
    setFormOpen(false);
    setEditingId(null);
    setTutorForm(EMPTY_TUTOR);
    setPatientForm({
      ...EMPTY_PATIENT,
      tutorId: tutors[0]?.id || '',
    });
    setVetForm(EMPTY_VET);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setFormOpen(false);
    setEditingId(null);
    setFeedback(null);
  };

  const openCreateForm = () => {
    setFeedback(null);
    setEditingId(null);
    if (activeTab === 'tutors') setTutorForm(EMPTY_TUTOR);
    if (activeTab === 'patients') {
      setPatientForm({
        ...EMPTY_PATIENT,
        tutorId: tutors[0]?.id || '',
      });
    }
    if (activeTab === 'vets') setVetForm(EMPTY_VET);
    setFormOpen(true);
  };

  const openEditTutor = (tutor) => {
    setFeedback(null);
    setEditingId(tutor.id);
    setTutorForm({
      name: tutor.name || '',
      phone: tutor.phone || '',
      document: tutor.document || '',
      neighborhood: tutor.neighborhood || '',
      city: tutor.city || 'Marília/SP',
    });
    setFormOpen(true);
  };

  const openEditPatient = (patient) => {
    setFeedback(null);
    setEditingId(patient.id);
    setPatientForm({
      tutorId: patient.tutorId || '',
      name: patient.name || '',
      species: patient.species || 'Canino',
      breed: patient.breed || '',
      sex: patient.sex || 'Macho',
      weightKg: patient.weightKg !== undefined ? String(patient.weightKg) : '',
      birthDate: patient.birthDate || '',
    });
    setFormOpen(true);
  };

  const openEditVet = (vet) => {
    setFeedback(null);
    setEditingId(vet.id);
    setVetForm({
      name: vet.name || '',
      crmv: vet.crmv || '',
      clinic: vet.clinic || '',
      phone: vet.phone || '',
      email: vet.email || '',
    });
    setFormOpen(true);
  };

  const handleTutorSubmit = (e) => {
    e.preventDefault();
    if (!tutorForm.name.trim() || !tutorForm.phone.trim()) {
      showFeedback('bad', 'Informe ao menos nome e telefone/WhatsApp do tutor.');
      return;
    }
    const payload = {
      name: tutorForm.name.trim(),
      phone: tutorForm.phone.trim(),
      document: tutorForm.document.trim(),
      neighborhood: tutorForm.neighborhood.trim(),
      city: tutorForm.city.trim() || 'Marília/SP',
    };
    if (editingId) {
      updateTutor(editingId, payload);
      showFeedback('ok', `Tutor ${payload.name} atualizado com sucesso.`);
    } else {
      addTutor(payload);
      showFeedback('ok', `Tutor ${payload.name} cadastrado com sucesso.`);
    }
    resetFormState();
  };

  const handlePatientSubmit = (e) => {
    e.preventDefault();
    if (
      !patientForm.tutorId ||
      !patientForm.name.trim() ||
      !patientForm.birthDate
    ) {
      showFeedback(
        'bad',
        'Selecione o tutor vinculado e informe nome e data de nascimento do paciente.'
      );
      return;
    }
    const normalizedWeight = Number(
      String(patientForm.weightKg || '0').replace(',', '.')
    );
    const payload = {
      tutorId: patientForm.tutorId,
      name: patientForm.name.trim(),
      species: patientForm.species,
      breed: patientForm.breed.trim() || 'SRD',
      sex: patientForm.sex,
      weightKg: Number.isFinite(normalizedWeight) ? normalizedWeight : 0,
      birthDate: patientForm.birthDate,
    };
    if (editingId) {
      updatePatient(editingId, payload);
      showFeedback('ok', `Paciente ${payload.name} atualizado com sucesso.`);
    } else {
      addPatient(payload);
      showFeedback('ok', `Paciente ${payload.name} cadastrado com sucesso.`);
    }
    resetFormState();
  };

  const handleVetSubmit = (e) => {
    e.preventDefault();
    if (!vetForm.name.trim() || !vetForm.crmv.trim()) {
      showFeedback('bad', 'Informe o nome completo e o número do CRMV.');
      return;
    }
    const payload = {
      name: vetForm.name.trim(),
      crmv: vetForm.crmv.trim(),
      clinic: vetForm.clinic.trim() || 'Pet Center Marília',
      phone: vetForm.phone.trim(),
      email: vetForm.email.trim(),
    };
    if (editingId) {
      updateVet(editingId, payload);
      showFeedback('ok', `Veterinário ${payload.name} atualizado com sucesso.`);
    } else {
      addVet(payload);
      showFeedback('ok', `Veterinário ${payload.name} cadastrado com sucesso.`);
    }
    resetFormState();
  };

  const handleDeleteTutor = (tutor) => {
    const linkedCount = patients.filter((p) => p.tutorId === tutor.id).length;
    if (linkedCount > 0) {
      showFeedback(
        'bad',
        `Não é possível remover ${tutor.name}: existem ${linkedCount} paciente(s) vinculado(s).`
      );
      return;
    }
    deleteTutor(tutor.id);
    showFeedback('ok', `Tutor ${tutor.name} removido.`);
  };

  const handleDeletePatient = (patient) => {
    deletePatient(patient.id);
    showFeedback('ok', `Paciente ${patient.name} removido.`);
  };

  const handleDeleteVet = (vet) => {
    deleteVet(vet.id);
    showFeedback('ok', `Veterinário ${vet.name} removido.`);
  };

  const tutorMap = useMemo(() => {
    const map = {};
    tutors.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tutors]);

  const petsCountByTutor = useMemo(() => {
    const counts = {};
    patients.forEach((p) => {
      counts[p.tutorId] = (counts[p.tutorId] || 0) + 1;
    });
    return counts;
  }, [patients]);

  const query = (searchByTab[activeTab] || '').trim().toLowerCase();

  const filteredTutors = useMemo(() => {
    if (!query) return tutors;
    return tutors.filter((t) =>
      [t.name, t.phone, t.document, t.neighborhood, t.city, t.id]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [tutors, query]);

  const filteredPatients = useMemo(() => {
    if (!query) return patients;
    return patients.filter((p) => {
      const tutorName = tutorMap[p.tutorId]?.name || '';
      return [p.name, p.species, p.breed, p.sex, p.id, tutorName]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [patients, tutorMap, query]);

  const filteredVets = useMemo(() => {
    if (!query) return vets;
    return vets.filter((v) =>
      [v.name, v.crmv, v.clinic, v.phone, v.email, v.id]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [vets, query]);

  const liveAgePreview = useMemo(() => {
    if (!patientForm.birthDate) return null;
    return calculateAgeInfo(patientForm.species, patientForm.birthDate);
  }, [patientForm.species, patientForm.birthDate]);

  const createLabel =
    activeTab === 'tutors'
      ? 'Novo tutor'
      : activeTab === 'patients'
      ? 'Novo paciente'
      : 'Novo veterinário';

  return (
    <div>
      <div className="adm-page-header">
        <div>
          <h1 className="adm-page-title">Cadastros da Clínica</h1>
          <p className="adm-page-finding">
            Gerencie tutores, pacientes com cálculo etário automático e
            veterinários solicitantes.
          </p>
        </div>

        <button
          type="button"
          className="adm-btn adm-btn-primary"
          onClick={openCreateForm}
        >
          <Plus size={16} aria-hidden="true" />
          <span>{createLabel}</span>
        </button>
      </div>

      <div className="adm-tabs" role="tablist" aria-label="Categorias de cadastro">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tutors'}
          className={`adm-tab ${activeTab === 'tutors' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('tutors')}
        >
          <span>Tutores (Clientes)</span>
          <span className="adm-tab-count">{tutors.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'patients'}
          className={`adm-tab ${activeTab === 'patients' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('patients')}
        >
          <span>Pacientes / Animais</span>
          <span className="adm-tab-count">{patients.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vets'}
          className={`adm-tab ${activeTab === 'vets' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('vets')}
        >
          <span>Veterinários Solicitantes</span>
          <span className="adm-tab-count">{vets.length}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`adm-feedback ${
            feedback.type === 'ok' ? 'adm-feedback-ok' : 'adm-feedback-bad'
          }`}
          role="status"
        >
          <span>{feedback.text}</span>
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

      {formOpen && activeTab === 'tutors' && (
        <form className="adm-form-panel" onSubmit={handleTutorSubmit}>
          <h2 className="adm-form-title">
            {editingId ? 'Editar tutor' : 'Cadastrar novo tutor'}
          </h2>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label htmlFor="tutor-name" className="adm-label">
                Nome completo *
              </label>
              <input
                id="tutor-name"
                type="text"
                className="adm-input"
                value={tutorForm.name}
                onChange={(e) =>
                  setTutorForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ex.: Mariana Oliveira"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="tutor-phone" className="adm-label">
                Telefone / WhatsApp *
              </label>
              <input
                id="tutor-phone"
                type="text"
                className="adm-input"
                value={tutorForm.phone}
                onChange={(e) =>
                  setTutorForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="(14) 99712-4410"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="tutor-doc" className="adm-label">
                CPF / Documento
              </label>
              <input
                id="tutor-doc"
                type="text"
                className="adm-input"
                value={tutorForm.document}
                onChange={(e) =>
                  setTutorForm((prev) => ({
                    ...prev,
                    document: e.target.value,
                  }))
                }
                placeholder="000.000.000-00"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="tutor-neighborhood" className="adm-label">
                Bairro
              </label>
              <input
                id="tutor-neighborhood"
                type="text"
                className="adm-input"
                value={tutorForm.neighborhood}
                onChange={(e) =>
                  setTutorForm((prev) => ({
                    ...prev,
                    neighborhood: e.target.value,
                  }))
                }
                placeholder="Ex.: Jardim Guarujá"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="tutor-city" className="adm-label">
                Cidade
              </label>
              <input
                id="tutor-city"
                type="text"
                className="adm-input"
                value={tutorForm.city}
                onChange={(e) =>
                  setTutorForm((prev) => ({ ...prev, city: e.target.value }))
                }
                placeholder="Marília/SP"
              />
            </div>
          </div>

          <div className="adm-form-actions">
            <button
              type="button"
              className="adm-btn"
              onClick={resetFormState}
            >
              Cancelar
            </button>
            <button type="submit" className="adm-btn adm-btn-primary">
              {editingId ? 'Salvar alterações' : 'Salvar tutor'}
            </button>
          </div>
        </form>
      )}

      {formOpen && activeTab === 'patients' && (
        <form className="adm-form-panel" onSubmit={handlePatientSubmit}>
          <h2 className="adm-form-title">
            {editingId ? 'Editar paciente' : 'Cadastrar novo paciente'}
          </h2>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label htmlFor="patient-tutor" className="adm-label">
                Tutor vinculado *
              </label>
              <select
                id="patient-tutor"
                className="adm-select"
                value={patientForm.tutorId}
                onChange={(e) =>
                  setPatientForm((prev) => ({
                    ...prev,
                    tutorId: e.target.value,
                  }))
                }
                required
              >
                <option value="">Selecione um tutor</option>
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="patient-name" className="adm-label">
                Nome do animal *
              </label>
              <input
                id="patient-name"
                type="text"
                className="adm-input"
                value={patientForm.name}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ex.: Thor"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="patient-species" className="adm-label">
                Espécie *
              </label>
              <select
                id="patient-species"
                className="adm-select"
                value={patientForm.species}
                onChange={(e) =>
                  setPatientForm((prev) => ({
                    ...prev,
                    species: e.target.value,
                  }))
                }
              >
                <option value="Canino">Canino</option>
                <option value="Felino">Felino</option>
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="patient-breed" className="adm-label">
                Raça
              </label>
              <input
                id="patient-breed"
                type="text"
                className="adm-input"
                value={patientForm.breed}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, breed: e.target.value }))
                }
                placeholder="Ex.: Golden Retriever ou SRD"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="patient-sex" className="adm-label">
                Sexo
              </label>
              <select
                id="patient-sex"
                className="adm-select"
                value={patientForm.sex}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, sex: e.target.value }))
                }
              >
                <option value="Macho">Macho</option>
                <option value="Fêmea">Fêmea</option>
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="patient-weight" className="adm-label">
                Peso (kg)
              </label>
              <input
                id="patient-weight"
                type="text"
                inputMode="decimal"
                className="adm-input"
                value={patientForm.weightKg}
                onChange={(e) =>
                  setPatientForm((prev) => ({
                    ...prev,
                    weightKg: e.target.value,
                  }))
                }
                placeholder="Ex.: 12,4"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="patient-birth" className="adm-label">
                Data de nascimento *
              </label>
              <input
                id="patient-birth"
                type="date"
                className="adm-input"
                value={patientForm.birthDate}
                onChange={(e) =>
                  setPatientForm((prev) => ({
                    ...prev,
                    birthDate: e.target.value,
                  }))
                }
                required
              />
              {liveAgePreview && (
                <div className="adm-age-preview">
                  <span>Classificação clínica:</span>
                  <span className={getAgeGroupBadgeClass(liveAgePreview.ageGroup)}>
                    {liveAgePreview.label} · {liveAgePreview.ageGroup}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="adm-form-actions">
            <button
              type="button"
              className="adm-btn"
              onClick={resetFormState}
            >
              Cancelar
            </button>
            <button type="submit" className="adm-btn adm-btn-primary">
              {editingId ? 'Salvar alterações' : 'Salvar paciente'}
            </button>
          </div>
        </form>
      )}

      {formOpen && activeTab === 'vets' && (
        <form className="adm-form-panel" onSubmit={handleVetSubmit}>
          <h2 className="adm-form-title">
            {editingId
              ? 'Editar veterinário solicitante'
              : 'Cadastrar novo veterinário solicitante'}
          </h2>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label htmlFor="vet-name" className="adm-label">
                Nome completo *
              </label>
              <input
                id="vet-name"
                type="text"
                className="adm-input"
                value={vetForm.name}
                onChange={(e) =>
                  setVetForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ex.: Dr. Henrique Prado"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="vet-crmv" className="adm-label">
                CRMV *
              </label>
              <input
                id="vet-crmv"
                type="text"
                className="adm-input"
                value={vetForm.crmv}
                onChange={(e) =>
                  setVetForm((prev) => ({ ...prev, crmv: e.target.value }))
                }
                placeholder="CRMV-SP 31204"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="vet-clinic" className="adm-label">
                Clínica / Hospital
              </label>
              <input
                id="vet-clinic"
                type="text"
                className="adm-input"
                value={vetForm.clinic}
                onChange={(e) =>
                  setVetForm((prev) => ({ ...prev, clinic: e.target.value }))
                }
                placeholder="Pet Center Marília"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="vet-phone" className="adm-label">
                Telefone / WhatsApp
              </label>
              <input
                id="vet-phone"
                type="text"
                className="adm-input"
                value={vetForm.phone}
                onChange={(e) =>
                  setVetForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="(14) 3417-8100"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="vet-email" className="adm-label">
                E-mail
              </label>
              <input
                id="vet-email"
                type="email"
                className="adm-input"
                value={vetForm.email}
                onChange={(e) =>
                  setVetForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="nome@clinica.com.br"
              />
            </div>
          </div>

          <div className="adm-form-actions">
            <button
              type="button"
              className="adm-btn"
              onClick={resetFormState}
            >
              Cancelar
            </button>
            <button type="submit" className="adm-btn adm-btn-primary">
              {editingId ? 'Salvar alterações' : 'Salvar veterinário'}
            </button>
          </div>
        </form>
      )}

      <div className="adm-toolbar">
        <div className="adm-search-box">
          <Search size={15} className="adm-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="adm-search-input"
            placeholder={
              activeTab === 'tutors'
                ? 'Filtrar tutores por nome, CPF, telefone ou bairro...'
                : activeTab === 'patients'
                ? 'Filtrar pacientes por nome, raça, espécie ou tutor...'
                : 'Filtrar veterinários por nome, CRMV ou clínica...'
            }
            value={searchByTab[activeTab]}
            onChange={(e) =>
              setSearchByTab((prev) => ({
                ...prev,
                [activeTab]: e.target.value,
              }))
            }
          />
          {searchByTab[activeTab] && (
            <button
              type="button"
              className="adm-search-clear"
              onClick={() =>
                setSearchByTab((prev) => ({ ...prev, [activeTab]: '' }))
              }
              aria-label="Limpar filtro"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {activeTab === 'tutors' && (
        <div className="adm-table-wrap">
          {filteredTutors.length === 0 ? (
            <div className="adm-empty">
              Nenhum tutor encontrado para o filtro informado.
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Tutor</th>
                  <th>Telefone / WhatsApp</th>
                  <th>CPF / Documento</th>
                  <th>Endereço</th>
                  <th>Pets</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredTutors.map((tutor) => {
                  const linkedPets = petsCountByTutor[tutor.id] || 0;
                  return (
                    <tr key={tutor.id}>
                      <td>
                        <div className="adm-cell-primary">{tutor.name}</div>
                        <div className="adm-cell-secondary mono">{tutor.id}</div>
                      </td>
                      <td className="mono adm-cell-nowrap">{tutor.phone}</td>
                      <td className="mono adm-cell-nowrap">
                        {tutor.document || '—'}
                      </td>
                      <td>
                        {tutor.neighborhood ? `${tutor.neighborhood} · ` : ''}
                        {tutor.city || 'Marília/SP'}
                      </td>
                      <td className="adm-cell-nowrap">
                        <span className="adm-badge adm-badge-blue num">
                          {linkedPets} {linkedPets === 1 ? 'pet' : 'pets'}
                        </span>
                      </td>
                      <td className="adm-cell-nowrap">
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => openEditTutor(tutor)}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            onClick={() => handleDeleteTutor(tutor)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'patients' && (
        <div className="adm-table-wrap">
          {filteredPatients.length === 0 ? (
            <div className="adm-empty">
              Nenhum paciente encontrado para o filtro informado.
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Espécie / Raça</th>
                  <th>Idade e Faixa Clínica</th>
                  <th>Tutor vinculado</th>
                  <th>Peso</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => {
                  const ageInfo = calculateAgeInfo(
                    patient.species,
                    patient.birthDate
                  );
                  const tutor = tutorMap[patient.tutorId];
                  return (
                    <tr key={patient.id}>
                      <td>
                        <div className="adm-cell-primary">{patient.name}</div>
                        <div className="adm-cell-secondary">
                          <span className="mono">{patient.id}</span> ·{' '}
                          {patient.sex}
                        </div>
                      </td>
                      <td>
                        <div className="adm-cell-meta-row">
                          <span className={getSpeciesPillClass(patient.species)}>
                            <span
                              className="adm-species-dot"
                              aria-hidden="true"
                            />
                            {patient.species}
                          </span>
                        </div>
                        <div className="adm-cell-secondary">
                          {patient.breed || 'SRD'}
                        </div>
                      </td>
                      <td className="adm-cell-nowrap">
                        <span
                          className={getAgeGroupBadgeClass(ageInfo.ageGroup)}
                        >
                          {ageInfo.label} · {ageInfo.ageGroup}
                        </span>
                      </td>
                      <td>
                        <div className="adm-cell-primary">
                          {tutor?.name || 'Não vinculado'}
                        </div>
                        <div className="adm-cell-secondary mono">
                          {tutor?.phone || ''}
                        </div>
                      </td>
                      <td className="mono adm-cell-nowrap">
                        {patient.weightKg
                          ? `${String(patient.weightKg).replace('.', ',')} kg`
                          : '—'}
                      </td>
                      <td className="adm-cell-nowrap">
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn-primary adm-btn-sm"
                            onClick={() =>
                              onNavigate(`/sistema/emitir?patient=${patient.id}`)
                            }
                          >
                            <FilePlus2 size={13} aria-hidden="true" />
                            <span>Emitir laudo</span>
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => openEditPatient(patient)}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            onClick={() => handleDeletePatient(patient)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'vets' && (
        <div className="adm-table-wrap">
          {filteredVets.length === 0 ? (
            <div className="adm-empty">
              Nenhum veterinário encontrado para o filtro informado.
            </div>
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Veterinário</th>
                  <th>CRMV</th>
                  <th>Clínica / Hospital</th>
                  <th>Contato</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredVets.map((vet) => (
                  <tr key={vet.id}>
                    <td>
                      <div className="adm-cell-primary">{vet.name}</div>
                      <div className="adm-cell-secondary mono">{vet.id}</div>
                    </td>
                    <td className="mono adm-cell-nowrap">{vet.crmv}</td>
                    <td>{vet.clinic || '—'}</td>
                    <td>
                      <div className="mono adm-cell-nowrap">
                        {vet.phone || '—'}
                      </div>
                      <div className="adm-cell-secondary">{vet.email || ''}</div>
                    </td>
                    <td className="adm-cell-nowrap">
                      <div className="adm-row-actions">
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => openEditVet(vet)}
                        >
                          <Pencil size={13} aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-sm"
                          onClick={() => handleDeleteVet(vet)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
