import { useId, type ReactNode, type SVGProps } from 'react';
import { BRAND_GRADIENT, PRODUCT_THEMES, WAVE_CUT_PATH, type ProductId } from '../generated/brand';
import { SANTA_HAT } from './seasonal';

export type MarkVariant = ProductId | 'wavups' | 'ai';

export interface ProductMarkProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  /** Produto do símbolo. "wavups" e "ai" usam o degradê inteiro da marca. */
  product: MarkVariant;
  size?: number;
  /** Texto para leitor de tela. Sem ele, o símbolo é decorativo. */
  title?: string;
}

function stopsFor(product: MarkVariant): readonly string[] {
  if (product === 'wavups' || product === 'ai') return BRAND_GRADIENT;
  return PRODUCT_THEMES[product].logoGradient;
}

/**
 * Formas que fogem do círculo (identidade, wavups-identidade/simbolos/svg): o CRM é um balão de conversa desde 14/12/2026.
 * Os outros produtos seguem com o círculo.
 */
const MARK_SHAPES: Partial<Record<MarkVariant, string>> = {
  crm: 'M22,8 H78 A18,18 0 0 1 96,26 V60 A18,18 0 0 1 78,78 H46 L24,96 Q21,98 21,94 L22,78 A18,18 0 0 1 4,60 V26 A18,18 0 0 1 22,8 Z',
};

/** O símbolo real da marca: a forma do produto em degradê com o corte em onda (o mesmo dos logos oficiais). */
export function ProductMark({ product, size = 28, title, ...rest }: ProductMarkProps) {
  const uid = useId().replace(/:/g, '');
  const stops = stopsFor(product);
  const shape = MARK_SHAPES[product];
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...rest}
    >
      <defs>
        <linearGradient id={`wv-g-${uid}`} x1="0" y1="0" x2="1" y2="1">
          {stops.map((c, i) => (
            <stop key={c + i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        <mask id={`wv-m-${uid}`}>
          {shape ? <path d={shape} fill="#fff" /> : <circle cx="50" cy="50" r="50" fill="#fff" />}
          <path d={WAVE_CUT_PATH} fill="none" stroke="#000" strokeWidth="9" strokeLinecap="round" />
        </mask>
      </defs>
      <rect x="-2" y="-2" width="104" height="104" fill={`url(#wv-g-${uid})`} mask={`url(#wv-m-${uid})`} />
    </svg>
  );
}

export interface LockupProps {
  product: MarkVariant;
  size?: number;
  /** Mostra o nome do produto ao lado de "WavUps". Padrão: sim. */
  showProduct?: boolean;
  className?: string;
  /** Troca o símbolo (o menu lateral usa o SeasonalMark). */
  mark?: ReactNode;
}

/** Símbolo + "WavUps CRM", como no topo da barra lateral. */
export function Lockup({ product, size = 26, showProduct = true, className, mark }: LockupProps) {
  const name = product === 'wavups' ? null : product === 'ai' ? 'AI' : PRODUCT_THEMES[product].shortName;
  return (
    <span className={cx('wv-lockup', className)}>
      {mark ?? <ProductMark product={product} size={size} />}
      <span>
        WavUps{showProduct && name ? <span className="wv-lockup__product"> {name}</span> : null}
      </span>
    </span>
  );
}

/** Flocos do SeasonalMark: posição (%), atraso e duração (s), tamanho e deriva (em 1/28 do símbolo). */
const FLAKES: readonly (readonly [number, number, number, number, number])[] = [
  [18, 0, 4.6, 2.2, 3], [46, 1.6, 5.4, 1.6, -2], [72, 0.8, 4.2, 2.6, 2], [32, 3.1, 5.8, 1.8, -1],
  [86, 2.4, 4.9, 1.5, -3], [58, 4.2, 5.1, 2, 1], [8, 5, 6, 1.4, 2],
];

/** Gorro no canto do símbolo (PO 14/12/2026, no lugar da neve acumulada): o SANTA_HAT; no círculo, desce um pouco. */
const HAT = SANTA_HAT;

/**
 * O símbolo do menu lateral. Na época de Natal (<html data-season="christmas">, ligado pelo ExperienceProvider), ganha
 * um gorro de Papai Noel e flocos caindo devagar; o resto do ano, é só o ProductMark. Sem movimento com Mar calmo ou
 * prefers-reduced-motion (fica só o gorro).
 */
export function SeasonalMark({ product, size = 26 }: { product: MarkVariant; size?: number }) {
  const tilt = MARK_SHAPES[product] ? 'rotate(-18 40 10)' : 'translate(0 -5) rotate(-18 40 10)';
  return (
    <span className="wv-snowy" style={{ ['--wv-u' as string]: `${size / 28}px` }}>
      <ProductMark product={product} size={size} />
      <svg className="wv-snowy__hat" viewBox="0 0 100 100" overflow="visible" aria-hidden="true">
        <g transform={tilt}>
          <path className="wv-snowy__crown" d={HAT.crown} />
          <rect className="wv-snowy__fur" {...HAT.brim} />
          <circle className="wv-snowy__fur" {...HAT.pompom} />
        </g>
      </svg>
      <span className="wv-snowy__snow" aria-hidden="true">
        {FLAKES.map(([x, w, d, z, dx]) => (
          <i
            key={`${x}-${w}`}
            style={{ ['--x' as string]: `${x}%`, ['--w' as string]: `${w}s`, ['--d' as string]: `${d}s`, ['--z' as string]: z, ['--dx' as string]: dx }}
          />
        ))}
      </span>
    </span>
  );
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return (
    <span style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}>
      {children}
    </span>
  );
}
