import { useId, useMemo, type ReactNode } from 'react';
import { contourPaths } from '../lib/shapes';
import { cx } from './brand';

/** A baía: um trecho de carta náutica com a boia do produto. Arte das telas vazias. */
export function BayArt({ className }: { className?: string }) {
  const rings = useMemo(() => contourPaths(120, 70, 5, 0.7), []);
  return (
    <svg className={cx('wv-empty__art', className)} viewBox="0 0 170 120" aria-hidden="true">
      <rect x="1" y="1" width="168" height="118" rx="6" fill="#F3F7FB" stroke="#0B1F3A" strokeOpacity="0.25" />
      <g fill="none" stroke="#0B1F3A" strokeOpacity="0.18">
        {rings.map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
      </g>
      <circle cx="62" cy="62" r="11" style={{ fill: 'var(--wv-ci)' }} />
      <path d="M53 64 q4.5 -5 9 0 t9 0" stroke="#fff" strokeWidth="2.4" fill="none" />
      <text x="14" y="108" fontSize="10" fill="#5A6B85">
        0 m
      </text>
    </svg>
  );
}

export interface EmptyStateProps {
  title: ReactNode;
  /** Por que está vazio e o que acontece a seguir, em uma ou duas frases. */
  description?: ReactNode;
  /** Uma próxima ação. */
  action?: ReactNode;
  /** "side": arte à esquerda (dentro de cartões). "center": telas inteiras. */
  layout?: 'side' | 'center';
  art?: ReactNode;
  className?: string;
}

/** Tela vazia: a baía calma, uma frase honesta e uma próxima ação. Nunca "Nenhum dado". */
export function EmptyState({ title, description, action, layout = 'side', art, className }: EmptyStateProps) {
  return (
    <div className={cx('wv-empty', className)} data-layout={layout === 'center' ? 'center' : undefined}>
      {art ?? <BayArt />}
      <div>
        <p className="wv-empty__title">{title}</p>
        {description ? <p className="wv-empty__text">{description}</p> : null}
        {action}
      </div>
    </div>
  );
}

export interface ErrorStateProps {
  title?: ReactNode;
  /** O que aconteceu, sem culpar a pessoa, e o que fazer. */
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Não conseguimos carregar agora',
  description = 'A conexão oscilou. Seus dados estão salvos; tente de novo em instantes.',
  onRetry,
  retryLabel = 'Tentar de novo',
  className,
}: ErrorStateProps) {
  return (
    <div className={cx('wv-empty', className)} role="alert">
      <BayArt />
      <div>
        <p className="wv-empty__title">{title}</p>
        <p className="wv-empty__text">{description}</p>
        {onRetry ? (
          <button type="button" className="wv-toast__action" style={{ background: 'var(--wv-ink)', marginTop: 0 }} onClick={onRetry}>
            {retryLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export interface WaveLoaderProps {
  label?: string;
  size?: number;
  className?: string;
}

/** Carregando: três ondas que correm dentro de um círculo, na corrente do produto. */
export function WaveLoader({ label = 'Carregando', size = 44, className }: WaveLoaderProps) {
  const waves: [number, number, number, string, number][] = [
    [22, 3, 26, 'var(--wv-c-strong)', 1.6],
    [26, 3.5, 30, 'var(--wv-c)', 1.2],
    [30, 3, 22, 'var(--wv-ci)', 0.9],
  ];
  const clip = `wv-loader-${useId().replace(/:/g, '')}`;
  return (
    <span className={cx('wv-loader', className)} role="status">
      <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <circle cx="22" cy="22" r="21" />
          </clipPath>
        </defs>
        <circle cx="22" cy="22" r="21" fill="var(--wv-surface)" stroke="var(--wv-line-strong)" />
        <g clipPath={`url(#${clip})`}>
          {waves.map(([y, a, len, fill, d]) => {
            let path = `M0 ${y}`;
            for (let x = 0; x < 44 + len * 2; x += len) path += ` q${len / 4} ${-a} ${len / 2} 0 t${len / 2} 0`;
            return (
              <path
                key={y}
                className="wv-loader__wave"
                d={`${path} V44 H0Z`}
                fill={fill}
                style={{ ['--wv-l' as string]: len, ['--wv-d' as string]: `${d}s` }}
              />
            );
          })}
        </g>
      </svg>
      <span>{label}</span>
    </span>
  );
}

export function Skeleton({ width = '100%', height = 10, className }: { width?: number | string; height?: number; className?: string }) {
  return <span className={cx('wv-skeleton', className)} style={{ width, height }} aria-hidden="true" />;
}
