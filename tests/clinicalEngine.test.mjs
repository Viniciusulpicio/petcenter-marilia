import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateAgeInfo,
  parseClinicalNumber,
  evaluateParameter,
  formatRefRange,
  buildReportSnapshot,
} from '../src/domain/clinicalEngine.js';
import {
  CLINIC_INFO,
  EXAM_PROFILES,
  INITIAL_PATIENTS,
  INITIAL_REFERENCE_BANK,
  INITIAL_REPORTS,
  INITIAL_TUTORS,
  INITIAL_VETS,
} from '../src/domain/seedData.js';
import {
  buildBookingWhatsAppUrl,
  buildReportWhatsAppUrl,
} from '../src/domain/whatsappLinks.js';

test('calculateAgeInfo respects Filhote/Adulto/Idoso boundaries for Canino and Felino', () => {
  // Canino: 11 meses -> Filhote; 12 meses -> Adulto
  const dog11m = calculateAgeInfo('Canino', '2026-01-28', '2026-12-28');
  assert.equal(dog11m.months, 11);
  assert.equal(dog11m.ageGroup, 'Filhote');
  assert.equal(dog11m.label, '11 meses');

  const dog12m = calculateAgeInfo('Canino', '2025-12-28', '2026-12-28');
  assert.equal(dog12m.months, 12);
  assert.equal(dog12m.ageGroup, 'Adulto');
  assert.equal(dog12m.label, '1 ano');

  // Canino: 96 meses (8 anos) -> Idoso
  const dog95m = calculateAgeInfo('Canino', '2019-01-28', '2026-12-28');
  assert.equal(dog95m.months, 95);
  assert.equal(dog95m.ageGroup, 'Adulto');

  const dog96m = calculateAgeInfo('Canino', '2018-12-28', '2026-12-28');
  assert.equal(dog96m.months, 96);
  assert.equal(dog96m.ageGroup, 'Idoso');
  assert.equal(dog96m.label, '8 anos');

  // Felino: 96 meses -> Adulto; 120 meses (10 anos) -> Idoso
  const cat96m = calculateAgeInfo('Felino', '2018-12-28', '2026-12-28');
  assert.equal(cat96m.months, 96);
  assert.equal(cat96m.ageGroup, 'Adulto');

  const cat119m = calculateAgeInfo('Felino', '2017-01-28', '2026-12-28');
  assert.equal(cat119m.months, 119);
  assert.equal(cat119m.ageGroup, 'Adulto');

  const cat120m = calculateAgeInfo('Felino', '2016-12-28', '2026-12-28');
  assert.equal(cat120m.months, 120);
  assert.equal(cat120m.ageGroup, 'Idoso');

  // Human pt-BR age labels
  assert.equal(calculateAgeInfo('Canino', '2026-06-20', '2026-12-28').label, '6 meses');
  assert.equal(calculateAgeInfo('Canino', '2025-09-10', '2026-12-28').label, '1 ano e 3 meses');
  assert.equal(calculateAgeInfo('Canino', '2022-12-10', '2026-12-28').label, '4 anos');
  assert.equal(calculateAgeInfo('Felino', '2016-08-03', '2026-12-28').label, '10 anos e 4 meses');
});

test('parseClinicalNumber accepts comma and dot decimals and rejects blank/invalid', () => {
  assert.equal(parseClinicalNumber('2,4'), 2.4);
  assert.equal(parseClinicalNumber('2.4'), 2.4);
  assert.equal(parseClinicalNumber('  14,5  '), 14.5);
  assert.equal(parseClinicalNumber('0'), 0);
  assert.equal(parseClinicalNumber(''), null);
  assert.equal(parseClinicalNumber('   '), null);
  assert.equal(parseClinicalNumber(null), null);
  assert.equal(parseClinicalNumber(undefined), null);
  assert.equal(parseClinicalNumber('abc'), null);
  assert.equal(parseClinicalNumber('2,4,5'), null);
});

test('evaluateParameter returns empty for blank and accurately classifies low/normal/high', () => {
  const ref = { min: 10, max: 20 };

  const blankRes = evaluateParameter('', ref);
  assert.deepEqual(blankRes, {
    numericValue: null,
    status: 'empty',
    positionPct: null,
  });

  const whitespaceRes = evaluateParameter('   ', ref);
  assert.equal(whitespaceRes.status, 'empty');

  const lowRes = evaluateParameter('8', ref);
  assert.equal(lowRes.status, 'low');
  assert.equal(lowRes.numericValue, 8);
  assert.equal(lowRes.positionPct, 15);

  const veryLowRes = evaluateParameter('0', ref);
  assert.equal(veryLowRes.status, 'low');
  assert.equal(veryLowRes.positionPct, 0);

  const minRes = evaluateParameter('10', ref);
  assert.equal(minRes.status, 'normal');
  assert.equal(minRes.positionPct, 25);

  const midRes = evaluateParameter('15', ref);
  assert.equal(midRes.status, 'normal');
  assert.equal(midRes.positionPct, 50);

  const maxRes = evaluateParameter('20', ref);
  assert.equal(maxRes.status, 'normal');
  assert.equal(maxRes.positionPct, 75);

  const highRes = evaluateParameter('22,5', ref);
  assert.equal(highRes.status, 'high');
  assert.equal(highRes.numericValue, 22.5);
  assert.equal(highRes.positionPct, 87.5);

  const veryHighRes = evaluateParameter('35', ref);
  assert.equal(veryHighRes.status, 'high');
  assert.equal(veryHighRes.positionPct, 100);
});

