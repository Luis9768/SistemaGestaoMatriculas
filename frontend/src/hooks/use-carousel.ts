'use client';

import { useState, useEffect, useCallback } from 'react';
import type { AnimationEvent } from 'react';

interface UseCarouselOptions {
  totalSlides: number;
  isReducedMotion?: boolean;
  onSlideChange?: (index: number) => void;
}

export function useCarousel({
  totalSlides,
  isReducedMotion = false,
  onSlideChange,
}: UseCarouselOptions) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const isPaused = isUserPaused || isTabHidden || isReducedMotion;

  const goTo = useCallback(
    (index: number) => {
      const nextIndex = Math.max(0, Math.min(index, totalSlides - 1));
      setActiveIndex(nextIndex);
      onSlideChange?.(nextIndex);
    },
    [totalSlides, onSlideChange]
  );

  const next = useCallback(() => {
    setActiveIndex((prev) => {
      const nextIndex = (prev + 1) % totalSlides;
      onSlideChange?.(nextIndex);
      return nextIndex;
    });
  }, [totalSlides, onSlideChange]);

  const togglePause = useCallback(() => {
    setIsUserPaused((prev) => !prev);
  }, []);

  const handleAnimationEnd = useCallback(
    (e: AnimationEvent<HTMLElement>) => {
      if (e.target === e.currentTarget && e.animationName === 'progress') {
        next();
      }
    },
    [next]
  );

  return {
    activeIndex,
    isPaused,
    isUserPaused,
    goTo,
    next,
    togglePause,
    handleAnimationEnd,
  };
}
