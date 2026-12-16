'use client';

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';

/**
 * Palco com canhão seguidor.
 *
 * Quatro verbos, um por Escola Livre, ficam pintados no fundo de um palco escuro.
 * Um canhão de luz (o "seguidor" operado da cabine) persegue o cursor e acende
 * o que estiver sob ele, tingido pela gelatina (filtro de cor) da escola iluminada.
 * Sem cursor, ou no celular, o canhão passeia sozinho pelo palco.
 * Quando `acesas` vira true, as luzes da casa acendem e o palco inteiro aparece.
 */

const CENA = [
  { verbo: 'encenar', escola: 'Escola Livre de Teatro', cor: '#a78bfa', tamanho: 'min(23cqw, 19cqh)' },
  { verbo: 'dançar', escola: 'Escola Livre de Dança', cor: '#f472b6', tamanho: 'min(27cqw, 21.5cqh)' },
  { verbo: 'filmar', escola: 'Escola Livre de Cinema e Vídeo', cor: '#38bdf8', tamanho: 'min(30cqw, 23.5cqh)' },
  { verbo: 'criar', escola: 'Escola Municipal de Iniciação Artística', cor: '#fbbf24', tamanho: 'min(34cqw, 26.5cqh)' },
] as const;

const TEMPO_OCIOSO_MS = 3500;

