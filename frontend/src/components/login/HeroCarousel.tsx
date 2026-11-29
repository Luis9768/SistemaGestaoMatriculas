'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { HERO_SLIDES, HeroSlide } from './hero-slides';
import { useCarousel } from '@/hooks/use-carousel';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';

interface HeroCarouselProps {
  onSlideChange?: (index: number) => void;
}

export function HeroCarousel({ onSlideChange }: HeroCarouselProps) {
  const isReducedMotion = usePrefersReducedMotion();

  const {
    activeIndex,
    isPaused,
    isUserPaused,
    goTo,
    togglePause,
    handleAnimationEnd,
  } = useCarousel({
    totalSlides: HERO_SLIDES.length,
    isReducedMotion,
    onSlideChange,
  });

  // Estado sincronizado para transição da expressão (saída 250ms -> entrada 350ms -> revela sublinhado)
  const [displayedIndex, setDisplayedIndex] = useState(activeIndex);
  const [phase, setPhase] = useState<'idle' | 'exit' | 'enter'>('idle');

  useEffect(() => {
    if (isReducedMotion || activeIndex === displayedIndex) return;

    let enterTimer: NodeJS.Timeout | null = null;
    let idleTimer: NodeJS.Timeout | null = null;

    const exitTimer = setTimeout(() => {
      setPhase('exit');

      enterTimer = setTimeout(() => {
        setDisplayedIndex(activeIndex);
        setPhase('enter');

        idleTimer = setTimeout(() => {
          setPhase('idle');
        }, 750);
      }, 250);
    }, 0);

    return () => {
      clearTimeout(exitTimer);
      if (enterTimer) clearTimeout(enterTimer);
      if (idleTimer) clearTimeout(idleTimer);
    };
  }, [activeIndex, displayedIndex, isReducedMotion]);

  const currentSlide: HeroSlide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0];
  const activeDisplayedIndex = isReducedMotion ? activeIndex : displayedIndex;
  const displayedSlide: HeroSlide = HERO_SLIDES[activeDisplayedIndex] ?? HERO_SLIDES[0];

  return (
    <section
      aria-label="Destaques das linguagens culturais de A Casa"
      className="relative w-full h-full min-h-[320px] lg:min-h-full overflow-hidden bg-[#14110F] flex flex-col justify-between select-none"
    >
      {/* Slides */}
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;

        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 z-0 transition-opacity duration-1200 ease-in-out ${
              isActive
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
            style={{ willChange: 'opacity' }}
          >
            <div
              className={`relative w-full h-full ${
                isActive && !isReducedMotion ? 'animate-slow-zoom' : ''
              }`}
              style={{
                animationPlayState: isPaused ? 'paused' : 'running',
                willChange: 'transform',
              }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={idx === 0}
                loading="eager"
                decoding="async"
                className="object-cover"
                style={{ objectPosition: slide.objectPosition ?? 'center' }}
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </div>
          </div>
        );
      })}

      {/* Overlay Neutro */}
      <div
        className="absolute inset-0 z-20 bg-gradient-to-t from-[#14110F] via-[#14110F]/75 via-45% to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-20 bg-radial from-transparent via-transparent to-[#14110F]/65 pointer-events-none"
        aria-hidden="true"
      />

      {/* Topo: Legenda da Escola */}
      <div className="relative z-30 p-6 sm:p-8 lg:p-8 xl:p-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#14110F]/85 backdrop-blur-md border border-white/10 text-xs font-medium text-white shadow-xs">
          <span
            className="w-2 h-2 rounded-full transition-colors duration-500 shadow-xs"
            style={{ backgroundColor: currentSlide.accent }}
            aria-hidden="true"
          />
          <span className="tracking-wide text-[12px]">{currentSlide.caption}</span>
        </div>
      </div>

      {/* Base: Título em linha única, subtexto e indicadores */}
      <div className="relative z-30 p-6 sm:p-8 lg:p-8 xl:p-10 mt-auto max-w-xl hero-text-block">
        {/* Título acessível e display em linha única */}
        <h2
          id="heroTitle"
          className="font-display font-medium text-white hero-title-single-line select-none flex items-baseline overflow-visible"
        >
          {/* Texto completo acessível para leitores de tela */}
          <span className="sr-only">{`Aqui acontece ${displayedSlide.phrase}.`}</span>

          <span aria-hidden="true" className="inline-flex items-baseline whitespace-nowrap">
            <span>Aqui acontece&nbsp;</span>
            <span className="hero-phrase-mask">
              <span
                key={activeDisplayedIndex}
                className={`hero-phrase-unit ${
                  phase === 'exit'
                    ? 'hero-phrase-exit'
                    : phase === 'enter'
                    ? 'hero-phrase-enter'
                    : ''
                }`}
              >
                <span
                  id="heroPhrase"
                  className="hero-phrase"
                  style={{
                    ['--accent-color' as string]: displayedSlide.accent,
                  }}
                >
                  {displayedSlide.phrase}
                </span>
                <span>.</span>
              </span>
            </span>
          </span>
        </h2>

        {/* Subtexto com gap clamp(12px, 2dvh, 20px) */}
        <p
          id="heroSubtext"
          className="mt-[clamp(12px,2dvh,20px)] text-sm sm:text-base text-[#D9D5CE] font-normal leading-relaxed text-pretty max-w-md hidden sm:block"
        >
          Teatro, dança, cinema e tudo que acontece na Casa.
        </p>

        {/* Indicador de 5 Marcadores + Botão Discreto de Pausa */}
        <div
          id="heroIndicators"
          role="tablist"
          aria-label="Seleção manual de slides por linguagem cultural"
          className="mt-6 flex items-center"
        >
          <div className="flex items-center gap-2">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`Ir para: ${slide.caption}`}
                  onClick={() => goTo(idx)}
                  className="relative py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded cursor-pointer group flex items-center justify-start touch-manipulation"
                >
                  <span className="relative block w-11 h-[3px] rounded-full overflow-hidden bg-white/35">
                    {isActive && (
                      <span
                        key={activeIndex}
                        onAnimationEnd={handleAnimationEnd}
                        className={`absolute inset-0 rounded-full origin-left ${
                          !isReducedMotion ? 'animate-progress' : ''
                        }`}
                        style={{
                          backgroundColor: slide.accent,
                          animationPlayState: isPaused ? 'paused' : 'running',
                          ...(isReducedMotion ? { transform: 'scaleX(1)' } : {}),
                        }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {!isReducedMotion && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={isUserPaused ? 'Retomar apresentação de imagens' : 'Pausar apresentação de imagens'}
              aria-pressed={isUserPaused}
              className="relative ml-3 p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full cursor-pointer group flex items-center justify-center touch-manipulation"
            >
              <span className="w-7 h-7 rounded-full border border-white/25 flex items-center justify-center text-white/60 group-hover:text-white group-hover:border-white/50 transition-colors">
                {isUserPaused ? (
                  <svg
                    className="w-3.5 h-3.5 ml-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <polygon points="6 4 20 12 6 20 6 4" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <line x1="8" y1="5" x2="8" y2="19" strokeLinecap="round" />
                    <line x1="16" y1="5" x2="16" y2="19" strokeLinecap="round" />
                  </svg>
                )}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
