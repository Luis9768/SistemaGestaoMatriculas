'use client';

import React, { useEffect, useRef } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';

/* ─── Card de indicador (KPI) ───────────────────────────
 * Estrutura fixa em todos os cards para que números e rodapés fiquem alinhados:
 * rótulo em uma linha, valor grande com um mini gráfico ao lado, status opcional
 * e rodapé preso à base.
 */
export type StatusKpi = 'positive' | 'warning' | 'neutral' | 'danger';

const CLASSES_STATUS: Record<StatusKpi, { texto: string; ponto: string }> = {
  positive: { texto: 'text-emerald-700 dark:text-emerald-400', ponto: 'bg-emerald-500' },
  warning: { texto: 'text-amber-700 dark:text-amber-400', ponto: 'bg-amber-500' },
  danger: { texto: 'text-rose-700 dark:text-rose-400', ponto: 'bg-rose-500' },
  neutral: { texto: 'text-slate-600 dark:text-zinc-400', ponto: 'bg-slate-400 dark:bg-zinc-500' },
};

const EASE_SAIDA = [0.22, 1, 0.36, 1] as const;

function formatar(valor: number, casas: number, sufixo: string) {
  return (
    valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + sufixo
  );
}

/** Número que conta do zero até o valor quando aparece. */
export function NumeroAnimado({ valor, casas = 0, sufixo = '' }: { valor: number; casas?: number; sufixo?: string }) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduzir) {
      el.textContent = formatar(valor, casas, sufixo);
      return;
    }
    const controle = animate(0, valor, {
      duration: 1.1,
      ease: EASE_SAIDA,
      onUpdate: (v) => {
        el.textContent = formatar(v, casas, sufixo);
      },
    });
    return () => controle.stop();
  }, [valor, casas, sufixo, reduzir]);

  return <span ref={ref}>{formatar(reduzir ? valor : 0, casas, sufixo)}</span>;
}

