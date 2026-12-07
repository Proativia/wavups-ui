/** Curvas de profundidade (isóbatas) da carta náutica: `n` anéis irregulares ao redor de (cx, cy). */
export function contourPaths(cx: number, cy: number, n: number, squash = 0.62): string[] {
  const paths: string[] = [];
  for (let r = 22; r < 22 + n * 24; r += 24) {
    let d = '';
    for (let i = 0; i <= 60; i += 1) {
      const a = (i / 60) * Math.PI * 2;
      const rr = r * (1 + 0.1 * Math.sin(3 * a + r / 50) + 0.05 * Math.sin(5 * a - r / 30));
      d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * squash * Math.sin(a)).toFixed(1)}`;
    }
    paths.push(`${d}Z`);
  }
  return paths;
}

/** Faixa de onda preenchida: linha d'água em `y`, amplitude `amp`, comprimento `len`, largura `w`, altura `h`. */
export function wavePath(y: number, amp: number, len: number, w: number, h: number): string {
  let d = `M0 ${y}`;
  for (let x = 0; x < w; x += len) d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  return `${d} V${h} H0Z`;
}
