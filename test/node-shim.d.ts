// O pacote não depende de @types/node; só o teste de demonstração usa estas duas coisas do Node.
declare module 'node:fs' {
  export function readFileSync(path: string | URL, encoding: 'utf8'): string;
  export function writeFileSync(path: string | URL, data: string): void;
}
declare const process: { env: Record<string, string | undefined> };
