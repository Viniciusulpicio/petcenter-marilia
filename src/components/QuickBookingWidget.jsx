import { useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { CLINIC_INFO } from '../domain/seedData.js';

const SPECIES_OPTIONS = ['Cão', 'Gato'];
const SIZE_OPTIONS = ['Pequeno', 'Médio', 'Grande'];
const SERVICE_OPTIONS = [
  'Consulta Veterinária',
  'Banho e Tosa',
  'Pacote de Banho e Tosa',
  'Vacinação',
  'Exame Laboratorial',
];
const PERIOD_OPTIONS = ['Manhã', 'Tarde'];

export function QuickBookingWidget() {
  const [species, setSpecies] = useState('Cão');
  const [size, setSize] = useState('Médio');
  const [service, setService] = useState('Banho e Tosa');
  const [period, setPeriod] = useState('Manhã');
  const [petName, setPetName] = useState('');
  const [needsTaxiDog, setNeedsTaxiDog] = useState(false);

  const cleanPetName = petName.trim();

  const previewText = useMemo(() => {
    const lines = [
      'Olá, equipe Pet Center Marília! Gostaria de solicitar um agendamento:',
    ];
    if (cleanPetName) lines.push(`• Pet: ${cleanPetName}`);
    lines.push(`• Espécie: ${species}`);
    lines.push(`• Porte: ${size}`);
    lines.push(`• Serviço: ${service}`);
    lines.push(`• Período preferido: ${period}`);
    if (needsTaxiDog) lines.push('• Busca e entrega (Táxi Dog): Sim');
    return lines.join('\n');
  }, [species, size, service, period, cleanPetName, needsTaxiDog]);

  const whatsappUrl = useMemo(
    () => `https://wa.me/${CLINIC_INFO.whatsappDigits}?text=${encodeURIComponent(previewText)}`,
    [previewText]
  );

  return (
    <div className="qb-widget" aria-label="Agendador rápido pelo WhatsApp">
      <div className="qb-widget__header">
        <h3 className="qb-widget__title">Agendamento rápido pelo WhatsApp</h3>
        <p className="qb-widget__sub">
          Selecione os dados do atendimento e abra a mensagem pronta para a nossa recepção.
        </p>
      </div>

      <div className="qb-field">
        <span className="qb-field__label">Espécie</span>
        <div className="qb-options" role="group" aria-label="Espécie">
          {SPECIES_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`qb-option ${species === item ? 'is-active' : ''}`}
              aria-pressed={species === item}
              onClick={() => setSpecies(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="qb-field">
        <span className="qb-field__label">Porte</span>
        <div className="qb-options" role="group" aria-label="Porte">
          {SIZE_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`qb-option ${size === item ? 'is-active' : ''}`}
              aria-pressed={size === item}
              onClick={() => setSize(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="qb-field">
        <span className="qb-field__label">Serviço</span>
        <div className="qb-options" role="group" aria-label="Serviço">
          {SERVICE_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`qb-option ${service === item ? 'is-active' : ''}`}
              aria-pressed={service === item}
              onClick={() => setService(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="qb-field">
        <span className="qb-field__label">Período preferido</span>
        <div className="qb-options" role="group" aria-label="Período preferido">
          {PERIOD_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`qb-option ${period === item ? 'is-active' : ''}`}
              aria-pressed={period === item}
              onClick={() => setPeriod(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="qb-field">
        <label className="qb-field__label" htmlFor="qb-pet-name">
          Nome do pet (opcional)
        </label>
        <input
          id="qb-pet-name"
          type="text"
          className="qb-input"
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          placeholder="Ex.: Thor, Mia, Bento..."
          maxLength={60}
        />
      </div>

      <div className="qb-field">
        <label className="qb-toggle" htmlFor="qb-taxi-dog">
          <input
            id="qb-taxi-dog"
            type="checkbox"
            className="qb-toggle__checkbox"
            checked={needsTaxiDog}
            onChange={(e) => setNeedsTaxiDog(e.target.checked)}
          />
          <span className="qb-toggle__text">
            Preciso de busca e entrega (Táxi Dog / Delivery)
          </span>
        </label>
      </div>

      <div className="qb-preview" aria-live="polite">
        <span className="qb-preview__label">Prévia da mensagem para o WhatsApp</span>
        <p className="qb-preview__text">{previewText}</p>
      </div>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="pub-btn pub-btn--primary pub-btn--lg pub-btn--full"
      >
        <MessageCircle size={18} aria-hidden="true" />
        Abrir agendamento no WhatsApp
      </a>
    </div>
  );
}

export default QuickBookingWidget;
