import type { StaticImageData } from 'next/image';

import imgCasa from '../../../public/images/login/hero-casa.webp';
import imgTeatro from '../../../public/images/login/hero-teatro.webp';
import imgDanca from '../../../public/images/login/hero-danca.webp';
import imgCinema from '../../../public/images/login/hero-cinema.webp';
import imgEmia from '../../../public/images/login/hero-emia.webp';

export type HeroSlide = {
  id: string;
  src: StaticImageData;
  alt: string;
  phrase: string;
  caption: string;
  accent: string;
  objectPosition?: string;
};

export const HERO_SLIDES = [
  {
    id: 'casa',
    src: imgCasa,
    alt: 'Espaço de convivência de A Casa com iluminação natural dourada e obras de arte',
    phrase: 'a cultura',
    caption: 'A Casa · onde as escolas se encontram',
    accent: '#F2C230',
    objectPosition: 'center 35%',
  },
  {
    id: 'teatro',
    src: imgTeatro,
    alt: 'Sala de ensaio da ELT com iluminação cênica violeta e atores em silhueta',
    phrase: 'o teatro',
    caption: 'ELT · Escola Livre de Teatro',
    accent: '#A78BFA',
    objectPosition: 'center',
  },
  {
    id: 'danca',
    src: imgDanca,
    alt: 'Estúdio de dança da ELD com bailarina em movimento e luz suave',
    phrase: 'a dança',
    caption: 'ELD · Escola Livre de Dança',
    accent: '#F43F5E',
    objectPosition: 'center',
  },
  {
    id: 'cinema',
    src: imgCinema,
    alt: 'Câmera cinematográfica em primeiro plano e feixe de luz de projeção',
    phrase: 'o cinema',
    caption: 'ELCV · Escola Livre de Cinema e Vídeo',
    accent: '#38BDF8',
    objectPosition: 'center',
  },
  {
    id: 'emia',
    src: imgEmia,
    alt: 'Ateliê de artes da EMIA com foco em tintas, cavaletes e materiais criativos',
    phrase: 'a arte',
    caption: 'EMIA · Iniciação Artística',
    accent: '#FBBF24',
    objectPosition: 'center',
  },
] as const satisfies readonly HeroSlide[];
