import { useState } from 'react';
import {
  ArrowRight,
  FileSearch,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { CLINIC_INFO } from '../../domain/seedData.js';
import { buildBookingWhatsAppUrl } from '../../domain/whatsappLinks.js';
import { QuickBookingWidget } from '../../components/QuickBookingWidget.jsx';
import '../../styles/public-site.css';

const CLINIC_SERVICES = [
  {
    title: 'Clínica médica de pequenos animais',
    description:
      'Atendimento conduzido pelo Dr. Diego Fuzzo (CRMV-SP 27211), formado em 2009 pela Universidade Anhembi Morumbi, com consultas, check-ups e acompanhamento contínuo.',
  },
  {
    title: 'Cirurgias gerais de pequenos animais',
    description:
      'Procedimentos cirúrgicos com avaliação pré-anestésica, monitoramento cuidadoso e suporte completo no pós-operatório.',
  },
  {
    title: 'Vacinação completa',
    description:
      'Aplicação de V8, V10, antirrábica, Leishmaniose, gripe canina e giárdia com controle rigoroso de conservação e carteirinha.',
  },
  {
    title: 'Medicamentos veterinários',
    description:
      'Farmácia integrada na clínica para sair da consulta com os medicamentos prescritos e orientação de uso.',
  },
  {
    title: 'Laboratório com laudos online',
    description:
      'Hemograma, perfil renal, hepático e painel pré-cirúrgico com consulta digital por código de protocolo.',
  },
];

const PETSHOP_CATEGORIES = [
  {
    title: 'Rações e Alimentação',
    description:
      'Rações secas e úmidas, linhas Super Premium, filhotes, adultos, idosos e dietas especiais para cães e gatos.',
    whatsappText:
      'Olá, Pet Center Marília! Gostaria de consultar e pedir Rações e Alimentação com opção de delivery/retirada.',
  },
  {
    title: 'Cosméticos e Higiene',
    description:
      'Shampoos dermatológicos, condicionadores, perfumes pet, escovas, tapetes higiênicos e areias sanitárias.',
    whatsappText:
      'Olá, Pet Center Marília! Gostaria de consultar e pedir Cosméticos e Higiene com opção de delivery/retirada.',
  },
  {
    title: 'Acessórios e Brinquedos',
    description:
      'Coleiras, guias, peitorais, comedouros, camas, casinhas e brinquedos para enriquecimento diário.',
    whatsappText:
      'Olá, Pet Center Marília! Gostaria de consultar e pedir Acessórios e Brinquedos com opção de delivery/retirada.',
  },
  {
    title: 'Medicamentos e Antipulgas',
    description:
      'Antipulgas, carrapaticidas, vermífugos, suplementos e medicamentos veterinários com orientação no balcão.',
    whatsappText:
      'Olá, Pet Center Marília! Gostaria de consultar e pedir Medicamentos e Antipulgas com opção de delivery/retirada.',
  },
];

const DEMO_REPORTS = [
  { code: 'PCM-2026-0146', label: 'PCM-2026-0146 · Thor' },
  { code: 'PCM-2026-0148', label: 'PCM-2026-0148 · Mia' },
];

const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Rua+Jo%C3%A3o+Patroc%C3%ADnio+de+Ara%C3%BAjo,+16,+Jardim+Guaruj%C3%A1,+Mar%C3%ADlia,+SP,+17520-600';

const PETSHOP_WHATSAPP_URL = `https://wa.me/${CLINIC_INFO.whatsappDigits}?text=${encodeURIComponent(
  'Olá, Pet Center Marília! Gostaria de consultar disponibilidade de rações ou medicamentos no Pet Shop.'
)}`;

export function HomePage({ onNavigate }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [protocolInput, setProtocolInput] = useState('');
  const [protocolError, setProtocolError] = useState('');

  const defaultWhatsAppUrl = buildBookingWhatsAppUrl({
    service: 'Atendimento na Pet Center Marília',
  });

  const handleNavigate = (path) => {
    setMobileMenuOpen(false);
    if (typeof onNavigate === 'function') {
      onNavigate(path);
    }
  };

  const scrollToSection = (event, sectionId) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleProtocolSubmit = (event) => {
    event.preventDefault();
    const cleaned = protocolInput.trim().toUpperCase();
    if (!cleaned) {
      setProtocolError('Digite o código do protocolo (ex.: PCM-2026-0146) ou use um dos exemplos abaixo.');
      return;
    }
    setProtocolError('');
    handleNavigate(`/laudo/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="pub-page">
      {/* 1. Header fixo */}
      <header className="pub-header">
        <div className="pub-container pub-header__inner">
          <a
            href="#topo"
            className="pub-brand"
            aria-label="Pet Center Marília — Início"
            onClick={(e) => scrollToSection(e, 'topo')}
          >
            <img
              src="./logo-petcenter.jpeg"
              alt="Logotipo Pet Center Marília"
              className="pub-brand__logo"
            />
            <span className="pub-brand__meta">
              <span className="pub-brand__name">{CLINIC_INFO.name}</span>
              <span className="pub-brand__slogan">A gente ama, a gente cuida.</span>
            </span>
          </a>

          <nav className="pub-nav" aria-label="Navegação principal">
            <a href="#clinica" className="pub-nav__link" onClick={(e) => scrollToSection(e, 'clinica')}>
              Clínica
            </a>
            <a href="#banho-tosa" className="pub-nav__link" onClick={(e) => scrollToSection(e, 'banho-tosa')}>
              Banho e Tosa
            </a>
            <a href="#petshop" className="pub-nav__link" onClick={(e) => scrollToSection(e, 'petshop')}>
              Pet Shop
            </a>
            <a href="#exames" className="pub-nav__link" onClick={(e) => scrollToSection(e, 'exames')}>
              Exames
            </a>
          </nav>

          <div className="pub-header__actions">
            <button
              type="button"
              className="pub-btn pub-btn--secondary"
              onClick={() => handleNavigate('/login')}
            >
              Área Veterinária
            </button>
            <a
              href={defaultWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pub-btn pub-btn--primary"
            >
              <MessageCircle size={17} aria-hidden="true" />
              Agendar no WhatsApp
            </a>
          </div>

          <button
            type="button"
            className="pub-menu-toggle"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <div className={`pub-mobile-menu ${mobileMenuOpen ? 'is-open' : ''}`}>
          <div className="pub-mobile-menu__links">
            <a
              href="#clinica"
              className="pub-mobile-menu__link"
              onClick={(e) => scrollToSection(e, 'clinica')}
            >
              Clínica
            </a>
            <a
              href="#banho-tosa"
              className="pub-mobile-menu__link"
              onClick={(e) => scrollToSection(e, 'banho-tosa')}
            >
              Banho e Tosa
            </a>
            <a
              href="#petshop"
              className="pub-mobile-menu__link"
              onClick={(e) => scrollToSection(e, 'petshop')}
            >
              Pet Shop
            </a>
            <a
              href="#exames"
              className="pub-mobile-menu__link"
              onClick={(e) => scrollToSection(e, 'exames')}
            >
              Exames
            </a>
          </div>
          <div className="pub-mobile-menu__actions">
            <button
              type="button"
              className="pub-btn pub-btn--secondary pub-btn--full"
              onClick={() => handleNavigate('/login')}
            >
              Área Veterinária
            </button>
            <a
              href={defaultWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pub-btn pub-btn--primary pub-btn--full"
              onClick={() => setMobileMenuOpen(false)}
            >
              <MessageCircle size={17} aria-hidden="true" />
              Agendar no WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main id="topo">
        {/* 2. Hero full-bleed */}
        <section className="pub-hero" aria-labelledby="hero-title">
          <div className="pub-hero__media" aria-hidden="true">
            <img
              src="./media/clinica-vet.jpg"
              alt="Médica veterinária examinando um Golden Retriever em consultório iluminado"
              className="pub-hero__img"
            />
            <div className="pub-hero__scrim" />
          </div>

          <div className="pub-container pub-hero__content">
            <div className="pub-hero__copy">
              <h1 id="hero-title" className="pub-hero__title">
                Cuidado veterinário completo em Marília.
              </h1>
              <p className="pub-hero__subtitle">
                Consultas, cirurgias, vacinas, estética animal, pet shop e resultados de exames
                online no Jardim Guarujá.
              </p>

              <div className="pub-hero__actions">
                <a
                  href="#agendamento"
                  className="pub-btn pub-btn--primary pub-btn--lg"
                  onClick={(e) => scrollToSection(e, 'agendamento')}
                >
                  Agendar atendimento
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="pub-btn pub-btn--on-dark pub-btn--lg"
                  onClick={() => handleNavigate('/consultar')}
                >
                  <FileSearch size={18} aria-hidden="true" />
                  Consultar laudo online
                </button>
              </div>
            </div>

            <div className="pub-hero__facts">
              <span className="pub-hero__fact">
                <MapPin size={16} aria-hidden="true" />
                Rua João Patrocínio de Araújo, 16 · Jd. Guarujá
              </span>
              <span className="pub-hero__fact">
                <Phone size={16} aria-hidden="true" />
                {CLINIC_INFO.phone} · WhatsApp {CLINIC_INFO.whatsapp}
              </span>
              <span className="pub-hero__fact">A gente ama, a gente cuida.</span>
            </div>
          </div>
        </section>

        {/* 3. Clínica Veterinária, Cirurgias, Vacinas e Laboratório */}
        <section id="clinica" className="pub-section pub-clinic" aria-labelledby="clinica-title">
          <div className="pub-container pub-clinic__grid">
            <div>
              <h2 id="clinica-title" className="pub-h2">
                Clínica, cirurgia e laboratório.
              </h2>
              <p className="pub-lead">
                Clínica médica e cirúrgica de pequenos animais liderada pelo{' '}
                <strong>
                  {CLINIC_INFO.responsibleVet.name} ({CLINIC_INFO.responsibleVet.crmv})
                </strong>
                , formado em 2009 pela Universidade Anhembi Morumbi, na esquina com a Av. João
                Ramalho.
              </p>

              <ul className="pub-ledger">
                {CLINIC_SERVICES.map((item) => (
                  <li key={item.title} className="pub-ledger__item">
                    <span className="pub-ledger__title">{item.title}</span>
                    <p className="pub-ledger__desc">{item.description}</p>
                  </li>
                ))}
              </ul>

              <div className="pub-clinic__cta">
                <button
                  type="button"
                  className="pub-text-link"
                  onClick={() => handleNavigate('/login')}
                >
                  Acessar sistema de laudos
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="pub-clinic__visual">
              <img
                src="./media/banner1.jpg"
                alt="Criança abraçada a um filhote dourado em jardim verde"
                className="pub-clinic__photo"
              />
              <div className="pub-clinic__note">
                <strong>
                  {CLINIC_INFO.responsibleVet.name} · {CLINIC_INFO.responsibleVet.crmv}
                </strong>
                {CLINIC_INFO.responsibleVet.specialty}.
              </div>
            </div>
          </div>
        </section>

        {/* 4. Banho & Tosa + Agendador Rápido Interativo */}
        <section
          id="banho-tosa"
          className="pub-section pub-grooming"
          aria-labelledby="banho-title"
        >
          <div className="pub-container pub-grooming__grid">
            <div>
              <h2 id="banho-title" className="pub-h2">
                Banho, tosa e Táxi Dog com hora marcada.
              </h2>
              <p className="pub-lead">
                Estética completa para cães e gatos com manejo tranquilo, pacotes promocionais e
                busca e entrega sob agendamento em Marília.
              </p>

              <img
                src="./media/he-smells-like-wet-dog.jpg"
                alt="Cachorro feliz e recém-banhado"
                className="pub-grooming__photo"
              />

              <dl className="pub-grooming__details">
                <div>
                  <dt>Banho, tosa e hidratação</dt>
                  <dd>
                    Banho com produtos adequados ao tipo de pelagem, hidratação profunda e tosa
                    higiênica ou da raça.
                  </dd>
                </div>
                <div>
                  <dt>Aparar unhas e limpeza de orelhas</dt>
                  <dd>
                    Cuidados essenciais de rotina feitos com calma e atenção ao bem-estar do pet.
                  </dd>
                </div>
                <div>
                  <dt>Pacotes promocionais</dt>
                  <dd>
                    Planos mensais e quinzenais de banho e tosa com condições especiais para manter
                    o cuidado em dia.
                  </dd>
                </div>
                <div>
                  <dt>Busca e entrega (Táxi Dog)</dt>
                  <dd>
                    Serviço sob agendamento para buscar e levar seu pet com conforto no Jardim
                    Guarujá e região.
                  </dd>
                </div>
              </dl>
            </div>

            <div id="agendamento">
              <QuickBookingWidget />
            </div>
          </div>
        </section>

        {/* 5. Pet Shop Store & Delivery no WhatsApp */}
        <section id="petshop" className="pub-section pub-petshop" aria-labelledby="petshop-title">
          <div className="pub-container">
            <div className="pub-petshop__head">
              <h2 id="petshop-title" className="pub-h2">
                Pet Shop completo e delivery no WhatsApp.
              </h2>
              <div className="pub-petshop__head-right">
                <p className="pub-lead">
                  Escolha a categoria abaixo para consultar disponibilidade, pedir delivery em
                  Marília ou separar seu pedido para retirada no balcão.
                </p>
                <a
                  href={PETSHOP_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-btn pub-btn--brand"
                >
                  <MessageCircle size={17} aria-hidden="true" />
                  Falar com o Pet Shop · {CLINIC_INFO.whatsapp}
                </a>
              </div>
            </div>

            <div className="pub-petshop__catalog">
              {PETSHOP_CATEGORIES.map((category) => {
                const categoryUrl = `https://wa.me/${CLINIC_INFO.whatsappDigits}?text=${encodeURIComponent(
                  category.whatsappText
                )}`;
                return (
                  <article key={category.title} className="pub-petshop__card">
                    <div>
                      <h3 className="pub-petshop__card-title">{category.title}</h3>
                      <p className="pub-petshop__card-desc">{category.description}</p>
                    </div>
                    <a
                      href={categoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pub-btn pub-btn--primary pub-btn--full"
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      Pedir no WhatsApp
                    </a>
                  </article>
                );
              })}
            </div>

            <div className="pub-petshop__body pub-petshop__body--media">
              <div>
                <p className="pub-petshop__pickup">
                  Precisa repor a ração, antipulgas ou acessórios sem fila? Envie seu pedido pelo{' '}
                  <strong>{CLINIC_INFO.whatsapp}</strong> e combinamos entrega em domicílio ou
                  retirada rápida no Jardim Guarujá.
                </p>
              </div>

              <div className="pub-petshop__media">
                <figure className="pub-petshop__stage" style={{ margin: 0 }}>
                  <img
                    src="./media/dogs-real.png"
                    alt="Cães atendidos na Pet Center Marília"
                  />
                  <figcaption className="pub-petshop__caption">
                    Linha completa para cães de todos os portes
                  </figcaption>
                </figure>
                <figure className="pub-petshop__stage" style={{ margin: 0 }}>
                  <img
                    src="./media/gato-real.png"
                    alt="Gato atendido na Pet Center Marília"
                  />
                  <figcaption className="pub-petshop__caption">
                    Nutrição, areias e cuidado para felinos
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Portal de Resultados de Exames Online */}
        <section id="exames" className="pub-section pub-exams" aria-labelledby="exames-title">
          <div className="pub-container pub-exams__grid">
            <div>
              <h2 id="exames-title" className="pub-h2">
                Resultados de exames online por protocolo.
              </h2>
              <p className="pub-lead">
                Tutores e veterinários parceiros podem abrir o laudo completo digitando o código
                entregue no laboratório da Pet Center Marília.
              </p>

              <form className="pub-exams__form" onSubmit={handleProtocolSubmit} noValidate>
                <label htmlFor="protocol-lookup" className="sr-only">
                  Código do protocolo do exame
                </label>
                <input
                  id="protocol-lookup"
                  type="text"
                  className="pub-exams__input"
                  value={protocolInput}
                  onChange={(e) => {
                    setProtocolInput(e.target.value);
                    if (protocolError) setProtocolError('');
                  }}
                  placeholder="Ex.: PCM-2026-0146"
                  autoComplete="off"
                />
                <button type="submit" className="pub-btn pub-btn--primary pub-btn--lg">
                  Abrir laudo
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>

              {protocolError ? (
                <p className="pub-exams__error" role="alert">
                  {protocolError}
                </p>
              ) : null}

              <div className="pub-exams__demos">
                <span className="pub-exams__demos-label">
                  Acesso rápido para demonstração em 1 clique:
                </span>
                <div className="pub-exams__chips">
                  {DEMO_REPORTS.map((demo) => (
                    <button
                      key={demo.code}
                      type="button"
                      className="pub-demo-chip mono"
                      onClick={() => handleNavigate(`/laudo/${demo.code}`)}
                    >
                      <FileSearch size={15} aria-hidden="true" />
                      {demo.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pub-exams__visual">
              <img
                src="./media/happy-golden.jpg"
                alt="Golden Retriever saudável e sorridente"
                className="pub-exams__photo"
              />
              <button
                type="button"
                className="pub-exams__alt-link"
                onClick={() => handleNavigate('/consultar')}
              >
                Ir para a página completa de consulta de laudos
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* 7. Localização e Contato */}
        <section id="contato" className="pub-section pub-location" aria-labelledby="contato-title">
          <div className="pub-container pub-location__grid">
            <div>
              <h2 id="contato-title" className="pub-h2">
                Visite a Pet Center Marília no Jardim Guarujá.
              </h2>
              <p className="pub-location__address">
                Rua João Patrocínio de Araújo, 16 — esquina com Av. João Ramalho, Jardim Guarujá,
                Marília/SP · CEP 17520-600.
              </p>

              <div className="pub-location__actions">
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-btn pub-btn--brand pub-btn--lg"
                >
                  <MapPin size={18} aria-hidden="true" />
                  Abrir no Google Maps
                </a>
                <a
                  href={defaultWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pub-btn pub-btn--primary pub-btn--lg"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Chamar no WhatsApp
                </a>
              </div>
            </div>

            <div className="pub-contact-panel">
              <ul className="pub-contact-list">
                <li>
                  <span className="pub-contact-list__label">Telefone fixo</span>
                  <a href="tel:+551434178100" className="pub-contact-list__value num">
                    {CLINIC_INFO.phone}
                  </a>
                </li>
                <li>
                  <span className="pub-contact-list__label">WhatsApp</span>
                  <a
                    href={defaultWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pub-contact-list__value num"
                  >
                    {CLINIC_INFO.whatsapp}
                  </a>
                </li>
                <li>
                  <span className="pub-contact-list__label">Instagram</span>
                  <a
                    href="https://www.instagram.com/petcentermarilia/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pub-contact-list__value"
                  >
                    {CLINIC_INFO.instagram}
                  </a>
                </li>
                <li>
                  <span className="pub-contact-list__label">E-mail</span>
                  <a href={`mailto:${CLINIC_INFO.email}`} className="pub-contact-list__value">
                    {CLINIC_INFO.email}
                  </a>
                </li>
              </ul>

              <div className="pub-contact-panel__staff">
                <span>Equipe veterinária e laboratório</span>
                <button
                  type="button"
                  className="pub-btn pub-btn--secondary"
                  onClick={() => handleNavigate('/login')}
                >
                  <Lock size={15} aria-hidden="true" />
                  Acesso Restrito da Equipe
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé institucional */}
      <footer className="pub-footer">
        <div className="pub-container">
          <div className="pub-footer__top">
            <div className="pub-footer__brand">
              <div className="pub-footer__logo-wrap">
                <img
                  src="./logo-petcenter.jpeg"
                  alt="Pet Center Marília"
                  className="pub-footer__logo"
                />
              </div>
              <div>
                <strong>{CLINIC_INFO.name}</strong>
                <span>A gente ama, a gente cuida.</span>
              </div>
            </div>

            <div className="pub-footer__links">
              <a href="#clinica" className="pub-footer__link" onClick={(e) => scrollToSection(e, 'clinica')}>
                Clínica
              </a>
              <a href="#banho-tosa" className="pub-footer__link" onClick={(e) => scrollToSection(e, 'banho-tosa')}>
                Banho e Tosa
              </a>
              <a href="#petshop" className="pub-footer__link" onClick={(e) => scrollToSection(e, 'petshop')}>
                Pet Shop
              </a>
              <a href="#exames" className="pub-footer__link" onClick={(e) => scrollToSection(e, 'exames')}>
                Exames
              </a>
              <button
                type="button"
                className="pub-footer__link"
                onClick={() => handleNavigate('/consultar')}
              >
                Consultar laudo
              </button>
              <button
                type="button"
                className="pub-footer__link"
                onClick={() => handleNavigate('/login')}
              >
                Acesso Restrito da Equipe
              </button>
            </div>
          </div>

          <div className="pub-footer__bottom">
            <span>
              © 2026 {CLINIC_INFO.name} · {CLINIC_INFO.unit} · {CLINIC_INFO.cityState}
            </span>
            <span>Fotos de apoio: Muffet e CarbonNYC via Flickr, CC BY 2.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
