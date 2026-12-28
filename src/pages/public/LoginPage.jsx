import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { usePortalStore } from '../../domain/storageContext.jsx';

export function LoginPage({ onNavigate }) {
  const { login, loginDemo, clinic } = usePortalStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleDemoLogin = () => {
    setError('');
    loginDemo();
    onNavigate('/sistema');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    onNavigate('/sistema');
  };

  return (
    <div className="login-shell">
      <aside className="login-visual" aria-label="Apresentação do portal clínico">
        <img
          src="./media/clinica-vet.jpg"
          alt="Atendimento clínico veterinário no Pet Center Marília"
          className="login-visual-img"
        />

        <div className="login-visual-top">
          <div className="login-clinic-badge">
            <span className="login-clinic-dot" aria-hidden="true" />
            <span>
              {clinic.name} · {clinic.unit}
            </span>
          </div>
        </div>

        <div className="login-visual-bottom">
          <div className="login-visual-card">
            <p className="login-visual-eyebrow">Laboratório Clínico Veterinário</p>
            <h1 className="login-visual-title">
              Emissão de laudos com faixas de referência por espécie e idade.
            </h1>
            <p className="login-visual-copy">
              Ambiente restrito à equipe médica veterinária e aos patologistas
              clínicos do {clinic.name}.
            </p>
            <ul className="login-visual-facts">
              <li>
                <CheckCircle2 size={15} color="#86efac" aria-hidden="true" />
                <span>Cálculo automático de faixa etária (Filhote, Adulto e Idoso)</span>
              </li>
              <li>
                <CheckCircle2 size={15} color="#86efac" aria-hidden="true" />
                <span>Snapshot imutável do exame pronto para impressão A4 e PDF</span>
              </li>
              <li>
                <CheckCircle2 size={15} color="#86efac" aria-hidden="true" />
                <span>Banco de referências editável para cães e gatos</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      <main className="login-form-pane">
        <div className="login-card">
          <div className="login-brand-row">
            <img
              src="./logo-petcenter.jpeg"
              alt="Logotipo Pet Center Marília"
              className="login-logo"
            />
            <div>
              <p className="login-brand-name">{clinic.name}</p>
              <p className="login-brand-sub">Portal Interno de Laudos Veterinários</p>
            </div>
          </div>

          <h2 className="login-heading">Acesso da equipe clínica</h2>
          <p className="login-subtitle">
            Entre com seu e-mail corporativo ou número do CRMV para emitir e
            liberar resultados laboratoriais.
          </p>

          <button
            type="button"
            className="login-demo-btn"
            onClick={handleDemoLogin}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Entrar como demonstração (Dr. Diego Fuzzo · CRMV-SP 27211)</span>
          </button>

          <div className="login-divider">ou acesse com credenciais</div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <div className="adm-field">
              <label htmlFor="login-id" className="adm-label">
                E-mail ou CRMV
              </label>
              <input
                id="login-id"
                type="text"
                className="adm-input"
                placeholder="ex.: diego@petcentermarilia.com.br ou CRMV-SP 27211"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="adm-field">
              <label htmlFor="login-pass" className="adm-label">
                Senha
              </label>
              <input
                id="login-pass"
                type="password"
                className="adm-input"
                placeholder="Digite sua senha de acesso"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="adm-btn adm-btn-primary">
              <Lock size={15} aria-hidden="true" />
              <span>Entrar no sistema</span>
            </button>
          </form>

          <div className="login-footer-row">
            <button
              type="button"
              className="login-back-link"
              onClick={() => onNavigate('/')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Voltar para o site público</span>
            </button>
            <span className="login-unit-note">{clinic.cityState}</span>
          </div>
        </div>
      </main>
    </div>
  );
}