test('formatRefRange uses pt-BR comma decimals', () => {
  assert.equal(formatRefRange(5.5, 8.5), '5,5 – 8,5');
  assert.equal(formatRefRange(10, 88), '10 – 88');
});

test('buildReportSnapshot freezes reference ranges and resists later referenceBank edits', () => {
  const bankClone = JSON.parse(JSON.stringify(INITIAL_REFERENCE_BANK));
  const patient = INITIAL_PATIENTS.find((p) => p.id === 'PAC-02'); // Mia, Felino Idoso
  const tutor = INITIAL_TUTORS.find((t) => t.id === patient.tutorId);
  const vet = INITIAL_VETS[0];

  const snapshot = buildReportSnapshot(
    {
      id: 'PCM-2026-9999',
      patient,
      tutor,
      vet,
      examProfileKey: 'renal',
      examProfileName: 'Perfil Renal',
      sampleType: 'Soro sanguíneo',
      valuesMap: {
        ureia: '60',
        creatinina: '2,4',
        fosforo: '',
      },
      notes: 'Controle semestral.',
      responsibleVet: CLINIC_INFO.responsibleVet,
      issuedAt: '2026-12-28T14:00:00',
    },
    bankClone
  );

  assert.equal(snapshot.patient.ageGroup, 'Idoso');
  assert.equal(snapshot.patient.ageLabel, '10 anos e 4 meses');
  assert.equal(snapshot.alertsCount, 1);
  assert.match(snapshot.highlight, /Creatinina 2,4 mg\/dL \(acima de 2\)/);

  const creatBefore = snapshot.parameters.find((p) => p.key === 'creatinina');
  assert.equal(creatBefore.min, 0.8);
  assert.equal(creatBefore.max, 2.0);
  assert.equal(creatBefore.status, 'high');

  const fosforoBefore = snapshot.parameters.find((p) => p.key === 'fosforo');
  assert.equal(fosforoBefore.status, 'empty');

  // Mutate the reference bank after emission
  const bankCreat = bankClone.renal.Felino.Idoso.find((p) => p.key === 'creatinina');
  bankCreat.min = 1.0;
  bankCreat.max = 3.0;
  bankClone.renal.Felino.Idoso.push({
    key: 'novo_param',
    label: 'Novo',
    unit: 'U/L',
    min: 1,
    max: 5,
  });

  // Snapshot must remain unchanged
  const creatAfter = snapshot.parameters.find((p) => p.key === 'creatinina');
  assert.equal(creatAfter.min, 0.8);
  assert.equal(creatAfter.max, 2.0);
  assert.equal(creatAfter.status, 'high');
  assert.equal(
    snapshot.parameters.some((p) => p.key === 'novo_param'),
    false
  );
});

test('whatsappLinks generates valid encoded URLs', () => {
  const bookingUrl = buildBookingWhatsAppUrl({
    species: 'Canino',
    size: 'Médio',
    service: 'Banho e Tosa',
    period: 'Manhã',
    petName: 'Thor',
  });
  assert.ok(bookingUrl.startsWith('https://wa.me/5514991943623?text='));
  const decodedBooking = decodeURIComponent(bookingUrl.split('?text=')[1]);
  assert.match(decodedBooking, /Thor/);
  assert.match(decodedBooking, /Banho e Tosa/);

  const reportUrl = buildReportWhatsAppUrl({
    recipientPhone: '(14) 99645-8821',
    recipientName: 'Carlos Eduardo Lima',
    report: INITIAL_REPORTS[0],
    publicUrl: 'https://petcentermarilia.com.br/#/laudo/PCM-2026-0148',
  });
  assert.ok(reportUrl.startsWith('https://wa.me/5514996458821?text='));
  const decodedReport = decodeURIComponent(reportUrl.split('?text=')[1]);
  assert.match(decodedReport, /PCM-2026-0148/);
  assert.match(decodedReport, /Mia/);
  assert.match(decodedReport, /Perfil Renal/);
  assert.match(decodedReport, /https:\/\/petcentermarilia\.com\.br\/#\/laudo\/PCM-2026-0148/);
});

test('seedData contains complete expected dataset', () => {
  assert.equal(EXAM_PROFILES.length, 4);
  assert.equal(INITIAL_TUTORS.length, 6);
  assert.equal(INITIAL_PATIENTS.length, 7);
  assert.equal(INITIAL_VETS.length, 4);
  assert.equal(INITIAL_REPORTS.length, 8);

  const ids = new Set(INITIAL_REPORTS.map((r) => r.id));
  assert.ok(ids.has('PCM-2026-0146'));
  assert.ok(ids.has('PCM-2026-0147'));
  assert.ok(ids.has('PCM-2026-0148'));
});
