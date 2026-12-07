/** Normaliza para busca: minúsculas e sem acento ("Negociação" casa com "negociacao"). */
export function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function matches(query: string, ...fields: (string | undefined)[]): boolean {
  const q = norm(query);
  if (!q) return true;
  return fields.some((f) => f !== undefined && norm(f).includes(q));
}

/** Iniciais para avatar: "Ana Ribeiro" → "AR", "joão" → "JO". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '')[0] ?? ''}${(parts[parts.length - 1] ?? '')[0] ?? ''}`.toUpperCase();
}

/** Busca por digitação (type-ahead): a próxima opção, depois da atual, cujo rótulo começa com o que foi digitado. */
export function typeahead(labels: string[], typed: string, from: number): number {
  const q = norm(typed);
  if (!q || labels.length === 0) return -1;
  for (let step = 1; step <= labels.length; step += 1) {
    const i = (from + step) % labels.length;
    if (norm(labels[i] ?? '').startsWith(q)) return i;
  }
  return -1;
}