export function MetricKpiCard({
  index,
  title,
  value,
  casasDecimais = 0,
  sufixo = '',
  status,
  statusType = 'neutral',
  pulsar = false,
  subtitle,
  icon: Icon,
  iconColor,
  grafico,
}: {
  index: number;
  title: string;
  /** null mostra um travessão (sem dados). */
  value: number | null;
  casasDecimais?: number;
  sufixo?: string;
  status?: string;
  statusType?: StatusKpi;
  /** Faz o ponto do status pulsar, para chamar atenção a algo que pede ação. */
  pulsar?: boolean;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  grafico?: React.ReactNode;
}) {
  const reduzir = useReducedMotion();
  const classesStatus = CLASSES_STATUS[statusType];

  return (
    <motion.div
      initial={reduzir ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4, ease: EASE_SAIDA }}
      className="h-full min-w-0 bg-white dark:bg-[#121214] rounded-2xl border border-slate-200/90 dark:border-[#27272a] p-5 shadow-xs flex flex-col"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
        <h3 className="text-sm font-medium text-slate-600 dark:text-zinc-400 truncate" title={title}>
          {title}
        </h3>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3 min-h-14">
        <p className="font-display text-4xl font-bold tracking-tight tabular-nums leading-none text-slate-900 dark:text-white">
          {value === null ? '—' : <NumeroAnimado valor={value} casas={casasDecimais} sufixo={sufixo} />}
        </p>
        {grafico && <div className="shrink-0">{grafico}</div>}
      </div>

      {status && (
        <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${classesStatus.texto}`}>
          <span className="relative flex w-1.5 h-1.5 shrink-0" aria-hidden="true">
            {pulsar && (
              <span className={`absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping ${classesStatus.ponto}`} />
            )}
            <span className={`relative w-1.5 h-1.5 rounded-full ${classesStatus.ponto}`} />
          </span>
          {status}
        </p>
      )}

      <p className="mt-auto pt-4 text-sm leading-snug text-slate-500 dark:text-zinc-500">{subtitle}</p>
    </motion.div>
  );
}

/* ─── Mini gráficos ──────────────────────────────────── */

/** Barras de matrículas por curso, crescendo uma a uma. */
export function MiniBarras({ dados, cor }: { dados: { rotulo: string; valor: number }[]; cor: string }) {
  const reduzir = useReducedMotion();
  const barras = dados.slice(0, 9);
  if (barras.length === 0) return null;
  const maximo = Math.max(...barras.map((b) => b.valor), 1);

  return (
    <div
      className="flex items-end gap-1 h-14"
      role="img"
      aria-label={`Matrículas por curso: ${barras.map((b) => `${b.rotulo}, ${b.valor}`).join('; ')}`}
    >
      {barras.map((b, i) => {
        const altura = Math.max(12, (b.valor / maximo) * 100);
        return (
          <span
            key={b.rotulo + i}
            title={`${b.rotulo}: ${b.valor}`}
            className="relative w-2 h-full rounded-full bg-slate-100 dark:bg-zinc-800/80 overflow-hidden"
          >
            {b.valor > 0 && (
              <motion.span
                className="absolute inset-x-0 bottom-0 rounded-full origin-bottom"
                style={{
                  height: `${altura}%`,
                  background: `linear-gradient(to top, ${cor}66, ${cor})`,
                }}
                initial={reduzir ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.25 + i * 0.06, duration: 0.6, ease: EASE_SAIDA }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

/** Anel de assiduidade com a marca da meta. */
export function AnelMeta({ valor, meta = 75 }: { valor: number; meta?: number }) {
  const reduzir = useReducedMotion();
  const raio = 22;
  const atingiu = valor >= meta;
  const cor = atingiu ? '#10b981' : '#f43f5e';
  const anguloMeta = (meta / 100) * 2 * Math.PI - Math.PI / 2;
  const x1 = 28 + Math.cos(anguloMeta) * (raio - 6);
  const y1 = 28 + Math.sin(anguloMeta) * (raio - 6);
  const x2 = 28 + Math.cos(anguloMeta) * (raio + 6);
  const y2 = 28 + Math.sin(anguloMeta) * (raio + 6);

  return (
    <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`Assiduidade de ${valor}%, meta de ${meta}%`}>
      <circle cx="28" cy="28" r={raio} fill="none" strokeWidth="6" className="stroke-slate-100 dark:stroke-zinc-800" />
      <motion.circle
        cx="28"
        cy="28"
        r={raio}
        fill="none"
        stroke={cor}
        strokeWidth="6"
        strokeLinecap="round"
        transform="rotate(-90 28 28)"
        initial={reduzir ? false : { pathLength: 0 }}
        animate={{ pathLength: Math.min(1, Math.max(0, valor / 100)) }}
        transition={{ delay: 0.3, duration: 1.1, ease: EASE_SAIDA }}
        style={{ filter: `drop-shadow(0 0 4px ${cor}66)` }}
      />
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="2" strokeLinecap="round" className="stroke-slate-400 dark:stroke-zinc-400" />
    </svg>
  );
}

/** Plateia: cada poltrona vale uma fração das vagas; as ocupadas acendem em sequência. */
export function MiniPlateia({ taxa, cor }: { taxa: number; cor: string }) {
  const reduzir = useReducedMotion();
  const colunas = 9;
  const fileiras = 4;
  const total = colunas * fileiras;
  const ocupadas = taxa > 0 ? Math.max(1, Math.round((taxa / 100) * total)) : 0;

  // As poltronas enchem da frente (perto do palco) para o fundo, do centro para as laterais.
  const ordem: number[] = [];
  for (let f = 0; f < fileiras; f++) {
    const centro = (colunas - 1) / 2;
    const cols = Array.from({ length: colunas }, (_, c) => c).sort(
      (a, b) => Math.abs(a - centro) - Math.abs(b - centro)
    );
    for (const c of cols) ordem.push(f * colunas + c);
  }
  const acesas = new Map(ordem.slice(0, ocupadas).map((indice, posicao) => [indice, posicao]));

  return (
    <div className="w-[7.5rem]" role="img" aria-label={`Plateia com ${taxa}% das vagas ocupadas`}>
      <div className="mx-auto mb-1.5 h-1 w-4/5 rounded-full bg-slate-200 dark:bg-zinc-700" />
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, i) => {
          const posicao = acesas.get(i);
          const acesa = posicao !== undefined;
          return (
            <motion.span
              key={i}
              className={`h-2.5 rounded-t-[4px] rounded-b-[1px] ${acesa ? '' : 'bg-slate-100 dark:bg-zinc-800'}`}
              style={acesa ? { backgroundColor: cor, boxShadow: `0 0 6px ${cor}88` } : undefined}
              initial={acesa && !reduzir ? { opacity: 0, scale: 0.4 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.35 + (posicao ?? 0) * 0.05, duration: 0.35, ease: EASE_SAIDA }}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Radar de busca ativa: cada ponto é um aluno em risco (até 8). */
export function RadarBuscaAtiva({ total }: { total: number }) {
  const ativo = total > 0;
  const cor = ativo ? '#f59e0b' : '#10b981';
  const posicoes = [
    [36, 17],
    [19, 34],
    [39, 37],
    [22, 19],
    [31, 44],
    [44, 26],
    [13, 25],
    [28, 10],
  ];

  return (
    <div
      className="relative w-14 h-14 rounded-full overflow-hidden"
      style={{ backgroundColor: `${cor}0f` }}
      role="img"
      aria-label={ativo ? `${total} ${total === 1 ? 'aluno' : 'alunos'} em risco` : 'Nenhum aluno em risco'}
    >
      <svg width="56" height="56" viewBox="0 0 56 56" className="absolute inset-0">
        {[26, 17, 8].map((r) => (
          <circle key={r} cx="28" cy="28" r={r} fill="none" stroke={cor} strokeOpacity="0.45" strokeWidth="1" />
        ))}
        <line x1="2" y1="28" x2="54" y2="28" stroke={cor} strokeOpacity="0.3" />
        <line x1="28" y1="2" x2="28" y2="54" stroke={cor} strokeOpacity="0.3" />
      </svg>

      {ativo && (
        <div
          className="absolute inset-0 rounded-full motion-safe:animate-[spin_3.2s_linear_infinite]"
          style={{ background: `conic-gradient(from 0deg, ${cor}00 0deg, ${cor}00 240deg, ${cor}aa 360deg)` }}
        />
      )}

      {ativo &&
        posicoes.slice(0, Math.min(total, posicoes.length)).map(([x, y], i) => (
          <span
            key={i}
            className="absolute w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full motion-safe:animate-pulse"
            style={{ left: x, top: y, backgroundColor: cor, boxShadow: `0 0 6px ${cor}`, animationDelay: `${i * 0.3}s` }}
          />
        ))}

      {!ativo && <span className="absolute left-1/2 top-1/2 -ml-1 -mt-1 w-2 h-2 rounded-full" style={{ backgroundColor: cor }} />}
    </div>
  );
}
