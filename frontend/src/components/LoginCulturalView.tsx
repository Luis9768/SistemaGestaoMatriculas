'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { api, LoginResponse } from '@/lib/api';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';
import { PalcoRefletor } from './login/PalcoRefletor';

interface LoginCulturalViewProps {
  onLoginSucesso: (user: LoginResponse) => void | Promise<void>;
}

type EtapaRecuperacao = 'email' | 'codigo' | 'senha' | 'sucesso';

const NUMERO_ETAPA: Record<Exclude<EtapaRecuperacao, 'sucesso'>, number> = {
  email: 1,
  codigo: 2,
  senha: 3,
};

const classeInput =
  'w-full h-12 rounded-xl bg-[#18181b] border border-[#27272a] px-4 text-[15px] text-zinc-50 placeholder:text-zinc-500 outline-none transition-colors hover:border-[#3f3f46] focus:border-zinc-400 focus:ring-2 focus:ring-white/15 touch-manipulation';

const classeBotaoPrimario =
  'w-full h-12 rounded-xl bg-zinc-50 text-black text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors hover:bg-white active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b] touch-manipulation';

const classeLink =
  'text-sm font-medium text-zinc-400 hover:text-zinc-50 underline-offset-4 hover:underline cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50';

function Campo({
  id,
  rotulo,
  acao,
  children,
}: {
  id: string;
  rotulo: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label htmlFor={id} className="text-sm font-medium text-zinc-200">
          {rotulo}
        </label>
        {acao}
      </div>
      {children}
    </div>
  );
}

function CampoSenha({
  id,
  name,
  value,
  onChange,
  autoComplete,
  placeholder,
  autoFocus,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (valor: string) => void;
  autoComplete: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visivel ? 'text' : 'password'}
        required
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${classeInput} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-zinc-500 hover:text-zinc-200 rounded-r-xl cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        {visivel ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
      </button>
    </div>
  );
}

