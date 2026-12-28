/**
 * Motor clínico veterinário (pt-BR) para cálculo etário, parsing numérico,
 * avaliação de faixas de referência e emissão imutável de laudos.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const NUMERIC_RE = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

function parseDateParts(dateInput) {
  if (!dateInput) return null;
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return {
      year: dateInput.getUTCFullYear(),
      month: dateInput.getUTCMonth() + 1,
      day: dateInput.getUTCDate(),
    };
  }
  const match = String(dateInput).trim().match(ISO_DATE_RE);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatPtBrAgeLabel(totalMonths) {
  const safeMonths = Math.max(0, Math.floor(totalMonths));
  const years = Math.floor(safeMonths / 12);
  const remMonths = safeMonths % 12;

  const yearPart = years === 1 ? '1 ano' : `${years} anos`;
  const monthPart = remMonths === 1 ? '1 mês' : `${remMonths} meses`;

  if (years === 0) return monthPart;
  if (remMonths === 0) return yearPart;
  return `${yearPart} e ${monthPart}`;
}

/**
 * Calcula idade em meses, rótulo em pt-BR e faixa etária clínica.
 * @param {'Canino'|'Felino'|string} species
 * @param {string|Date} birthDate
 * @param {string|Date} refDateStr
 * @returns {{ months: number, label: string, ageGroup: 'Filhote'|'Adulto'|'Idoso' }}
 */
export function calculateAgeInfo(species, birthDate, refDateStr = '2026-12-28') {
  const birth = parseDateParts(birthDate);
  const ref = parseDateParts(refDateStr) ?? parseDateParts('2026-12-28');

  if (!birth) {
    return {
      months: 0,
      label: 'Idade não informada',
      ageGroup: 'Adulto',
    };
  }

  let months = (ref.year - birth.year) * 12 + (ref.month - birth.month);
  if (ref.day < birth.day) {
    months -= 1;
  }
  months = Math.max(0, months);

  let ageGroup = 'Adulto';
  if (months < 12) {
    ageGroup = 'Filhote';
  } else {
    const seniorThreshold = species === 'Felino' ? 120 : 96;
    if (months >= seniorThreshold) {
      ageGroup = 'Idoso';
    }
  }

  return {
    months,
    label: formatPtBrAgeLabel(months),
    ageGroup,
  };
}

/**
 * Converte entrada numérica com vírgula ("2,4") ou ponto ("2.4").
 * Retorna null para string vazia, espaços ou entrada inválida (nunca 0 para vazio).
 * @param {string|number|null|undefined} rawInput
 * @returns {number|null}
 */
export function parseClinicalNumber(rawInput) {
  if (rawInput === null || rawInput === undefined) return null;
  if (typeof rawInput === 'number') {
    return Number.isFinite(rawInput) ? rawInput : null;
  }

  const trimmed = String(rawInput).trim();
  if (!trimmed) return null;

  const commaCount = (trimmed.match(/,/g) || []).length;
  const dotCount = (trimmed.match(/\./g) || []).length;
  if (commaCount + dotCount > 1) return null;

  const normalized = trimmed.replace(',', '.');
  if (!NUMERIC_RE.test(normalized)) return null;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Formata um número com vírgula decimal pt-BR.
 * @param {number} value
 * @returns {string}
 */
export function formatClinicalNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '—';
  }
  return String(Number(value)).replace('.', ',');
}

/**
 * Formata faixa de referência no padrão pt-BR ("5,5 – 8,5" ou "10 – 88").
 * @param {number} min
 * @param {number} max
 * @returns {string}
 */
export function formatRefRange(min, max) {
  return `${formatClinicalNumber(min)} – ${formatClinicalNumber(max)}`;
}

/**
 * Avalia um parâmetro laboratorial frente à faixa de referência.
 * Mapeia [min - span*0.5, max + span*0.5] para [0, 100] em positionPct.
 * @param {string|number|null|undefined} rawValue
 * @param {{ min: number, max: number }} refParam
 * @returns {{ numericValue: number|null, status: 'empty'|'low'|'normal'|'high', positionPct: number|null }}
 */
export function evaluateParameter(rawValue, refParam) {
  const numericValue = parseClinicalNumber(rawValue);
  if (numericValue === null) {
    return {
      numericValue: null,
      status: 'empty',
      positionPct: null,
    };
  }

  const min = Number(refParam?.min);
  const max = Number(refParam?.max);

  let status = 'normal';
  if (numericValue < min) {
    status = 'low';
  } else if (numericValue > max) {
    status = 'high';
  }

  const span = max - min;
  let positionPct;
  if (!Number.isFinite(span) || span <= 0) {
    if (numericValue < min) positionPct = 0;
    else if (numericValue > max) positionPct = 100;
    else positionPct = 50;
  } else {
    const lowerBound = min - span * 0.5;
    const upperBound = max + span * 0.5;
    const rawPct = ((numericValue - lowerBound) / (upperBound - lowerBound)) * 100;
    positionPct = Math.max(0, Math.min(100, Number(rawPct.toFixed(2))));
  }

  return {
    numericValue,
    status,
    positionPct,
  };
}

