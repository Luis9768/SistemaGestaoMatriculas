'use client';

import { motion, useReducedMotion } from 'motion/react';

/**
 * Situação de uma matrícula: rótulo legível e grupo de cor.
 * As cores são reservadas ao significado (em andamento, espera, ativa, concluída, encerrada),
 * para que a tabela não tenha cores competindo entre si.
 */
type GrupoStatus = 'processo' | 'espera' | 'ativa' | 'concluida' | 'encerrada';

interface InfoStatus {
  rotulo: string;
  /** Rótulo usado no CSV e em descrições mais longas. */
  descricao: string;
  grupo: GrupoStatus;
}

export const STATUS_MATRICULA: Record<string, InfoStatus> = {
  PENDENTE: { rotulo: 'Pendente', descricao: 'Pendente', grupo: 'processo' },
  INSCRITO: { rotulo: 'Inscrita', descricao: 'Inscrita', grupo: 'processo' },
  EM_SELECAO: { rotulo: 'Em seleção', descricao: 'Em seleção', grupo: 'processo' },
  APROVADO: { rotulo: 'Aprovada', descricao: 'Aprovada', grupo: 'processo' },
  FILA_ESPERA: { rotulo: 'Fila de espera', descricao: 'Fila de espera', grupo: 'espera' },
  CONFIRMADA: { rotulo: 'Confirmada', descricao: 'Confirmada (Ativa)', grupo: 'ativa' },
  CONCLUIDA: { rotulo: 'Concluída', descricao: 'Concluída', grupo: 'concluida' },
  CANCELADA: { rotulo: 'Cancelada', descricao: 'Cancelada', grupo: 'encerrada' },
  DESISTENTE_FALTAS: { rotulo: 'Desistente', descricao: 'Desistente (Faltas)', grupo: 'encerrada' },
  REPROVADA: { rotulo: 'Reprovada', descricao: 'Reprovada', grupo: 'encerrada' },
};

/** Ordem em que as situações aparecem na faixa e nos filtros: do começo ao fim da jornada. */
export const ORDEM_STATUS = [
  'PENDENTE',
  'INSCRITO',
  'EM_SELECAO',
  'APROVADO',
  'FILA_ESPERA',
  'CONFIRMADA',
  'CONCLUIDA',
  'CANCELADA',
  'DESISTENTE_FALTAS',
  'REPROVADA',
];

export function infoStatus(status: string): InfoStatus {
  return (
    STATUS_MATRICULA[status] ?? {
      rotulo: status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' '),
      descricao: status,
      grupo: 'processo',
    }
  );
}

export function statusEncerrado(status: string): boolean {
  return infoStatus(status).grupo === 'encerrada';
}

const ESTILO_GRUPO: Record<GrupoStatus, { pill: string; ponto: string; faixa: string }> = {
  processo: {
    pill: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/20',
    ponto: 'bg-sky-500 dark:bg-sky-400',
    faixa: 'bg-sky-500 dark:bg-sky-400',
  },
  espera: {
    pill: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20',
    ponto: 'bg-amber-500 dark:bg-amber-400',
    faixa: 'bg-amber-500 dark:bg-amber-400',
  },
  ativa: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20',
    ponto: 'bg-emerald-500 dark:bg-emerald-400',
    faixa: 'bg-emerald-500 dark:bg-emerald-400',
  },
  concluida: {
    pill: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-400/10 dark:text-violet-300 dark:ring-violet-400/20',
    ponto: 'bg-violet-500 dark:bg-violet-400',
    faixa: 'bg-violet-500 dark:bg-violet-400',
  },
  encerrada: {
    pill: 'bg-slate-100 text-slate-500 ring-slate-200 dark:bg-white/[0.04] dark:text-zinc-400 dark:ring-white/10',
    ponto: 'bg-rose-400/80',
    faixa: 'bg-rose-400/70 dark:bg-rose-400/60',
  },
};

export function StatusPill({ status }: { status: string }) {
  const info = infoStatus(status);
  const estilo = ESTILO_GRUPO[info.grupo];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${estilo.pill}`}
      title={info.descricao}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${estilo.ponto}`} aria-hidden />
      {info.rotulo}
    </span>
  );
}

/**
 * Faixa com a distribuição das matrículas por situação.
 * Cada legenda também é um filtro: clicar mostra só aquela situação; clicar de novo limpa.
 */
export function DistribuicaoStatus({
  contagem,
  total,
  selecionado,
  onSelecionar,
}: {
  contagem: Record<string, number>;
  total: number;
  selecionado: string;
  onSelecionar: (status: string) => void;
}) {
  const reduzir = useReducedMotion();
  const presentes = ORDEM_STATUS.filter((s) => contagem[s] > 0).concat(
    Object.keys(contagem).filter((s) => !ORDEM_STATUS.includes(s) && contagem[s] > 0)
  );

  if (total === 0) return null;

  return (
    <div className="px-5 pt-4 pb-3.5 border-b border-slate-100 dark:border-white/[0.06]">
      <div
        className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={presentes
          .map((s) => `${infoStatus(s).rotulo}: ${contagem[s]}`)
          .join(', ')}
      >
        {presentes.map((s, i) => {
          const pct = (contagem[s] / total) * 100;
          const ativo = !selecionado || selecionado === s;
          return (
            <motion.div
              key={s}
              className={`h-full first:rounded-l-full last:rounded-r-full transition-opacity duration-200 ${
                ESTILO_GRUPO[infoStatus(s).grupo].faixa
              } ${ativo ? 'opacity-100' : 'opacity-25'}`}
              initial={reduzir ? false : { width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {presentes.map((s) => {
          const info = infoStatus(s);
          const marcado = selecionado === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={marcado}
              onClick={() => onSelecionar(marcado ? '' : s)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:focus-visible:ring-zinc-500 ${
                marcado
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${ESTILO_GRUPO[info.grupo].ponto}`} aria-hidden />
              {info.rotulo}
              <span
                className={`tabular-nums font-semibold ${
                  marcado ? '' : 'text-slate-900 dark:text-zinc-100'
                }`}
              >
                {contagem[s]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