function Erro({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null;
  return (
    <p
      role="alert"
      className="mb-5 rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm leading-relaxed text-red-200 animate-shake"
    >
      {mensagem}
    </p>
  );
}

export function LoginCulturalView({ onLoginSucesso }: LoginCulturalViewProps) {
  const reduzirMovimento = usePrefersReducedMotion();

  // Login
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [abrindoCortina, setAbrindoCortina] = useState(false);

  // Recuperação de senha
  const [modo, setModo] = useState<'login' | 'recuperacao'>('login');
  const [etapaRecuperacao, setEtapaRecuperacao] = useState<EtapaRecuperacao>('email');
  const [emailRecuperacao, setEmailRecuperacao] = useState('');
  const [emailMascarado, setEmailMascarado] = useState('');
  const [codigoRecuperacao, setCodigoRecuperacao] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [recuperacaoLoading, setRecuperacaoLoading] = useState(false);
  const [recuperacaoErro, setRecuperacaoErro] = useState<string | null>(null);

  const [avisoModal, setAvisoModal] = useState<'suporte' | 'lgpd' | null>(null);

  useEffect(() => {
    if (!avisoModal) return;
    const fecharComEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAvisoModal(null);
    };
    window.addEventListener('keydown', fecharComEsc);
    return () => window.removeEventListener('keydown', fecharComEsc);
  }, [avisoModal]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !senha.trim()) {
      setErro('Informe seu e-mail e sua senha.');
      return;
    }

    try {
      setLoading(true);
      setErro(null);
      const user = await api.login(email.trim(), senha);

      // As luzes da casa acendem sobre o palco antes de seguir para o Direcionamento.
      setAbrindoCortina(true);
      if (!reduzirMovimento) {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
      await onLoginSucesso(user);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível entrar. Confira o e-mail e a senha.';
      setErro(msg);
      setLoading(false);
      setAbrindoCortina(false);
    }
  };

  const handleIniciarRecuperacao = () => {
    setModo('recuperacao');
    setEtapaRecuperacao('email');
    setEmailRecuperacao(email.trim());
    setCodigoRecuperacao('');
    setNovaSenha('');
    setConfirmarSenha('');
    setRecuperacaoErro(null);
    setErro(null);
  };

  const handleVoltarLogin = () => {
    setModo('login');
    setEtapaRecuperacao('email');
    setRecuperacaoErro(null);
    setErro(null);
  };

  const handleSolicitarCodigo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!emailRecuperacao.trim()) {
      setRecuperacaoErro('Informe o e-mail cadastrado no sistema.');
      return;
    }

    try {
      setRecuperacaoLoading(true);
      setRecuperacaoErro(null);
      const resp = await api.solicitarRecuperacaoSenha(emailRecuperacao.trim());
      setEmailMascarado(resp.emailMascarado || resp.email);
      setCodigoRecuperacao('');
      setEtapaRecuperacao('codigo');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar o código. Confira o e-mail informado.';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  const handleValidarCodigo = async (e: React.FormEvent) => {
    e.preventDefault();
    const codigo = codigoRecuperacao.trim();
    if (codigo.length !== 7) {
      setRecuperacaoErro('O código tem 7 números.');
      return;
    }

    try {
      setRecuperacaoLoading(true);
      setRecuperacaoErro(null);
      await api.validarCodigoRecuperacao(emailRecuperacao.trim(), codigo);
      setEtapaRecuperacao('senha');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Código incorreto ou expirado. Peça um novo código.';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  const handleRedefinirSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha.trim().length < 6) {
      setRecuperacaoErro('A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setRecuperacaoErro('As duas senhas não são iguais.');
      return;
    }

    try {
      setRecuperacaoLoading(true);
      setRecuperacaoErro(null);
      await api.redefinirSenha({
        email: emailRecuperacao.trim(),
        codigo: codigoRecuperacao.trim(),
        novaSenha: novaSenha.trim(),
        confirmacaoSenha: confirmarSenha.trim(),
      });
      setEtapaRecuperacao('sucesso');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível salvar a nova senha. Tente novamente.';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  const handleConcluirSucesso = () => {
    setModo('login');
    setEmail(emailRecuperacao);
    setSenha('');
    setEtapaRecuperacao('email');
    setRecuperacaoErro(null);
    setErro(null);
  };

  return (
    <>
      <main className="min-h-dvh lg:h-dvh w-full bg-black text-zinc-50 flex flex-col lg:flex-row overflow-hidden font-sans antialiased selection:bg-zinc-50 selection:text-black">
        {/* ─── PALCO: canhão de luz sobre os verbos das quatro escolas ─── */}
        <section
          aria-label="Escolas Livres de Santo André"
          className={`relative shrink-0 lg:shrink lg:flex-1 transition-[height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] lg:h-auto ${
            abrindoCortina ? 'h-dvh' : 'h-[38dvh] sm:h-[44dvh]'
          }`}
        >
          <PalcoRefletor acesas={abrindoCortina} className="absolute inset-0" />
        </section>

        {/* ─── COXIA: formulário de acesso ─── */}
        <section
          aria-hidden={abrindoCortina}
          className={`bg-[#09090b] border-[#27272a] lg:border-l flex flex-col overflow-y-auto transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            abrindoCortina
              ? 'opacity-0 pointer-events-none h-0 lg:h-auto lg:basis-0 lg:w-0 overflow-hidden'
              : 'flex-1 lg:flex-none lg:basis-[30rem] xl:basis-[32rem] animate-curtain'
          }`}
        >
          <div className="flex flex-col min-h-full px-6 sm:px-10 xl:px-14 py-6 sm:py-8">
            <header className="flex items-center gap-3">
              <Image
                src="/logo_santo_andre.png"
                alt="Brasão de Santo André"
                width={28}
                height={44}
                className="h-9 w-auto object-contain"
                priority
              />
              <div className="leading-tight">
                <p className="font-display text-xl font-bold tracking-tight">A Casa</p>
                <p className="text-[13px] text-zinc-400">Centro Artístico de Santo André</p>
              </div>
            </header>

            <div className="flex-1 flex flex-col justify-center py-10 lg:py-8">
              <div className="w-full max-w-sm mx-auto lg:mx-0">
                {modo === 'login' && (
                  <>
                    <h1 className="font-display text-[2rem] xl:text-[2.5rem] font-bold tracking-tight leading-[1.05]">
                      Entrar na Casa
                    </h1>
                    <p className="mt-3 mb-8 text-[15px] leading-relaxed text-zinc-400">
                      Acesso das equipes da Secretaria de Cultura às Escolas Livres.
                    </p>

                    <Erro mensagem={erro} />

                    <form onSubmit={handleLoginSubmit} className="space-y-5" noValidate>
                      <Campo id="emailInput" rotulo="E-mail">
                        <input
                          id="emailInput"
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          spellCheck={false}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu@email.com"
                          className={classeInput}
                        />
                      </Campo>

                      <Campo
                        id="senhaInput"
                        rotulo="Senha"
                        acao={
                          <button type="button" onClick={handleIniciarRecuperacao} className={classeLink}>
                            Esqueci minha senha
                          </button>
                        }
                      >
                        <CampoSenha
                          id="senhaInput"
                          name="password"
                          value={senha}
                          onChange={setSenha}
                          autoComplete="current-password"
                        />
                      </Campo>

                      <button type="submit" disabled={loading} className={`${classeBotaoPrimario} mt-2`}>
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Entrando…</span>
                          </>
                        ) : (
                          'Entrar'
                        )}
                      </button>
                    </form>
                  </>
                )}

                {modo === 'recuperacao' && (
                  <div className="animate-curtain">
                    {etapaRecuperacao !== 'sucesso' && (
                      <p className="mb-3 text-sm text-zinc-500">Etapa {NUMERO_ETAPA[etapaRecuperacao]} de 3</p>
                    )}

                    {etapaRecuperacao === 'email' && (
                      <>
                        <h1 className="font-display text-[1.75rem] xl:text-[2rem] font-bold tracking-tight leading-tight">
                          Recuperar acesso
                        </h1>
                        <p className="mt-3 mb-8 text-[15px] leading-relaxed text-zinc-400">
                          Vamos enviar um código de 7 números para o seu e-mail cadastrado.
                        </p>
                        <Erro mensagem={recuperacaoErro} />
                        <form onSubmit={handleSolicitarCodigo} className="space-y-5" noValidate>
                          <Campo id="emailRecuperacaoInput" rotulo="E-mail cadastrado">
                            <input
                              id="emailRecuperacaoInput"
                              name="email"
                              type="email"
                              required
                              autoFocus
                              autoComplete="email"
                              spellCheck={false}
                              value={emailRecuperacao}
                              onChange={(e) => setEmailRecuperacao(e.target.value)}
                              placeholder="seu@email.com"
                              className={classeInput}
                            />
                          </Campo>
                          <button type="submit" disabled={recuperacaoLoading} className={classeBotaoPrimario}>
                            {recuperacaoLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Enviando código…</span>
                              </>
                            ) : (
                              'Enviar código'
                            )}
                          </button>
                        </form>
                      </>
                    )}

                    {etapaRecuperacao === 'codigo' && (
                      <>
                        <h1 className="font-display text-[1.75rem] xl:text-[2rem] font-bold tracking-tight leading-tight">
                          Digite o código
                        </h1>
                        <p className="mt-3 mb-8 text-[15px] leading-relaxed text-zinc-400">
                          Enviamos para <span className="text-zinc-100 break-all">{emailMascarado || emailRecuperacao}</span>. Ele vale por 10 minutos.
                        </p>
                        <Erro mensagem={recuperacaoErro} />
                        <form onSubmit={handleValidarCodigo} className="space-y-5" noValidate>
                          <Campo
                            id="codigoInput"
                            rotulo="Código de 7 números"
                            acao={
                              <button
                                type="button"
                                onClick={() => handleSolicitarCodigo()}
                                disabled={recuperacaoLoading}
                                className={classeLink}
                              >
                                Enviar de novo
                              </button>
                            }
                          >
                            <input
                              id="codigoInput"
                              name="code"
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="one-time-code"
                              maxLength={7}
                              autoFocus
                              required
                              value={codigoRecuperacao}
                              onChange={(e) => {
                                setCodigoRecuperacao(e.target.value.replace(/\D/g, '').slice(0, 7));
                                setRecuperacaoErro(null);
                              }}
                              placeholder="0000000"
                              className={`${classeInput} text-center font-display text-2xl font-bold tracking-[0.4em] placeholder:text-zinc-700`}
                            />
                          </Campo>
                          <button
                            type="submit"
                            disabled={recuperacaoLoading || codigoRecuperacao.trim().length !== 7}
                            className={classeBotaoPrimario}
                          >
                            {recuperacaoLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Conferindo…</span>
                              </>
                            ) : (
                              'Confirmar código'
                            )}
                          </button>
                        </form>
                      </>
                    )}

                    {etapaRecuperacao === 'senha' && (
                      <>
                        <h1 className="font-display text-[1.75rem] xl:text-[2rem] font-bold tracking-tight leading-tight">
                          Crie uma nova senha
                        </h1>
                        <p className="mt-3 mb-8 text-[15px] leading-relaxed text-zinc-400">
                          Use pelo menos 6 caracteres.
                        </p>
                        <Erro mensagem={recuperacaoErro} />
                        <form onSubmit={handleRedefinirSenha} className="space-y-5" noValidate>
                          <Campo id="novaSenhaInput" rotulo="Nova senha">
                            <CampoSenha
                              id="novaSenhaInput"
                              name="new-password"
                              value={novaSenha}
                              onChange={(v) => {
                                setNovaSenha(v);
                                setRecuperacaoErro(null);
                              }}
                              autoComplete="new-password"
                              autoFocus
                            />
                          </Campo>
                          <Campo id="confirmarSenhaInput" rotulo="Repita a nova senha">
                            <CampoSenha
                              id="confirmarSenhaInput"
                              name="confirm-password"
                              value={confirmarSenha}
                              onChange={(v) => {
                                setConfirmarSenha(v);
                                setRecuperacaoErro(null);
                              }}
                              autoComplete="new-password"
                            />
                          </Campo>
                          <button type="submit" disabled={recuperacaoLoading} className={classeBotaoPrimario}>
                            {recuperacaoLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Salvando…</span>
                              </>
                            ) : (
                              'Salvar nova senha'
                            )}
                          </button>
                        </form>
                      </>
                    )}

                    {etapaRecuperacao === 'sucesso' && (
                      <>
                        <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-5" aria-hidden="true" />
                        <h1 className="font-display text-[1.75rem] xl:text-[2rem] font-bold tracking-tight leading-tight">
                          Senha alterada
                        </h1>
                        <p className="mt-3 mb-8 text-[15px] leading-relaxed text-zinc-400">
                          Sua nova senha já vale. Entre com ela para continuar.
                        </p>
                        <button type="button" onClick={handleConcluirSucesso} className={classeBotaoPrimario}>
                          Voltar para entrar
                        </button>
                      </>
                    )}

                    {etapaRecuperacao !== 'sucesso' && (
                      <button
                        type="button"
                        onClick={handleVoltarLogin}
                        className={`${classeLink} mt-6 inline-flex items-center gap-1.5`}
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        Voltar para entrar
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <footer className="pt-5 border-t border-[#27272a] text-[13px] text-zinc-500">
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                <button type="button" onClick={() => setAvisoModal('suporte')} className={classeLink}>
                  Ajuda e suporte
                </button>
                <button type="button" onClick={() => setAvisoModal('lgpd')} className={classeLink}>
                  Privacidade e LGPD
                </button>
              </div>
              <p className="mt-2">Prefeitura de Santo André, Secretaria de Cultura</p>
            </footer>
          </div>
        </section>
      </main>

      {avisoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avisoTitulo"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setAvisoModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#27272a] bg-[#09090b] p-6 text-zinc-50 shadow-2xl animate-curtain"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="avisoTitulo" className="font-display text-xl font-bold tracking-tight">
              {avisoModal === 'suporte' ? 'Ajuda e suporte' : 'Privacidade e LGPD'}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-zinc-400">
              {avisoModal === 'suporte'
                ? 'Para problemas de acesso ou dúvidas sobre o sistema, fale com a equipe gestora da Secretaria de Cultura pelo ramal interno ou pelo e-mail de suporte institucional.'
                : 'Os dados pessoais deste sistema são usados apenas para gerir matrículas, turmas e frequência nas Escolas Livres da Secretaria de Cultura de Santo André, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                autoFocus
                onClick={() => setAvisoModal(null)}
                className="h-10 px-5 rounded-xl bg-zinc-50 text-black text-sm font-semibold hover:bg-white cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
