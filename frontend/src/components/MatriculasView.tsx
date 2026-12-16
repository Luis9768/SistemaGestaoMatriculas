'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  X,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Download,
  Globe,
  MapPin,
  Ticket,
  ClipboardList,
  Ban,
  type LucideIcon,
} from 'lucide-react';
import {
  DistribuicaoStatus,
  ORDEM_STATUS,
  StatusPill,
  infoStatus,
  statusEncerrado,
} from './matriculas/statusMatricula';
import { Matricula, Escola } from '@/lib/api';
import { getSchoolThemeColors } from '@/lib/escolaUtils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function mascararCpf(cpf?: string): string {
  if (!cpf) return '—';
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return cpf;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.***-${digits.slice(9, 11)}`;
}

function formatarCpfCompleto(cpf?: string): string {
  if (!cpf) return '—';
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return cpf;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

const getDotColorPorEscola = (sigla?: string, codigoTurma?: string) => {
  const chave = (sigla || (codigoTurma ? codigoTurma.split('-')[0] : '')).toUpperCase();
  switch (chave) {
    case 'ELT':
      return 'bg-violet-500';
    case 'ELD':
      return 'bg-pink-500';
    case 'ELCV':
      return 'bg-sky-500';
    case 'ELIA':
    case 'EMIA':
      return 'bg-amber-500';
    default:
      return 'bg-zinc-400';
  }
};

const CANAIS: Record<string, { rotulo: string; icone: LucideIcon }> = {
  CULTURA_AZ: { rotulo: 'Cultura AZ', icone: Ticket },
  SITE: { rotulo: 'Portal Web', icone: Globe },
  FORMS: { rotulo: 'Formulário', icone: ClipboardList },
  PLANILHA: { rotulo: 'Planilha', icone: FileSpreadsheet },
  PRESENCIAL: { rotulo: 'Presencial', icone: MapPin },
};

function CanalOrigem({ canal }: { canal?: string }) {
  if (!canal) return null;
  const info = CANAIS[canal] ?? CANAIS.PRESENCIAL;
  const Icone = info.icone;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-zinc-500"
      title={`Matrícula recebida por: ${info.rotulo}`}
    >
      <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {info.rotulo}
    </span>
  );
}

interface MatriculasViewProps {
  matriculas: Matricula[];
  escolaSelecionada: number | null;
  escolaAtual?: Escola | null;
  onNovaMatricula: () => void;
  onCancelarMatricula: (matriculaId: number) => Promise<void>;
  onOpenPerfilAluno: (alunoId: number) => void;
}

export function MatriculasView({
  matriculas,
  escolaSelecionada,
  escolaAtual,
  onNovaMatricula,
  onCancelarMatricula,
  onOpenPerfilAluno,
}: MatriculasViewProps) {
  const [busca, setBusca] = useState('');
  const [filtroCanal, setFiltroCanal] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroEscolaSigla, setFiltroEscolaSigla] = useState('');
  const [cpfsRevelados, setCpfsRevelados] = useState<Record<number, boolean>>({});
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(25);

  const schoolTheme = getSchoolThemeColors(escolaAtual?.sigla || filtroEscolaSigla);

  // Lista de siglas de escolas disponíveis para filtro por núcleo
  const escolasDisponiveis = useMemo(() => {
    const set = new Set<string>();
    matriculas.forEach((m) => {
      if (m.escolaSigla) set.add(m.escolaSigla);
    });
    return Array.from(set).sort();
  }, [matriculas]);

  // Filtros de busca, canal e núcleo (sem a situação): base da faixa de distribuição
  const matriculasSemFiltroStatus = useMemo(() => {
    return matriculas.filter((m) => {
      if (busca.trim()) {
        const q = busca.toLowerCase();
        const matchNome = m.alunoNome?.toLowerCase().includes(q);
        const matchCpf =
          m.alunoCpf?.replace(/\D/g, '').includes(q.replace(/\D/g, '')) ||
          m.alunoCpf?.toLowerCase().includes(q);
        const matchEmail = m.alunoEmail?.toLowerCase().includes(q);
        const matchTurma = m.turmaCodigo?.toLowerCase().includes(q);
        const matchCurso = m.cursoNome?.toLowerCase().includes(q);
        if (!matchNome && !matchCpf && !matchEmail && !matchTurma && !matchCurso) return false;
      }
      if (filtroCanal && m.canalOrigem !== filtroCanal) return false;
      if (filtroEscolaSigla && m.escolaSigla !== filtroEscolaSigla) return false;
      return true;
    });
  }, [matriculas, busca, filtroCanal, filtroEscolaSigla]);

  const contagemPorStatus = useMemo(() => {
    const c: Record<string, number> = {};
    matriculasSemFiltroStatus.forEach((m) => {
      c[m.status] = (c[m.status] ?? 0) + 1;
    });
    return c;
  }, [matriculasSemFiltroStatus]);

  const statusPresentes = useMemo(() => {
    const todos = Object.keys(contagemPorStatus);
    return ORDEM_STATUS.filter((st) => todos.includes(st)).concat(
      todos.filter((st) => !ORDEM_STATUS.includes(st))
    );
  }, [contagemPorStatus]);

  const matriculasFiltradas = useMemo(
    () =>
      filtroStatus
        ? matriculasSemFiltroStatus.filter((m) => m.status === filtroStatus)
        : matriculasSemFiltroStatus,
    [matriculasSemFiltroStatus, filtroStatus]
  );

  // Resetar página quando qualquer filtro for alterado
  useEffect(() => {
    setPaginaAtual(1);
  }, [busca, filtroCanal, filtroStatus, filtroEscolaSigla, itensPorPagina]);

  // Paginação
  const totalPaginas = Math.ceil(matriculasFiltradas.length / itensPorPagina) || 1;
  const matriculasPaginadas = useMemo(() => {
    const inicio = (paginaAtual - 1) * itensPorPagina;
    return matriculasFiltradas.slice(inicio, inicio + itensPorPagina);
  }, [matriculasFiltradas, paginaAtual, itensPorPagina]);

  const indiceInicio =
    matriculasFiltradas.length === 0 ? 0 : (paginaAtual - 1) * itensPorPagina + 1;
  const indiceFim = Math.min(paginaAtual * itensPorPagina, matriculasFiltradas.length);

  const toggleRevelarCpf = (id: number) => {
    setCpfsRevelados((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const temFiltroAtivo = Boolean(busca || filtroCanal || filtroStatus || filtroEscolaSigla);

  const limparFiltros = () => {
    setBusca('');
    setFiltroCanal('');
    setFiltroStatus('');
    setFiltroEscolaSigla('');
  };

  const handleExportarExcel = (apenasAtivos = true) => {
    const baseLista = apenasAtivos
      ? matriculasFiltradas.filter((m) => m.status === 'CONFIRMADA')
      : matriculasFiltradas;

    const headers = [
      'Codigo de Matricula',
      'Nome do Aluno',
      'Curso Matriculado',
      'Codigo da Turma',
      'Escola Sigla',
      'Escola Nome',
      'CPF',
      'E-mail',
      'Telefone',
      'Data da Matricula',
      'Origem da Matricula',
      'Situacao / Status',
    ];

    const rows = baseLista.map((m) => {
      const codMatricula = `MAT-${String(m.id).padStart(5, '0')}`;
      const situacao = infoStatus(m.status).descricao;

      return [
        `"${codMatricula}"`,
        `"${m.alunoNome || ''}"`,
        `"${m.cursoNome || ''}"`,
        `"${m.turmaCodigo || ''}"`,
        `"${m.escolaSigla || ''}"`,
        `"${m.escolaNome || ''}"`,
        `"${m.alunoCpf ? formatarCpfCompleto(m.alunoCpf) : ''}"`,
        `"${m.alunoEmail || ''}"`,
        `"${m.alunoTelefone || ''}"`,
        `"${m.dataMatricula ? new Date(m.dataMatricula).toLocaleDateString('pt-BR') : ''}"`,
        `"${m.canalOrigem || 'PRESENCIAL'}"`,
        `"${situacao}"`,
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sufixo = apenasAtivos ? 'matriculados-ativos' : 'matriculas-com-evasoes';
    a.download = `relatorio-${sufixo}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Secretaria de Matrículas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportarExcel(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
            title="Exportar alunos com matrícula confirmada ativa em formato Excel/CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar Excel (Ativos)</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportarExcel(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-[#1f1f23] dark:hover:bg-[#27272a] text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-semibold transition-all cursor-pointer"
            title="Exportar todas as matrículas incluindo evasões e desistentes"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Com Evasões</span>
          </button>

          <button
            onClick={onNovaMatricula}
            className={`inline-flex items-center gap-2 px-4 py-2 ${schoolTheme.solidBtn} rounded-xl text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer active:scale-98`}
          >
            <Plus className="w-4 h-4" />
            <span>Nova Matrícula</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white dark:bg-[#121214] p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-[#27272a] shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por nome do aluno, CPF, turma ou curso..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className={`w-full pl-10 pr-9 py-2 bg-slate-50 dark:bg-[#09090b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:bg-white dark:focus:bg-[#09090b] focus:outline-none focus:ring-2 ${schoolTheme.ringFocus} transition`}
          />
          {busca && (
            <button
              onClick={() => setBusca('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
              title="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Seletor por Núcleo/Escola se não houver escola pré-fixada */}
          {!escolaSelecionada && escolasDisponiveis.length > 1 && (
            <div className="w-full sm:w-auto sm:min-w-[165px]">
              <Select
                value={filtroEscolaSigla || 'ALL'}
                onValueChange={(val) => setFiltroEscolaSigla(val === 'ALL' ? '' : val)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Núcleo / Escola" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos Núcleos</SelectItem>
                  {escolasDisponiveis.map((sigla) => (
                    <SelectItem key={sigla} value={sigla}>
                      {sigla}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Seletor shadcn UI: Canal de Origem */}
          <div className="w-full sm:w-auto sm:min-w-[190px]">
            <Select
              value={filtroCanal || 'ALL'}
              onValueChange={(val) => setFiltroCanal(val === 'ALL' ? '' : val)}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Canal de Origem" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos os Canais</SelectItem>
                <SelectItem value="CULTURA_AZ">Cultura AZ</SelectItem>
                <SelectItem value="FORMS">Formulários</SelectItem>
                <SelectItem value="PRESENCIAL">Presencial</SelectItem>
                <SelectItem value="PLANILHA">Planilha</SelectItem>
                <SelectItem value="SITE">Portal Web</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Seletor shadcn UI: Status da Matrícula */}
          <div className="w-full sm:w-auto sm:min-w-[195px]">
            <Select
              value={filtroStatus || 'ALL'}
              onValueChange={(val) => setFiltroStatus(val === 'ALL' ? '' : val)}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Situação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" badge={matriculasSemFiltroStatus.length}>
                  Todas as situações
                </SelectItem>
                {statusPresentes.map((st) => (
                  <SelectItem key={st} value={st} badge={contagemPorStatus[st]}>
                    {infoStatus(st).rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {temFiltroAtivo && (
            <button
              type="button"
              onClick={limparFiltros}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-[#27272a] bg-slate-100 hover:bg-slate-200 dark:bg-[#18181b] dark:hover:bg-[#27272a] text-slate-700 dark:text-zinc-200 text-xs font-semibold transition cursor-pointer shrink-0"
              title="Limpar todos os filtros"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Tabela de Matrículas */}
      <div className="bg-white dark:bg-[#121214] rounded-2xl border border-slate-200/90 dark:border-[#27272a] shadow-xs overflow-hidden">
        {/* Distribuição por situação (também funciona como filtro rápido) */}
        <DistribuicaoStatus
          contagem={contagemPorStatus}
          total={matriculasSemFiltroStatus.length}
          selecionado={filtroStatus}
          onSelecionar={setFiltroStatus}
        />

        {matriculasPaginadas.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
              Nenhuma matrícula encontrada
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
              {temFiltroAtivo
                ? 'Ajuste a busca ou os filtros para ver mais resultados.'
                : 'As matrículas aparecem aqui assim que forem registradas.'}
            </p>
            {temFiltroAtivo && (
              <button
                type="button"
                onClick={limparFiltros}
                className="mt-4 h-9 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Celular: lista empilhada */}
            <ul className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
              {matriculasPaginadas.map((m) => {
                const cpfRevelado = Boolean(cpfsRevelados[m.id]);
                const encerrada = statusEncerrado(m.status);
                return (
                  <li key={m.id} className="px-4 py-4">
                    <div className={encerrada ? 'opacity-55' : ''}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenPerfilAluno(m.alunoId)}
                            className="text-left text-sm font-semibold text-slate-900 dark:text-zinc-50 hover:underline underline-offset-4 decoration-slate-300 dark:decoration-zinc-600 cursor-pointer"
                          >
                            {m.alunoNome}
                          </button>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-500 tabular-nums">
                            MAT-{String(m.id).padStart(5, '0')}
                            {m.alunoMenorDeIdade && (
                              <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                Menor de idade
                              </span>
                            )}
                          </div>
                        </div>
                        <StatusPill status={m.status} />
                      </div>

                      <div className="mt-3 text-[13px] font-medium text-slate-800 dark:text-zinc-200">
                        {m.cursoNome}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 rounded-full ${getDotColorPorEscola(m.escolaSigla, m.turmaCodigo)}`}
                            aria-hidden
                          />
                          {m.turmaCodigo}
                        </span>
                        <CanalOrigem canal={m.canalOrigem} />
                      </div>
                      <div className="mt-2 truncate text-xs text-slate-600 dark:text-zinc-400">
                        {m.alunoEmail || 'Sem e-mail'}
                      </div>
                      {m.alunoCpf && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-slate-500 dark:text-zinc-500">
                          CPF {cpfRevelado ? formatarCpfCompleto(m.alunoCpf) : mascararCpf(m.alunoCpf)}
                          <button
                            type="button"
                            onClick={() => toggleRevelarCpf(m.id)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 cursor-pointer"
                            aria-label={cpfRevelado ? 'Ocultar CPF' : 'Mostrar CPF completo'}
                          >
                            {cpfRevelado ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPerfilAluno(m.alunoId)}
                        className="inline-flex flex-1 items-center justify-center gap-1 h-9 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
                      >
                        Prontuário
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                      </button>
                      {m.status !== 'CANCELADA' && m.status !== 'DESISTENTE_FALTAS' && (
                        <button
                          type="button"
                          onClick={() => onCancelarMatricula(m.id)}
                          className="h-9 px-3 rounded-lg text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition cursor-pointer"
                          aria-label={`Cancelar matrícula de ${m.alunoNome}`}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Telas médias e grandes: tabela */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full table-fixed text-left min-w-[860px]">
                <colgroup>
                  <col />
                  <col />
                  <col />
                  <col className="w-[148px]" />
                  <col className="w-[172px]" />
                </colgroup>
                <thead className="text-xs font-medium text-slate-500 dark:text-zinc-500 border-b border-slate-100 dark:border-white/[0.06]">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Participante</th>
                    <th scope="col" className="px-4 py-3 font-medium">Contato</th>
                    <th scope="col" className="px-4 py-3 font-medium">Turma e curso</th>
                    <th scope="col" className="px-4 py-3 font-medium">Situação</th>
                    <th scope="col" className="px-5 py-3 sticky right-0 bg-white dark:bg-[#121214]">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {matriculasPaginadas.map((m) => {
                    const cpfRevelado = Boolean(cpfsRevelados[m.id]);
                    const encerrada = statusEncerrado(m.status);
                    const esmaecer = encerrada ? 'opacity-55' : '';

                    return (
                      <tr
                        key={m.id}
                        className="group hover:bg-slate-50 dark:hover:bg-[#18181a] transition-colors"
                      >
                        {/* Participante */}
                        <td className="px-5 py-4 align-top">
                          <div className={esmaecer}>
                            <button
                              type="button"
                              onClick={() => onOpenPerfilAluno(m.alunoId)}
                              className="text-left text-sm font-semibold text-slate-900 dark:text-zinc-50 hover:underline underline-offset-4 decoration-slate-300 dark:decoration-zinc-600 cursor-pointer focus-visible:outline-none focus-visible:underline"
                              title="Abrir prontuário"
                            >
                              {m.alunoNome}
                            </button>
                            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-500 tabular-nums">
                              MAT-{String(m.id).padStart(5, '0')}
                              {m.alunoMenorDeIdade && (
                                <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  Menor de idade
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Contato */}
                        <td className="px-4 py-4 align-top">
                          <div className={`min-w-0 ${esmaecer}`}>
                            <div
                              className="truncate text-[13px] text-slate-700 dark:text-zinc-300"
                              title={m.alunoEmail}
                            >
                              {m.alunoEmail || 'Sem e-mail'}
                            </div>
                            {m.alunoCpf ? (
                              <div className="mt-1 flex items-center gap-1 text-xs tabular-nums text-slate-500 dark:text-zinc-500">
                                <span className="select-all">
                                  {cpfRevelado ? formatarCpfCompleto(m.alunoCpf) : mascararCpf(m.alunoCpf)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleRevelarCpf(m.id)}
                                  className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                                  aria-label={cpfRevelado ? 'Ocultar CPF' : 'Mostrar CPF completo'}
                                  title={cpfRevelado ? 'Ocultar CPF' : 'Mostrar CPF completo'}
                                >
                                  {cpfRevelado ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            ) : (
                              <div className="mt-1 text-xs text-slate-400 dark:text-zinc-600">CPF não informado</div>
                            )}
                          </div>
                        </td>

                        {/* Turma e curso */}
                        <td className="px-4 py-4 align-top">
                          <div className={`min-w-0 ${esmaecer}`}>
                            <div
                              className="line-clamp-2 text-[13px] font-medium leading-snug text-slate-800 dark:text-zinc-200"
                              title={m.cursoNome}
                            >
                              {m.cursoNome}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-zinc-400">
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${getDotColorPorEscola(m.escolaSigla, m.turmaCodigo)}`}
                                  title={m.escolaSigla || 'Núcleo'}
                                  aria-hidden
                                />
                                {m.turmaCodigo}
                              </span>
                              <CanalOrigem canal={m.canalOrigem} />
                            </div>
                          </div>
                        </td>

                        {/* Situação */}
                        <td className="px-4 py-4 align-top">
                          <StatusPill status={m.status} />
                        </td>

                        {/* Ações */}
                        <td className="px-5 py-4 align-top text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#121214] group-hover:bg-slate-50 dark:group-hover:bg-[#18181a] transition-colors shadow-[-14px_0_14px_-14px_rgba(15,23,42,0.18)] dark:shadow-[-14px_0_14px_-14px_rgba(0,0,0,0.9)]">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenPerfilAluno(m.alunoId)}
                              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:focus-visible:ring-zinc-500"
                              title="Abrir prontuário completo"
                            >
                              Prontuário
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                            </button>
                            {m.status !== 'CANCELADA' && m.status !== 'DESISTENTE_FALTAS' ? (
                              <button
                                type="button"
                                onClick={() => onCancelarMatricula(m.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 focus-visible:text-rose-600 dark:focus-visible:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50 transition cursor-pointer"
                                aria-label={`Cancelar matrícula de ${m.alunoNome}`}
                                title="Cancelar matrícula"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            ) : (
                              <span className="w-8" aria-hidden />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Rodapé de Paginação e Navegação */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400 bg-slate-50/50 dark:bg-[#121214]">
          <div className="flex items-center gap-2">
            <span>
              Exibindo <strong className="font-semibold text-slate-800 dark:text-zinc-200">{indiceInicio}–{indiceFim}</strong> de{' '}
              <strong className="font-semibold text-slate-800 dark:text-zinc-200">{matriculasFiltradas.length}</strong> matrículas
              {matriculasFiltradas.length !== matriculas.length && (
                <span className="text-zinc-500"> (filtradas de {matriculas.length} totais)</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="text-[11px] text-zinc-500">Linhas por pág:</span>
              <select
                value={itensPorPagina}
                onChange={(e) => {
                  setItensPorPagina(Number(e.target.value));
                  setPaginaAtual(1);
                }}
                className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-zinc-700/70 rounded-md px-2 py-1 text-xs text-slate-800 dark:text-zinc-200 focus:outline-none"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={paginaAtual <= 1}
                onClick={() => setPaginaAtual((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700/60 bg-white dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                title="Página anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
                Pág. {paginaAtual} de {totalPaginas}
              </span>

              <button
                type="button"
                disabled={paginaAtual >= totalPaginas}
                onClick={() => setPaginaAtual((p) => Math.min(p + 1, totalPaginas))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700/60 bg-white dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                title="Próxima página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
