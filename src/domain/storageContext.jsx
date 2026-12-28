import { createContext, useContext, useEffect, useState } from 'react';
import { buildReportSnapshot } from './clinicalEngine.js';
import {
  CLINIC_INFO,
  EXAM_PROFILES,
  INITIAL_PATIENTS,
  INITIAL_REFERENCE_BANK,
  INITIAL_REPORTS,
  INITIAL_TUTORS,
  INITIAL_VETS,
} from './seedData.js';

const STORAGE_KEY = 'pcm_portal_v1';

const PortalContext = createContext(null);

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getDefaultState() {
  return {
    tutors: deepClone(INITIAL_TUTORS),
    patients: deepClone(INITIAL_PATIENTS),
    vets: deepClone(INITIAL_VETS),
    referenceBank: deepClone(INITIAL_REFERENCE_BANK),
    reports: deepClone(INITIAL_REPORTS),
    auth: null,
  };
}

function readStoredState() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = getDefaultState();
    return {
      tutors: Array.isArray(parsed.tutors) ? parsed.tutors : defaults.tutors,
      patients: Array.isArray(parsed.patients) ? parsed.patients : defaults.patients,
      vets: Array.isArray(parsed.vets) ? parsed.vets : defaults.vets,
      referenceBank:
        parsed.referenceBank && typeof parsed.referenceBank === 'object'
          ? parsed.referenceBank
          : defaults.referenceBank,
      reports: Array.isArray(parsed.reports) ? parsed.reports : defaults.reports,
      auth: parsed.auth?.user ? { ...parsed.auth, isAuthenticated: true } : null,
    };
  } catch {
    return getDefaultState();
  }
}

function writeStoredState(state) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

