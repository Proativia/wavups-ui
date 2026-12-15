/** Preferências de experiência da pessoa (decisão do PO em 2026-12-07). Ficam no WavUps ID; o navegador guarda uma cópia. */
export type CelebrationLevel = 'all' | 'big' | 'none';

export interface ExperiencePrefs {
  /** Todas as comemorações, só as grandes (meta batida, marco) ou nenhuma. */
  celebrations: CelebrationLevel;
  /** Sons do mar nos avisos e nas comemorações (lib/sounds). Ligados por padrão. */
  sounds: boolean;
  /** Mar calmo: desliga todo movimento (o mesmo efeito de prefers-reduced-motion). */
  calmSea: boolean;
  /** Clima da época: no Natal (1º/12 a 6/1) os sons viram de Natal e cai neve no símbolo do menu. Ligado por padrão (PO, 14/12). */
  seasonal: boolean;
}

export const DEFAULT_PREFS: ExperiencePrefs = { celebrations: 'all', sounds: true, calmSea: false, seasonal: true };
export const PREFS_STORAGE_KEY = 'wv-prefs';

export function parsePrefs(raw: string | null | undefined): ExperiencePrefs {
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof ExperiencePrefs, unknown>>;
    return {
      celebrations: data.celebrations === 'big' || data.celebrations === 'none' || data.celebrations === 'all' ? data.celebrations : DEFAULT_PREFS.celebrations,
      sounds: typeof data.sounds === 'boolean' ? data.sounds : DEFAULT_PREFS.sounds,
      calmSea: typeof data.calmSea === 'boolean' ? data.calmSea : DEFAULT_PREFS.calmSea,
      seasonal: typeof data.seasonal === 'boolean' ? data.seasonal : DEFAULT_PREFS.seasonal,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export type CelebrationSize = 'small' | 'big';

/** Se a comemoração aparece. "Mar calmo" não esconde a comemoração: ela vira só o aviso, sem a onda. */
export function shouldCelebrate(prefs: ExperiencePrefs, size: CelebrationSize): boolean {
  if (prefs.celebrations === 'none') return false;
  if (prefs.celebrations === 'big') return size === 'big';
  return true;
}

/** A onda só passa pela tela com movimento liberado. */
export function showsWave(prefs: ExperiencePrefs, reducedMotion: boolean): boolean {
  return !prefs.calmSea && !reducedMotion;
}
