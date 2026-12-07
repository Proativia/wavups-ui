import { matches } from './text';

export interface ListOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
  /** Termos extras para a busca (e-mail, apelido). */
  keywords?: string;
}

export type ListRow<T extends ListOption> = { kind: 'group'; label: string } | { kind: 'option'; option: T; index: number };

/** Filtra pela busca (sem acento) e monta as linhas: cabeçalho de grupo antes da primeira opção de cada grupo. */
export function buildRows<T extends ListOption>(options: readonly T[], query: string): { rows: ListRow<T>[]; visible: T[] } {
  const visible = options.filter((o) => matches(query, o.label, o.description, o.keywords));
  const rows: ListRow<T>[] = [];
  let group: string | undefined;
  visible.forEach((option, index) => {
    if (option.group && option.group !== group) rows.push({ kind: 'group', label: option.group });
    group = option.group;
    rows.push({ kind: 'option', option, index });
  });
  return { rows, visible };
}

/** Próxima opção habilitada a partir de `from` no sentido `dir` (para no fim; não dá a volta). */
export function nextEnabled(options: readonly ListOption[], from: number, dir: 1 | -1): number {
  for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i]?.disabled) return i;
  return from;
}

export function firstEnabled(options: readonly ListOption[], fromEnd = false): number {
  const idx = fromEnd ? [...options.keys()].reverse() : [...options.keys()];
  return idx.find((i) => !options[i]?.disabled) ?? -1;
}

export interface Placement {
  side: 'top' | 'bottom';
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/** Onde abrir a lista: embaixo do campo; em cima se faltar espaço (menos de 240 px) e houver mais espaço acima. */
export function placePopover(
  anchor: { top: number; bottom: number; left: number; width: number },
  viewport: { width: number; height: number },
  { gap = 6, minWidth = 220, maxHeight = 320, margin = 8 } = {},
): Placement {
  const below = viewport.height - anchor.bottom - gap - margin;
  const above = anchor.top - gap - margin;
  const side = below < 240 && above > below ? 'top' : 'bottom';
  const width = Math.min(Math.max(anchor.width, minWidth), viewport.width - margin * 2);
  const left = Math.min(Math.max(anchor.left, margin), viewport.width - width - margin);
  const room = side === 'bottom' ? below : above;
  const mh = Math.max(120, Math.min(maxHeight, room));
  const top = side === 'bottom' ? anchor.bottom + gap : anchor.top - gap - mh;
  return { side, top, left, width, maxHeight: mh };
}