function nextCodeId(items, prefix) {
  const maxNum = items.reduce((max, item) => {
    const match = String(item.id || '').match(/(\d+)$/);
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 0);
  return `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
}

function nextReportProtocol(reports) {
  const maxSeq = reports.reduce((max, r) => {
    const match = String(r.id || '').match(/PCM-\d{4}-(\d+)/);
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 148);
  return `PCM-2026-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function PortalProvider({ children }) {
  const [state, setState] = useState(() => readStoredState());

  useEffect(() => {
    writeStoredState(state);
  }, [state]);

  const login = (emailOrCrmv, password) => {
    const identifier = String(emailOrCrmv || '').trim();
    const pass = String(password || '').trim();

    if (!identifier || !pass) {
      return { ok: false, error: 'Informe e-mail ou CRMV e senha para acessar.' };
    }

    const lower = identifier.toLowerCase();
    const matchedVet = state.vets.find(
      (v) =>
        v.email?.toLowerCase() === lower ||
        v.crmv?.toLowerCase() === lower ||
        v.name?.toLowerCase() === lower
    );

    const user = matchedVet
      ? {
          name: matchedVet.name,
          crmv: matchedVet.crmv,
          specialty: matchedVet.clinic,
          email: matchedVet.email,
        }
      : {
          ...CLINIC_INFO.responsibleVet,
          email: identifier.includes('@') ? identifier : CLINIC_INFO.email,
        };

    setState((prev) => ({
      ...prev,
      auth: {
        isAuthenticated: true,
        user,
        loggedInAt: new Date().toISOString(),
      },
    }));

    return { ok: true, user };
  };

  const loginDemo = () => {
    const user = {
      ...CLINIC_INFO.responsibleVet,
      email: CLINIC_INFO.email,
    };
    setState((prev) => ({
      ...prev,
      auth: {
        isAuthenticated: true,
        user,
        loggedInAt: new Date().toISOString(),
        isDemo: true,
      },
    }));
    return { ok: true, user };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, auth: null }));
  };

  const addTutor = (tutor) => {
    const created = {
      ...tutor,
      id: tutor.id || nextCodeId(state.tutors, 'TUT'),
    };
    setState((prev) => ({
      ...prev,
      tutors: [created, ...prev.tutors],
    }));
    return created;
  };

  const updateTutor = (id, patch) => {
    setState((prev) => ({
      ...prev,
      tutors: prev.tutors.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const deleteTutor = (id) => {
    setState((prev) => ({
      ...prev,
      tutors: prev.tutors.filter((t) => t.id !== id),
    }));
  };

  const addPatient = (patient) => {
    const created = {
      ...patient,
      id: patient.id || nextCodeId(state.patients, 'PAC'),
    };
    setState((prev) => ({
      ...prev,
      patients: [created, ...prev.patients],
    }));
    return created;
  };

  const updatePatient = (id, patch) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deletePatient = (id) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.filter((p) => p.id !== id),
    }));
  };

  const addVet = (vet) => {
    const created = {
      ...vet,
      id: vet.id || nextCodeId(state.vets, 'VET'),
    };
    setState((prev) => ({
      ...prev,
      vets: [created, ...prev.vets],
    }));
    return created;
  };

  const updateVet = (id, patch) => {
    setState((prev) => ({
      ...prev,
      vets: prev.vets.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const deleteVet = (id) => {
    setState((prev) => ({
      ...prev,
      vets: prev.vets.filter((v) => v.id !== id),
    }));
  };

  const updateReferenceParam = (examKey, species, ageGroup, paramKey, patch) => {
    setState((prev) => {
      const currentList = prev.referenceBank?.[examKey]?.[species]?.[ageGroup] || [];
      const updatedList = currentList.map((param) =>
        param.key === paramKey ? { ...param, ...patch } : param
      );
      return {
        ...prev,
        referenceBank: {
          ...prev.referenceBank,
          [examKey]: {
            ...(prev.referenceBank[examKey] || {}),
            [species]: {
              ...(prev.referenceBank[examKey]?.[species] || {}),
              [ageGroup]: updatedList,
            },
          },
        },
      };
    });
  };

  const addReferenceParam = (examKey, species, ageGroup, newParam) => {
    setState((prev) => {
      const currentList = prev.referenceBank?.[examKey]?.[species]?.[ageGroup] || [];
      const key =
        newParam.key ||
        String(newParam.label || 'param')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');

      const paramToAdd = {
        key,
        label: newParam.label,
        unit: newParam.unit || '',
        min: Number(newParam.min),
        max: Number(newParam.max),
      };

      return {
        ...prev,
        referenceBank: {
          ...prev.referenceBank,
          [examKey]: {
            ...(prev.referenceBank[examKey] || {}),
            [species]: {
              ...(prev.referenceBank[examKey]?.[species] || {}),
              [ageGroup]: [...currentList, paramToAdd],
            },
          },
        },
      };
    });
  };

  const deleteReferenceParam = (examKey, species, ageGroup, paramKey) => {
    setState((prev) => {
      const currentList = prev.referenceBank?.[examKey]?.[species]?.[ageGroup] || [];
      return {
        ...prev,
        referenceBank: {
          ...prev.referenceBank,
          [examKey]: {
            ...(prev.referenceBank[examKey] || {}),
            [species]: {
              ...(prev.referenceBank[examKey]?.[species] || {}),
              [ageGroup]: currentList.filter((p) => p.key !== paramKey),
            },
          },
        },
      };
    });
  };

  const emitReport = (payload) => {
    const patient =
      payload.patient ||
      state.patients.find((p) => p.id === payload.patientId) ||
      null;
    const tutor =
      payload.tutor ||
      state.tutors.find((t) => t.id === (payload.tutorId || patient?.tutorId)) ||
      null;
    const vet =
      payload.vet || state.vets.find((v) => v.id === payload.vetId) || null;
    const profile = EXAM_PROFILES.find((e) => e.key === payload.examProfileKey);

    const snapshot = buildReportSnapshot(
      {
        id: payload.id || nextReportProtocol(state.reports),
        patient,
        tutor,
        vet,
        examProfileKey: payload.examProfileKey,
        examProfileName: payload.examProfileName || profile?.name || payload.examProfileKey,
        sampleType: payload.sampleType || profile?.sampleType || 'Amostra biológica',
        valuesMap: payload.valuesMap || {},
        notes: payload.notes || '',
        responsibleVet:
          payload.responsibleVet ||
          state.auth?.user ||
          CLINIC_INFO.responsibleVet,
        issuedAt: payload.issuedAt || new Date().toISOString(),
        status: payload.status || 'Aguardando liberação',
      },
      state.referenceBank
    );

    setState((prev) => ({
      ...prev,
      reports: [snapshot, ...prev.reports],
    }));

    return snapshot;
  };

  const updateReportStatus = (reportId, status) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status } : r
      ),
    }));
  };

  const resetDemoData = () => {
    setState((prev) => ({
      ...getDefaultState(),
      auth: prev.auth,
    }));
  };

  const value = {
    clinic: CLINIC_INFO,
    examProfiles: EXAM_PROFILES,
    tutors: state.tutors,
    patients: state.patients,
    vets: state.vets,
    referenceBank: state.referenceBank,
    reports: state.reports,
    auth: state.auth,
    isAuthenticated: Boolean(state.auth),
    login,
    loginDemo,
    logout,
    addTutor,
    updateTutor,
    deleteTutor,
    addPatient,
    updatePatient,
    deletePatient,
    addVet,
    updateVet,
    deleteVet,
    updateReferenceParam,
    addReferenceParam,
    deleteReferenceParam,
    emitReport,
    updateReportStatus,
    resetDemoData,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortalStore() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortalStore deve ser usado dentro de PortalProvider');
  }
  return ctx;
}
