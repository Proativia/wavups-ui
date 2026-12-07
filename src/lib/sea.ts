import { SEA_STATES } from '../generated/brand';

export type SeaState = 'calm' | 'swell' | 'rough';

export interface SeaThresholds {
  /** Até quantas pendências ainda é marola (acima disso, mar agitado). Padrão do brand.json: 8. */
  swellMax?: number;
}

/** O estado do mar a partir do número de pendências: zero é mar calmo. */
export function seaState(count: number, { swellMax = SEA_STATES.swell.max as number }: SeaThresholds = {}): SeaState {
  if (!Number.isFinite(count) || count <= 0) return 'calm';
  return count <= swellMax ? 'swell' : 'rough';
}

export const SEA_LABEL: Record<SeaState, string> = {
  calm: SEA_STATES.calm.label,
  swell: SEA_STATES.swell.label,
  rough: SEA_STATES.rough.label,
};

/** Quanto tempo de espera já pede atenção: até `swellAfter` normal, depois marola, depois de `roughAfter` agitado. */
export function waitLevel(minutes: number, { swellAfter = 15, roughAfter = 60 } = {}): SeaState {
  if (minutes >= roughAfter) return 'rough';
  if (minutes >= swellAfter) return 'swell';
  return 'calm';
}

/** "agora", "8 min", "1 h 05", "2 dias". */
export function formatWait(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 1) return 'agora';
  if (m < 60) return `${m} min`;
  if (m < 60 * 24) {
    const h = Math.floor(m / 60);
    const rest = m % 60;
    return rest ? `${h} h ${String(rest).padStart(2, '0')}` : `${h} h`;
  }
  const d = Math.floor(m / (60 * 24));
  return d === 1 ? '1 dia' : `${d} dias`;
}

export interface RulerTick {
  value: number;
  x: number;
  major: boolean;
  label?: string;
}

export interface RulerZone {
  state: SeaState;
  label: string;
  x1: number;
  x2: number;
}

export interface RulerModel {
  ticks: RulerTick[];
  zones: RulerZone[];
  marker: { x: number; value: number; clamped: boolean };
}

/** Geometria da régua de sondagem: escala 0..max, zonas do mar e o marcador do valor atual. */
export interface RulerOptions {
  max?: number;
  swellMax?: number;
  padLeft?: number;
  padRight?: number;
}

export function rulerModel(
  value: number,
  width: number,
  { max = 20, swellMax = SEA_STATES.swell.max, padLeft = 8, padRight = 22 }: RulerOptions = {},
): RulerModel {
  const usable = Math.max(1, width - padLeft - padRight);
  const x = (v: number) => padLeft + (Math.min(Math.max(v, 0), max) / max) * usable;
  const ticks: RulerTick[] = [];
  for (let v = 0; v <= max; v += 1) {
    const major = v % 5 === 0;
    ticks.push({ value: v, x: x(v), major, ...(major ? { label: v === max ? `${max}+` : String(v) } : {}) });
  }
  // Faixas da régua: calmo de 0 a 1, marola de 1 a swellMax + 1, agitado dali até o fim (como na prévia aprovada)
  const zones: RulerZone[] = [
    { state: 'calm', label: 'Calmo', x1: x(0), x2: x(1) },
    { state: 'swell', label: 'Marola', x1: x(1), x2: x(swellMax + 1) },
    { state: 'rough', label: 'Agitado', x1: x(swellMax + 1), x2: x(max) },
  ];
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  return { ticks, zones, marker: { x: x(safe), value: safe, clamped: safe > max } };
}

/** Alturas das barras por hora (0..1), com as horas futuras marcadas. */
export function hourBars(values: number[], nowIndex: number): { height: number; now: boolean; future: boolean }[] {
  const peak = Math.max(1, ...values.filter((_, i) => i <= nowIndex));
  return values.map((v, i) => ({
    height: i > nowIndex ? 0 : Math.max(0, v) / peak,
    now: i === nowIndex,
    future: i > nowIndex,
  }));
}
