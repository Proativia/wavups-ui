import { useId, type ReactNode, type SVGProps } from 'react';
import { BRAND_GRADIENT, PRODUCT_THEMES, WAVE_CUT_PATH, type ProductId } from '../generated/brand';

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

/** O símbolo real da marca: círculo em degradê com o corte em onda (o mesmo dos logos oficiais). */
export function ProductMark({ product, size = 28, title, ...rest }: ProductMarkProps) {
  const uid = useId().replace(/:/g, '');
  const stops = stopsFor(product);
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
          <circle cx="50" cy="50" r="50" fill="#fff" />
          <path d={WAVE_CUT_PATH} fill="none" stroke="#000" strokeWidth="9" strokeLinecap="round" />
        </mask>
      </defs>
      <rect width="100" height="100" fill={`url(#wv-g-${uid})`} mask={`url(#wv-m-${uid})`} />
    </svg>
  );
}

export interface LockupProps {
  product: MarkVariant;
  size?: number;
  /** Mostra o nome do produto ao lado de "WavUps". Padrão: sim. */
  showProduct?: boolean;
  className?: string;
}

/** Símbolo + "WavUps CRM", como no topo da barra lateral. */
export function Lockup({ product, size = 26, showProduct = true, className }: LockupProps) {
  const name = product === 'wavups' ? null : product === 'ai' ? 'AI' : PRODUCT_THEMES[product].shortName;
  return (
    <span className={cx('wv-lockup', className)}>
      <ProductMark product={product} size={size} />
      <span>
        WavUps{showProduct && name ? <span className="wv-lockup__product"> {name}</span> : null}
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
