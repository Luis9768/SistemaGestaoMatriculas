'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  Clock,
  RotateCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { api, LoginResponse } from '@/lib/api';
import { HeroCarousel } from './login/HeroCarousel';

interface LoginCulturalViewProps {
  onLoginSucesso: (user: LoginResponse) => void | Promise<void>;
  onAcessarInscricaoPublica?: () => void;
}

export function LoginCulturalView({ onLoginSucesso }: LoginCulturalViewProps) {
  // Estado de autenticação principal
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [isSuccessDoorOpening, setIsSuccessDoorOpening] = useState(false);

  // Estados do Fluxo de Redefinição de Senha
  const [modo, setModo] = useState<'login' | 'recuperacao'>('login');
  const [etapaRecuperacao, setEtapaRecuperacao] = useState<'email' | 'codigo' | 'senha' | 'sucesso'>('email');
  const [emailRecuperacao, setEmailRecuperacao] = useState('');
  const [emailMascarado, setEmailMascarado] = useState('');
  const [codigoRecuperacao, setCodigoRecuperacao] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [recuperacaoLoading, setRecuperacaoLoading] = useState(false);
  const [recuperacaoErro, setRecuperacaoErro] = useState<string | null>(null);

  // Modal de Apoio Institucional (Suporte ou LGPD)
  const [avisoModal, setAvisoModal] = useState<'suporte' | 'lgpd' | null>(null);

  // Peça 5: "Abrir a porta" no login com sucesso
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !senha.trim()) {
      setErro('Informe seu e-mail e sua senha de acesso.');
      return;
    }

    try {
      setLoading(true);
      setErro(null);
      const user = await api.login(email.trim(), senha);
      
      // Animação cinemática "Abrir a porta" com View Transitions API
      setIsSuccessDoorOpening(true);

      if (typeof document !== 'undefined' && 'startViewTransition' in document && typeof document.startViewTransition === 'function') {
        document.startViewTransition(async () => {
          await onLoginSucesso(user);
        });
      } else {
        await onLoginSucesso(user);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Credenciais inválidas. Verifique seus dados e tente novamente.';
      setErro(msg);
      setLoading(false);
      setIsSuccessDoorOpening(false);
    }
  };

  // Iniciar fluxo de recuperação de senha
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

  // Voltar para a tela de login
  const handleVoltarLogin = () => {
    setModo('login');
    setEtapaRecuperacao('email');
    setRecuperacaoErro(null);
    setErro(null);
  };

  // Etapa 1: Solicitar código de verificação
  const handleSolicitarCodigo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!emailRecuperacao.trim()) {
      setRecuperacaoErro('Informe seu e-mail cadastrado no sistema.');
      return;
    }

    try {
      setRecuperacaoLoading(true);
      setRecuperacaoErro(null);
      const resp = await api.solicitarRecuperacaoSenha(emailRecuperacao.trim());
      setEmailMascarado(resp.emailMascarado || resp.email);
      setEtapaRecuperacao('codigo');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível solicitar a recuperação. Verifique o e-mail informado.';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  // Etapa 2: Validar o código de 7 dígitos
  const handleValidarCodigo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codigoRecuperacao.trim();
    if (cleanCode.length !== 7) {
      setRecuperacaoErro('O código deve conter exatamente 7 dígitos numéricos.');
      return;
    }

    try {
      setRecuperacaoLoading(true);
      setRecuperacaoErro(null);
      await api.validarCodigoRecuperacao(emailRecuperacao.trim(), cleanCode);
      setEtapaRecuperacao('senha');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Código de verificação incorreto ou expirado (limite de 10 minutos).';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  // Etapa 3: Redefinir a senha
  const handleRedefinirSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha.trim().length < 6) {
      setRecuperacaoErro('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setRecuperacaoErro('As senhas não coincidem. Digite a mesma senha em ambos os campos.');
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
      const msg = err instanceof Error ? err.message : 'Erro ao redefinir a senha. Tente novamente.';
      setRecuperacaoErro(msg);
    } finally {
      setRecuperacaoLoading(false);
    }
  };

  // Finalizar sucesso e retornar ao login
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
      <main
        className={`min-h-screen lg:h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-12 lg:overflow-hidden font-sans antialiased selection:bg-[#14110F] selection:text-white transition-all duration-700 ease-in-out ${
          isSuccessDoorOpening ? 'opacity-95 scale-[1.005]' : ''
        }`}
      >
      {/* =========================================================================
          PAINEL ESQUERDO: HERO CULTURAL (lg:col-span-7)
          ========================================================================= */}
      <div
        className={`h-72 sm:h-96 lg:h-full relative overflow-hidden transition-all duration-700 ease-in-out ${
          isSuccessDoorOpening ? 'lg:col-span-12' : 'lg:col-span-7'
        }`}
      >
        <HeroCarousel />
      </div>

      {/* =========================================================================
          PAINEL DIREITO: SUPERFÍCIE DE AUTENTICAÇÃO (lg:col-span-5)
          ========================================================================= */}
      <div
        id="loginFormPanel"
        className={`flex flex-col justify-between px-6 sm:px-8 lg:px-10 xl:px-14 py-4 sm:py-5 lg:py-6 xl:py-8 bg-white h-full lg:overflow-hidden transition-all duration-500 ${
          isSuccessDoorOpening
            ? 'hidden opacity-0 pointer-events-none'
            : 'lg:col-span-5 opacity-100'
        }`}
      >
        {/* Peça 4: Wordmark "A Casa" com Microinteração no Hover */}
        <header className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#D9D5CE]/60 animate-curtain shrink-0">
          <div className="flex flex-col group cursor-default">
            <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14110F] transition-all duration-300 group-hover:tracking-wider">
              A Casa
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium text-[#5C554E] tracking-wider uppercase transition-colors duration-200 group-hover:text-[#0F5C3A]">
              Centro Artístico
            </span>
          </div>

          {/* Selo Institucional com Brasão de Santo André */}
          <div className="flex items-center gap-2.5 pl-3 border-l border-[#D9D5CE]/80">
            <Image
              src="/logo_santo_andre.png"
              alt="Brasão Oficial de Santo André"
              width={28}
              height={44}
              className="h-7 sm:h-8 w-auto object-contain"
              priority
            />
            <div className="flex flex-col text-left">
              <span className="text-[10px] font-bold tracking-wide uppercase text-[#14110F]">
                Santo André
              </span>
              <span className="text-[9px] text-[#5C554E]">
                Secretaria de Cultura
              </span>
            </div>
          </div>
        </header>

        {/* Área Central do Formulário */}
        <div className="my-auto py-2 sm:py-3 flex-1 flex flex-col justify-center">

            {/* MODO 1: LOGIN PRINCIPAL */}
            {modo === 'login' && (
              <div>
                {/* Peça 3: Entrada Cortina do Título e Subtexto */}
                <div className="mb-3 sm:mb-4 text-left animate-curtain" style={{ animationDelay: '100ms' }}>
                  <h1 className="text-xl sm:text-2xl lg:text-[28px] lg:leading-[32px] font-semibold text-[#14110F] tracking-tight">
                    Bem-vindo à Casa
                  </h1>
                  <p className="mt-1 text-xs sm:text-[13px] text-[#5C554E] leading-relaxed">
                    Entre com suas credenciais para acessar o portal de A Casa.
                  </p>
                </div>

                {/* Peça 6: Erro Inline com Animação Shake e aria-live */}
                {erro && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium leading-relaxed flex items-start gap-2 animate-shake"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                    <span>{erro}</span>
                  </div>
                )}

                <form
                  onSubmit={handleLoginSubmit}
                  className="space-y-3 sm:space-y-3.5 animate-curtain"
                  style={{ animationDelay: '200ms' }}
                >
                  {/* Campo E-mail */}
                  <div>
                    <label
                      htmlFor="emailInput"
                      className="block text-xs sm:text-sm font-medium text-[#14110F] mb-1 cursor-pointer text-left"
                    >
                      E-mail
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5C554E]">
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      </div>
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
                        className="w-full pl-10 pr-3.5 h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-sm sm:text-[15px] text-[#14110F] placeholder-[#5C554E]/60 focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                      />
                    </div>
                  </div>

                  {/* Campo Senha */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="senhaInput"
                        className="block text-xs sm:text-sm font-medium text-[#14110F] cursor-pointer"
                      >
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={handleIniciarRecuperacao}
                        className="text-xs font-medium text-[#5C554E] hover:text-[#14110F] hover:underline cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C3A] rounded-xs"
                      >
                        Esqueceu a senha?
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5C554E]">
                        <Lock className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="senhaInput"
                        name="password"
                        type={mostrarSenha ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        spellCheck={false}
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        placeholder="Sua senha"
                        className="w-full pl-10 pr-12 h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-sm sm:text-[15px] text-[#14110F] placeholder-[#5C554E]/60 focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarSenha(!mostrarSenha)}
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Ver senha'}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center justify-center text-[#5C554E] hover:text-[#14110F] cursor-pointer min-w-[44px] h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C3A] rounded-r-xl transition-colors touch-manipulation"
                      >
                        {mostrarSenha ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Peça 6: Botão Primário "Entrar" com Microinteração na Seta */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="group w-full h-[46px] sm:h-[48px] bg-[#14110F] hover:bg-[#1E293B] text-white font-medium text-sm rounded-xl shadow-xs transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C3A] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] touch-manipulation mt-1.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
                        <span>Entrando…</span>
                      </>
                    ) : (
                      <>
                        <span>Entrar</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* MODO 2: REDEFINIÇÃO DE SENHA */}
            {modo === 'recuperacao' && (
              <div className="text-left animate-curtain">
                {/* ETAPA 1: SOLICITAR CÓDIGO */}
                {etapaRecuperacao === 'email' && (
                  <div className="flex flex-col">
                    <div className="w-8 h-8 rounded-full bg-[#FAF8F4] border border-[#D9D5CE] text-[#14110F] flex items-center justify-center mb-2">
                      <KeyRound className="w-4 h-4 text-[#14110F]" aria-hidden="true" />
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-[#14110F] tracking-tight">
                      Redefinir senha
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#5C554E] leading-relaxed mb-3">
                      Informe seu e-mail cadastrado para receber o código de 7 dígitos.
                    </p>

                    {recuperacaoErro && (
                      <div
                        role="alert"
                        aria-live="polite"
                        className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium leading-relaxed flex items-start gap-2 animate-shake"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                        <span>{recuperacaoErro}</span>
                      </div>
                    )}

                    <form onSubmit={handleSolicitarCodigo} className="space-y-3 sm:space-y-3.5">
                      <div>
                        <label
                          htmlFor="emailRecuperacaoInput"
                          className="block text-xs sm:text-sm font-medium text-[#14110F] mb-1 cursor-pointer"
                        >
                          E-mail cadastrado
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5C554E]">
                            <Mail className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <input
                            id="emailRecuperacaoInput"
                            name="email"
                            type="email"
                            required
                            autoFocus
                            spellCheck={false}
                            value={emailRecuperacao}
                            onChange={(e) => setEmailRecuperacao(e.target.value)}
                            placeholder="seu@email.com"
                            className="w-full pl-10 pr-3.5 h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-sm sm:text-[15px] text-[#14110F] placeholder-[#5C554E]/60 focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={recuperacaoLoading}
                        className="group w-full h-[46px] sm:h-[48px] bg-[#14110F] hover:bg-[#1E293B] text-white font-medium text-sm rounded-xl shadow-xs transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C3A] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] touch-manipulation"
                      >
                        {recuperacaoLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
                            <span>Enviando código…</span>
                          </>
                        ) : (
                          <>
                            <span>Enviar Código</span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={handleVoltarLogin}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C554E] hover:text-[#14110F] hover:underline cursor-pointer py-1 touch-manipulation"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Voltar ao login</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 2: VALIDAR CÓDIGO */}
                {etapaRecuperacao === 'codigo' && (
                  <div className="flex flex-col">
                    <div className="w-8 h-8 rounded-full bg-[#FAF8F4] border border-[#D9D5CE] text-[#14110F] flex items-center justify-center mb-2">
                      <KeyRound className="w-4 h-4 text-[#14110F]" aria-hidden="true" />
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-[#14110F] tracking-tight">
                      Código de verificação
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#5C554E] leading-relaxed truncate" title={emailMascarado || emailRecuperacao}>
                      Enviado para <strong className="text-[#14110F]">{emailMascarado || emailRecuperacao}</strong>
                    </p>

                    <div className="my-2.5 py-1.5 px-3 rounded-lg bg-[#FAF8F4] border border-[#D9D5CE] text-[#5C554E] text-xs font-medium flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 shrink-0 text-[#14110F]" aria-hidden="true" />
                      <span>O código expira em 10 minutos.</span>
                    </div>

                    {recuperacaoErro && (
                      <div
                        role="alert"
                        aria-live="polite"
                        className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium leading-relaxed flex items-start gap-2 animate-shake"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                        <span>{recuperacaoErro}</span>
                      </div>
                    )}

                    <form onSubmit={handleValidarCodigo} className="space-y-3 sm:space-y-3.5">
                      <div>
                        <label
                          htmlFor="codigoInput"
                          className="block text-xs font-semibold text-[#14110F] mb-1 cursor-pointer text-center"
                        >
                          Digite o código de 7 dígitos
                        </label>
                        <input
                          id="codigoInput"
                          name="code"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="one-time-code"
                          maxLength={7}
                          autoFocus
                          value={codigoRecuperacao}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 7);
                            setCodigoRecuperacao(val);
                            setRecuperacaoErro(null);
                          }}
                          placeholder="0000000"
                          className="w-full text-center text-xl sm:text-2xl font-mono font-bold tracking-[0.25em] h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-[#14110F] placeholder-[#D9D5CE] focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={recuperacaoLoading || codigoRecuperacao.trim().length !== 7}
                        className="group w-full h-[46px] sm:h-[48px] bg-[#14110F] hover:bg-[#1E293B] text-white font-medium text-sm rounded-xl shadow-xs transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C3A] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] touch-manipulation"
                      >
                        {recuperacaoLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
                            <span>Validando…</span>
                          </>
                        ) : (
                          <>
                            <span>Verificar Código</span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-3 flex items-center justify-between text-xs px-0.5">
                      <button
                        type="button"
                        onClick={() => handleSolicitarCodigo()}
                        disabled={recuperacaoLoading}
                        className="inline-flex items-center gap-1.5 font-medium text-[#14110F] hover:underline cursor-pointer py-1 touch-manipulation"
                      >
                        <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reenviar código</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleVoltarLogin}
                        className="font-medium text-[#5C554E] hover:text-[#14110F] hover:underline cursor-pointer py-1 touch-manipulation"
                      >
                        Voltar ao login
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 3: NOVA SENHA */}
                {etapaRecuperacao === 'senha' && (
                  <div className="flex flex-col">
                    <div className="w-8 h-8 rounded-full bg-[#FAF8F4] border border-[#D9D5CE] text-[#14110F] flex items-center justify-center mb-2">
                      <Lock className="w-4 h-4 text-[#14110F]" aria-hidden="true" />
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-[#14110F] tracking-tight">
                      Criar nova senha
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-[13px] text-[#5C554E] leading-relaxed mb-3">
                      Defina sua nova credencial de acesso com no mínimo 6 dígitos.
                    </p>

                    {recuperacaoErro && (
                      <div
                        role="alert"
                        aria-live="polite"
                        className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium leading-relaxed flex items-start gap-2 animate-shake"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                        <span>{recuperacaoErro}</span>
                      </div>
                    )}

                    <form onSubmit={handleRedefinirSenha} className="space-y-3 sm:space-y-3.5">
                      <div>
                        <label
                          htmlFor="novaSenhaInput"
                          className="block text-xs sm:text-sm font-medium text-[#14110F] mb-1 cursor-pointer"
                        >
                          Nova Senha
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5C554E]">
                            <Lock className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <input
                            id="novaSenhaInput"
                            name="new-password"
                            type={mostrarNovaSenha ? 'text' : 'password'}
                            required
                            autoFocus
                            autoComplete="new-password"
                            spellCheck={false}
                            value={novaSenha}
                            onChange={(e) => {
                              setNovaSenha(e.target.value);
                              setRecuperacaoErro(null);
                            }}
                            placeholder="Mínimo 6 caracteres"
                            className="w-full pl-10 pr-12 h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-sm sm:text-[15px] text-[#14110F] placeholder-[#5C554E]/60 focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                          />
                          <button
                            type="button"
                            onClick={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                            aria-label={mostrarNovaSenha ? 'Ocultar senha' : 'Ver senha'}
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center justify-center text-[#5C554E] hover:text-[#14110F] cursor-pointer min-w-[44px] h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C3A] rounded-r-xl transition-colors touch-manipulation"
                          >
                            {mostrarNovaSenha ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="confirmarSenhaInput"
                          className="block text-xs sm:text-sm font-medium text-[#14110F] mb-1 cursor-pointer"
                        >
                          Confirmar Nova Senha
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5C554E]">
                            <Lock className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <input
                            id="confirmarSenhaInput"
                            name="confirm-password"
                            type={mostrarConfirmarSenha ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            spellCheck={false}
                            value={confirmarSenha}
                            onChange={(e) => {
                              setConfirmarSenha(e.target.value);
                              setRecuperacaoErro(null);
                            }}
                            placeholder="Repita a nova senha"
                            className="w-full pl-10 pr-12 h-[46px] sm:h-[48px] bg-white border border-[#D9D5CE] rounded-xl text-sm sm:text-[15px] text-[#14110F] placeholder-[#5C554E]/60 focus:outline-none focus:border-[#0F5C3A] focus:ring-2 focus:ring-[#0F5C3A]/20 transition-all touch-manipulation"
                          />
                          <button
                            type="button"
                            onClick={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
                            aria-label={mostrarConfirmarSenha ? 'Ocultar senha' : 'Ver senha'}
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center justify-center text-[#5C554E] hover:text-[#14110F] cursor-pointer min-w-[44px] h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C3A] rounded-r-xl transition-colors touch-manipulation"
                          >
                            {mostrarConfirmarSenha ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={recuperacaoLoading}
                        className="group w-full h-[46px] sm:h-[48px] bg-[#14110F] hover:bg-[#1E293B] text-white font-medium text-sm rounded-xl shadow-xs transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C3A] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] touch-manipulation"
                      >
                        {recuperacaoLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
                            <span>Salvando senha…</span>
                          </>
                        ) : (
                          <>
                            <span>Salvar Nova Senha</span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={handleVoltarLogin}
                        className="text-xs font-medium text-[#5C554E] hover:text-[#14110F] hover:underline cursor-pointer py-1 touch-manipulation"
                      >
                        Cancelar e voltar ao login
                      </button>
                    </div>
                  </div>
                )}

                {/* ETAPA 4: SUCESSO COMPLETO */}
                {etapaRecuperacao === 'sucesso' && (
                  <div className="flex flex-col items-center text-center py-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-[#14110F] tracking-tight">
                      Senha redefinida com sucesso
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[#5C554E] mt-1 mb-5 max-w-[280px] leading-relaxed">
                      Sua nova credencial já está ativa. Você pode entrar agora mesmo.
                    </p>

                    <button
                      type="button"
                      onClick={handleConcluirSucesso}
                      className="group w-full h-[46px] sm:h-[48px] bg-[#14110F] hover:bg-[#1E293B] text-white font-medium text-sm rounded-xl shadow-xs transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C3A] cursor-pointer active:scale-[0.99] touch-manipulation"
                    >
                      <span>Ir para o Login</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Rodapé: 2 linhas, sem mono, sem ícones, alinhado à esquerda */}
          <footer
            className="border-t border-[#D9D5CE]/60 flex flex-col gap-1 text-left shrink-0"
            style={{ paddingTop: 'clamp(16px, 3dvh, 32px)' }}
          >
            <div className="text-[13px] text-[#5F5A53] font-sans flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setAvisoModal('suporte')}
                className="hover:text-[#14110F] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0F5C3A] rounded-xs"
              >
                Ajuda e suporte
              </button>
              <span aria-hidden="true" className="text-[#5F5A53]/50">·</span>
              <button
                type="button"
                onClick={() => setAvisoModal('lgpd')}
                className="hover:text-[#14110F] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0F5C3A] rounded-xs"
              >
                Privacidade e LGPD
              </button>
            </div>

            <div className="text-[12px] text-[#6B665F] font-sans">
              SIGMA · Gestão de Matrículas
            </div>
          </footer>

        </div>
      </main>

      {/* Modal Acessível de Apoio (Suporte ou LGPD) */}
      {avisoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14110F]/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#D9D5CE] p-6 shadow-xl text-left animate-curtain">
            <h3 className="text-lg font-semibold text-[#14110F]">
              {avisoModal === 'suporte'
                ? 'Ajuda e Suporte Técnico'
                : 'Privacidade e Proteção de Dados (LGPD)'}
            </h3>
            <p className="mt-2 text-xs text-[#5C554E] leading-relaxed">
              {avisoModal === 'suporte'
                ? 'Para suporte técnico, dúvidas de acesso ou relatos de incidentes, entre em contato com a equipe gestora da Secretaria de Cultura pelo ramal interno ou e-mail de suporte institucional.'
                : 'Este sistema trata dados pessoais estritamente para a finalidade pública de gestão de matrículas, turmas e frequência nas Escolas Livres da Secretaria de Cultura de Santo André, em estrita conformidade com a Lei Geral de Proteção de Dados (Lei Federal nº 13.709/2018).'}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setAvisoModal(null)}
                className="px-4 py-2 bg-[#14110F] hover:bg-[#1E293B] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
