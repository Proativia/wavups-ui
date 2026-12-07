#!/usr/bin/env node
// Troca os imports da Kumo pela porta do design system em um produto:
//   '@cloudflare/kumo'  →  '@wavups/ui/kumo'
// Só o import raiz muda. '@cloudflare/kumo/styles' e '@cloudflare/kumo/primitives/*' ficam como estão.
//
// Uso (de dentro do repositório do design system):
//   node packages/ui/scripts/migrate-imports.mjs ../../crm/sell.ia            → só mostra o que mudaria
//   node packages/ui/scripts/migrate-imports.mjs ../../crm/sell.ia --write    → grava
// Opções: --dir src (pasta a varrer, padrão "src"), --revert (desfaz a troca).
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const target = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--dir');
if (!target) {
  console.error('Informe a pasta do produto. Ex.: node migrate-imports.mjs ../../crm/sell.ia [--write]');
  process.exit(1);
}

const root = path.resolve(target, opt('dir', 'src'));
if (!fs.existsSync(root)) {
  console.error(`Pasta não encontrada: ${root}`);
  process.exit(1);
}

const FROM = flag('revert') ? '@wavups/ui/kumo' : '@cloudflare/kumo';
const TO = flag('revert') ? '@cloudflare/kumo' : '@wavups/ui/kumo';
const escaped = FROM.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// from '...'  |  import('...')  |  require('...')  |  vi.mock('...'), sempre com a especificação inteira entre aspas
const pattern = new RegExp(`(['"])${escaped}\\1`, 'g');

const SKIP = new Set(['node_modules', '.next', 'dist', 'build', 'coverage', '.turbo']);
const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(tsx?|jsx?|mjs|cjs)$/.test(entry.name)) files.push(full);
  }
})(root);

let changedFiles = 0;
let changedImports = 0;
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  const count = (src.match(pattern) ?? []).length;
  if (!count) continue;
  changedFiles += 1;
  changedImports += count;
  if (flag('write')) fs.writeFileSync(file, src.replace(pattern, (_, q) => `${q}${TO}${q}`));
  if (flag('verbose')) console.log(`${path.relative(process.cwd(), file)}  (${count})`);
}

console.log(`${flag('write') ? 'Trocados' : 'Seriam trocados'}: ${changedImports} imports em ${changedFiles} arquivos (${FROM} → ${TO}).`);
if (!flag('write') && changedImports) console.log('Rode de novo com --write para gravar.');
