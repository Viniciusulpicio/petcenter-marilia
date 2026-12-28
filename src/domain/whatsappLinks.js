import { CLINIC_INFO } from './seedData.js';

function normalizeBrazilianPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) {
    return digits;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

/**
 * Monta URL de WhatsApp para agendamento de banho, tosa ou consulta na Pet Center Marília.
 */
export function buildBookingWhatsAppUrl({
  species = '',
  size = '',
  service = '',
  period = '',
  petName = '',
} = {}) {
  const lines = [
    'Olá, equipe Pet Center Marília! Gostaria de solicitar um agendamento:',
  ];

  if (petName) lines.push(`• Pet: ${petName}`);
  if (species) lines.push(`• Espécie: ${species}`);
  if (size) lines.push(`• Porte: ${size}`);
  if (service) lines.push(`• Serviço: ${service}`);
  if (period) lines.push(`• Período preferido: ${period}`);

  const text = lines.join('\n');
  return `https://wa.me/${CLINIC_INFO.whatsappDigits}?text=${encodeURIComponent(text)}`;
}

/**
 * Monta URL de WhatsApp com resumo limpo do laudo e link direto de visualização.
 */
export function buildReportWhatsAppUrl({
  recipientPhone,
  recipientName,
  report,
  publicUrl,
} = {}) {
  const phoneDigits = normalizeBrazilianPhone(recipientPhone);
  const greeting = recipientName ? `Olá, ${recipientName}!` : 'Olá!';
  const protocol = report?.id || '—';
  const petName = report?.patient?.name || 'seu pet';
  const examName = report?.examProfileName || 'Exame Laboratorial';

  const lines = [
    greeting,
    `O laudo laboratorial da ${CLINIC_INFO.name} está disponível:`,
    `• Protocolo: ${protocol}`,
    `• Paciente: ${petName}`,
    `• Exame: ${examName}`,
  ];

  if (publicUrl) {
    lines.push(`• Acesso direto ao laudo: ${publicUrl}`);
  }

  lines.push('Qualquer dúvida, nossa equipe veterinária está à disposição.');

  const encodedText = encodeURIComponent(lines.join('\n'));
  const target = phoneDigits ? `${phoneDigits}` : '';
  return `https://wa.me/${target}?text=${encodedText}`;
}