function formatAlertDetail(param) {
  const valStr = formatClinicalNumber(param.numericValue);
  const unitStr = param.unit ? ` ${param.unit}` : '';
  if (param.status === 'high') {
    return `${param.label} ${valStr}${unitStr} (acima de ${formatClinicalNumber(param.max)})`;
  }
  return `${param.label} ${valStr}${unitStr} (abaixo de ${formatClinicalNumber(param.min)})`;
}

function extractDateAndTime(issuedAt) {
  const str = String(issuedAt || '');
  const dateMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  const timeMatch = str.match(/T(\d{2}:\d{2})/);
  return {
    date: dateMatch ? dateMatch[1] : '2026-12-28',
    time: timeMatch ? timeMatch[1] : '12:00',
  };
}

/**
 * Constrói um snapshot congelado e imutável de um laudo veterinário.
 * Alterações futuras em referenceBank não modificam laudos já emitidos.
 */
export function buildReportSnapshot(
  {
    id,
    patient,
    tutor,
    vet,
    examProfileKey,
    examProfileName,
    sampleType,
    valuesMap = {},
    notes = '',
    responsibleVet,
    issuedAt = new Date().toISOString(),
    status = 'Aguardando liberação',
  },
  referenceBank = {}
) {
  const { date, time } = extractDateAndTime(issuedAt);
  const species = patient?.species || 'Canino';
  const ageInfo = calculateAgeInfo(species, patient?.birthDate, date);

  const refList =
    referenceBank?.[examProfileKey]?.[species]?.[ageInfo.ageGroup] || [];

  const parameters = refList.map((refParam) => {
    const rawEntry = valuesMap?.[refParam.key];
    const rawValue =
      rawEntry === null || rawEntry === undefined ? '' : String(rawEntry);
    const min = Number(refParam.min);
    const max = Number(refParam.max);
    const evaluated = evaluateParameter(rawEntry, { min, max });

    return {
      key: refParam.key,
      label: refParam.label,
      unit: refParam.unit,
      min,
      max,
      refRangeLabel: formatRefRange(min, max),
      rawValue,
      numericValue: evaluated.numericValue,
      status: evaluated.status,
      positionPct: evaluated.positionPct,
    };
  });

  const alteredParams = parameters.filter(
    (p) => p.status === 'low' || p.status === 'high'
  );
  const filledCount = parameters.filter((p) => p.status !== 'empty').length;
  const alertsCount = alteredParams.length;

  let highlight = 'Dentro das faixas de referência';
  if (alertsCount === 1) {
    highlight = formatAlertDetail(alteredParams[0]);
  } else if (alertsCount > 1) {
    const extra = alertsCount - 1;
    highlight = `${formatAlertDetail(alteredParams[0])} (+${extra} ${
      extra === 1 ? 'alteração' : 'alterações'
    })`;
  } else if (filledCount === 0) {
    highlight = 'Aguardando preenchimento dos resultados';
  }

  return {
    id,
    issuedAt,
    date,
    time,
    status,
    examProfileKey,
    examProfileName,
    sampleType,
    patient: patient
      ? {
          id: patient.id,
          tutorId: patient.tutorId,
          name: patient.name,
          species: patient.species,
          breed: patient.breed,
          sex: patient.sex,
          weightKg: patient.weightKg,
          birthDate: patient.birthDate,
          ageMonths: ageInfo.months,
          ageLabel: ageInfo.label,
          ageGroup: ageInfo.ageGroup,
        }
      : null,
    tutor: tutor
      ? {
          id: tutor.id,
          name: tutor.name,
          phone: tutor.phone,
          document: tutor.document,
          neighborhood: tutor.neighborhood,
          city: tutor.city,
        }
      : null,
    vet: vet
      ? {
          id: vet.id,
          name: vet.name,
          crmv: vet.crmv,
          clinic: vet.clinic,
          phone: vet.phone,
          email: vet.email,
        }
      : null,
    responsibleVet: responsibleVet
      ? {
          name: responsibleVet.name,
          crmv: responsibleVet.crmv,
          specialty: responsibleVet.specialty,
        }
      : null,
    notes: String(notes || ''),
    parameters,
    alertsCount,
    highlight,
  };
}
