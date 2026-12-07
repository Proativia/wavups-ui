import type { HTMLAttributes, ReactNode } from 'react';
import { SEA_LABEL, type SeaState } from '../lib/sea';
import { initials } from '../lib/text';
import { cx } from './brand';

/** Pequena onda do sinal: lisa no mar calmo, uma crista na marola, duas no mar agitado. */
export function WaveGlyph({ state }: { state: SeaState }) {
  const d =
    state === 'calm' ? 'M1 5 H13' : state === 'swell' ? 'M1 6 Q4 2 7 6 T13 6' : 'M1 6 Q2.5 1 4 6 T7 6 T10 6 T13 6';
  return (
    <svg viewBox="0 0 14 10" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface SeaChipProps extends HTMLAttributes<HTMLSpanElement> {
  state: SeaState;
  /** Texto do sinal. Padrão: "Mar calmo", "Marola", "Mar agitado". */
  children?: ReactNode;
}

/** Sinal do estado do mar, com contorno (Carta náutica). */
export function SeaChip({ state, children, className, ...rest }: SeaChipProps) {
  return (
    <span className={cx('wv-chip', className)} data-state={state} {...rest}>
      <WaveGlyph state={state} />
      {children ?? SEA_LABEL[state]}
    </span>
  );
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'product' | 'neutral' | 'ai';
  icon?: ReactNode;
}

/** Etiqueta de contorno (canal, origem, "IA"). */
export function Tag({ tone = 'product', icon, children, className, ...rest }: TagProps) {
  return (
    <span className={cx('wv-tag', className)} data-tone={tone} {...rest}>
      {icon}
      {children}
    </span>
  );
}

const AVATAR_TINTS = ['#E0E7FF', '#FCE7F3', '#DCFCE7', '#FEF3C7', '#E0F2FE', '#F3E8FF', '#FFE4E6', '#CCFBF1'];
const AVATAR_INKS = ['#3730A3', '#9D174D', '#166534', '#92400E', '#075985', '#6B21A8', '#9F1239', '#115E59'];

/** Cor estável por nome (a mesma pessoa tem sempre a mesma cor). */
export function avatarTone(name: string): { background: string; color: string } {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const i = h % AVATAR_TINTS.length;
  return { background: AVATAR_TINTS[i] ?? '#E0E7FF', color: AVATAR_INKS[i] ?? '#3730A3' };
}

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md';
  presence?: 'online' | 'away' | 'offline';
  className?: string;
}

export function Avatar({ name, src, size = 'md', presence, className }: AvatarProps) {
  return (
    <span
      className={cx('wv-avatar', className)}
      data-size={size === 'sm' ? 'sm' : undefined}
      data-presence={presence}
      style={src ? undefined : avatarTone(name)}
      title={name}
    >
      {src ? <img src={src} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : initials(name)}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="wv-kbd">{children}</kbd>;
}