function Texto({ aceso }: { aceso: boolean }) {
  return (
    <div className="absolute left-[6cqw] right-[4cqw] bottom-[7cqh] select-none" aria-hidden="true">
      {CENA.map((linha) => (
        <div key={linha.verbo} data-gelatina={linha.cor} className="flex items-baseline gap-[1.5cqw]">
          <span
            className="font-display font-extrabold tracking-[-0.045em] leading-[0.84] whitespace-nowrap"
            style={{
              fontSize: linha.tamanho,
              color: aceso ? linha.cor : `${linha.cor}12`,
            }}
          >
            {linha.verbo}
          </span>
          <span
            className="hidden sm:block text-[clamp(0.7rem,1.1cqw,0.95rem)] font-medium leading-tight max-w-[11rem]"
            style={{ color: aceso ? `${linha.cor}cc` : 'transparent' }}
          >
            {linha.escola}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PalcoRefletor({ acesas = false, className = '' }: { acesas?: boolean; className?: string }) {
  const reduzirMovimento = usePrefersReducedMotion();
  const palcoRef = useRef<HTMLDivElement>(null);
  const feixeRef = useRef<SVGPolygonElement>(null);
  const acesasRef = useRef(acesas);
  const [mostrarDica, setMostrarDica] = useState(true);

  useEffect(() => {
    acesasRef.current = acesas;
  }, [acesas]);

  useEffect(() => {
    const palco = palcoRef.current;
    const feixe = feixeRef.current;
    if (!palco || !feixe) return;

    let largura = palco.clientWidth;
    let altura = palco.clientHeight;
    const atual = { x: largura * 0.4, y: altura * 0.55, r: Math.min(largura, altura) * 0.3 };
    const alvo = { ...atual };
    let ultimoMovimento = -Infinity;
    let gelatinaAtual = '';
    let quadro = 0;

    const linhas = Array.from(palco.querySelectorAll<HTMLElement>('[data-luz] [data-gelatina]'));

    const raioBase = () => Math.max(150, Math.min(largura, altura) * 0.3);

    const escolherGelatina = (y: number) => {
      const topoPalco = palco.getBoundingClientRect().top;
      let melhor = linhas[0];
      let menorDistancia = Infinity;
      for (const linha of linhas) {
        const r = linha.getBoundingClientRect();
        const centro = r.top - topoPalco + r.height / 2;
        const d = Math.abs(centro - y);
        if (d < menorDistancia) {
          menorDistancia = d;
          melhor = linha;
        }
      }
      return melhor?.dataset.gelatina ?? '#ffffff';
    };

    const desenhar = () => {
      palco.style.setProperty('--sx', `${atual.x}px`);
      palco.style.setProperty('--sy', `${atual.y}px`);
      palco.style.setProperty('--sr', `${atual.r}px`);

      const gelatina = escolherGelatina(atual.y);
      if (gelatina !== gelatinaAtual) {
        gelatinaAtual = gelatina;
        palco.style.setProperty('--gel', gelatina);
      }

      // O feixe sai do urdimento, acima do palco, e se abre até o círculo de luz.
      const origemX = largura * 0.5 + (atual.x - largura * 0.5) * 0.35;
      const abertura = atual.r * 0.92;
      feixe.setAttribute(
        'points',
        `${origemX - 10},-20 ${origemX + 10},-20 ${atual.x + abertura},${atual.y} ${atual.x - abertura},${atual.y}`
      );
    };

    const medir = () => {
      largura = palco.clientWidth;
      altura = palco.clientHeight;
    };

    const aoMover = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = palco.getBoundingClientRect();
      alvo.x = e.clientX - r.left;
      alvo.y = e.clientY - r.top;
      ultimoMovimento = performance.now();
      setMostrarDica(false);
    };

    const observador = new ResizeObserver(() => {
      medir();
      if (reduzirMovimento) {
        atual.x = largura * 0.36;
        atual.y = altura * 0.62;
        atual.r = acesasRef.current ? Math.hypot(largura, altura) * 1.2 : raioBase();
        desenhar();
      }
    });
    observador.observe(palco);

    if (reduzirMovimento) {
      // Sem animação: um único foco parado sobre o palco.
      medir();
      atual.x = largura * 0.36;
      atual.y = altura * 0.62;
      atual.r = raioBase();
      desenhar();
      return () => observador.disconnect();
    }

    const passo = (agora: number) => {
      if (acesasRef.current) {
        alvo.r = Math.hypot(largura, altura) * 1.3;
      } else {
        alvo.r = raioBase();
        if (agora - ultimoMovimento > TEMPO_OCIOSO_MS) {
          // Passeio do canhão quando ninguém está operando
          alvo.x = largura * (0.42 + 0.3 * Math.sin(agora * 0.00031));
          alvo.y = altura * (0.56 + 0.26 * Math.sin(agora * 0.00047 + 1.3));
        }
      }

      const suavidade = acesasRef.current ? 0.07 : 0.085;
      atual.x += (alvo.x - atual.x) * suavidade;
      atual.y += (alvo.y - atual.y) * suavidade;
      atual.r += (alvo.r - atual.r) * suavidade;
      desenhar();
      quadro = requestAnimationFrame(passo);
    };

    palco.addEventListener('pointermove', aoMover);
    quadro = requestAnimationFrame(passo);

    return () => {
      cancelAnimationFrame(quadro);
      palco.removeEventListener('pointermove', aoMover);
      observador.disconnect();
    };
  }, [reduzirMovimento]);

  // Com movimento reduzido, o acender das luzes é imediato.
  useEffect(() => {
    if (!reduzirMovimento || !acesas || !palcoRef.current) return;
    const p = palcoRef.current;
    p.style.setProperty('--sr', `${Math.hypot(p.clientWidth, p.clientHeight) * 1.3}px`);
  }, [acesas, reduzirMovimento]);

  const mascara =
    'radial-gradient(circle var(--sr, 260px) at var(--sx, 40%) var(--sy, 55%), #000 0%, #000 52%, rgba(0,0,0,0.35) 78%, transparent 100%)';

  return (
    <div
      ref={palcoRef}
      className={`overflow-hidden bg-[#050505] [container-type:size] ${className || 'relative'}`}
      style={{ ['--gel' as string]: '#a78bfa' }}
    >
      <ul className="sr-only">
        {CENA.map((linha) => (
          <li key={linha.verbo}>{linha.escola}</li>
        ))}
      </ul>

      {/* Fundo do palco no escuro: os verbos mal aparecem */}
      <Texto aceso={false} />

      {/* Feixe do canhão, com a cor da gelatina */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen blur-[14px]" aria-hidden="true">
        <defs>
          <linearGradient id="feixeGradiente" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--gel)', stopOpacity: 0 }} />
            <stop offset="100%" style={{ stopColor: 'var(--gel)', stopOpacity: 0.2 }} />
          </linearGradient>
        </defs>
        <polygon ref={feixeRef} fill="url(#feixeGradiente)" />
      </svg>

      {/* Halo do foco no pano de fundo */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle var(--sr, 260px) at var(--sx, 40%) var(--sy, 55%), color-mix(in srgb, var(--gel) 22%, transparent) 0%, color-mix(in srgb, var(--gel) 8%, transparent) 60%, transparent 100%)',
        }}
      />

      {/* O que o foco acende: os verbos nas cores de cada escola */}
      <div
        data-luz
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ WebkitMaskImage: mascara, maskImage: mascara }}
      >
        <Texto aceso />
      </div>

      {/* Boca de cena: linha do proscênio */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[5cqh] bg-gradient-to-t from-black to-transparent" />

      {!reduzirMovimento && (
        <p
          className={`hidden [@media(hover:hover)]:block absolute right-5 bottom-4 text-[13px] text-zinc-500 transition-opacity duration-700 ${
            mostrarDica && !acesas ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Mova o mouse para operar o canhão de luz
        </p>
      )}
    </div>
  );
}
