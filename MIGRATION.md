# Migração da Kumo para @wavups/ui

A troca acontece em **4 passos pequenos**, cada um vai para produção sozinho e pode ser desfeito sem perda. Nenhum
passo exige reescrever telas de uma vez: os produtos têm hoje cerca de 1.250 imports da Kumo (CRM 681, Coworking
265, Finance 209, Mail 98).

| Passo | O que muda para quem usa | Esforço por produto |
|---|---|---|
| 1. Instalar e vestir | O produto inteiro já fica com a cara da Carta náutica | Pequeno: 1 dependência, 3 linhas de CSS, 1 troca no layout |
| 2. Trocar a porta | Nada visível | Um comando (`migrate-imports --write`) |
| 3. Experiência | O "Seu dia", a barra lateral nova, o select, as comemorações | Tela a tela, com tarefa própria |
| 4. Substituir a Kumo | Nada visível | No design system, componente a componente |

## 1. Instalar e vestir (sem mudar nenhuma tela)

**Dependência.** Veja "Como o pacote chega aos produtos" no fim deste arquivo. No `next.config`:

```ts
transpilePackages: ['@wavups/ui'],
```

**CSS** (`src/app/globals.css`), logo depois da Kumo. Os componentes usam classes próprias (`wv-*`), então não
precisa de `@source` para o pacote:

```css
@import "tailwindcss";
@import "@cloudflare/kumo/styles";
@import "@wavups/ui/css/index.css";
@import "@wavups/ui/css/products/crm.css";   /* mail.css, finance.css, coworking.css, beauty.css, partners.css */
```

Depois **apague do globals.css** o que a ponte passa a fazer:

- as cores da marca em `:root` (`--color-kumo-brand`, `--color-kumo-brand-hover`, `--text-color-kumo-brand`,
  `--text-color-kumo-link`);
- o bloco da onda dos botões (`--wv-wave-*`, o seletor `:is(button, a).group.select-none.items-center...` e o
  `@keyframes wv-wave-flow`).

**Avisos.** No layout raiz, troque o `Toaster` do sonner:

```tsx
import { ExperienceProvider, WaveToaster } from '@wavups/ui';

<ExperienceProvider onAdjust={() => router.push('/configuracoes/experiencia')}>
  {children}
  <WaveToaster />
</ExperienceProvider>
```

Todos os `toast()`, `toast.success()` e `toast.error()` que já existem passam a sair no aviso escuro com a crista
na cor do produto. Nada mais muda.

**Conferir:** botões (primário, secundário, perigo, desabilitado), um formulário com erro, uma tabela, um diálogo,
um aviso, e o produto com o Mar calmo ligado (`<html data-calm-sea>`).

## 2. Trocar a porta (um comando)

Os imports passam de `@cloudflare/kumo` para `@wavups/ui/kumo`, que hoje reexporta a Kumo sem mudança:

```bash
# na raiz do design system; primeiro só mostra o que mudaria
node packages/ui/scripts/migrate-imports.mjs ../../crm/sell.ia
node packages/ui/scripts/migrate-imports.mjs ../../crm/sell.ia --write
# desfazer: --revert --write
```

Só o import raiz muda; `@cloudflare/kumo/styles` e `@cloudflare/kumo/primitives/*` ficam como estão. Depois:
`tsc`, lint e testes de unidade do produto. A Kumo continua instalada no produto (ela é peerDependency do pacote).

Para quem escreve código novo: importe de `@wavups/ui/kumo`, nunca de `@cloudflare/kumo`. Vale pôr isso na regra de
lint do produto (`no-restricted-imports`).

## 3. Experiência (tela a tela)

Componentes com API própria entram direto nas telas, com tarefa e revisão do PO:

- **Seu dia** (página inicial de cada produto): `PageHeader`, `TideBand` com `HourBars`, `QueueList`, `DayTimeline`,
  `FigureRow`, `GoalMeter`, `EmptyState`. O plano de dados por produto está na tarefa do CRM
  "[Ecossistema] Seu dia e menu organizado".
- **Barra lateral**: `AppSidebar` no lugar do menu atual. Passe o `Link` do Next em `link` e os contadores só onde há
  ação esperando (conversas, tarefas atrasadas, faturas vencidas). Zero não aparece.
  Desde a 1.2.0: `collapsed` + `onCollapsedChange` (trilho de ícones no desktop, 248/64px), `mobileOpen` +
  `onMobileOpenChange` (gaveta até 767px; o botão de menu fica no cabeçalho do produto), `homeHref`, `accountSlot` e
  `userSlot` (seletor de contas e menu do usuário do produto), `testId`/`countTestId` por item e o contador que pula quando sobe.
- **Padrão da casca (desde a 1.3.0, igual em todos os produtos)**:
  - Menu lateral: a marca com o menu de apps ao lado (também com o menu recolhido), o menu e, no rodapé,
    Configurações, Ajuda (logo abaixo) e Recolher menu. Sem conta, sem busca e sem a pessoa: não passe `account`,
    `accountSlot`, `onSearch`, `user` nem `userSlot` (ficaram obsoletos).
  - Cabeçalho: à esquerda, o botão do menu no celular e a conta com a troca de conta; no centro, a busca
    (`HeaderSearch`, se o produto tem busca); à direita, as ações do produto e, por último, a pessoa (avatar com o menu).
    Ajuda e apps não ficam no cabeçalho; ações de criar (como "Escrever") ficam na tela, não no cabeçalho.
  - O item da página inicial se chama sempre "Seu dia".
- **Seu dia (desde a 1.3.0)**: o título é sempre `DayHeader` ("Bom dia, João", com boa madrugada, bom dia, boa
  tarde e boa noite, e a data por extenso embaixo). A fila e os cartões do dia entram em
  `<DayGrid main={fila} aside={<>hoje, meta</>} />`: a direita fecha a mesma altura da esquerda e a fila rola por dentro.
  `greetingFor`, `greetingTitle`, `firstNameOf` e `dayLabel` servem a quem precisar da saudação fora do título.
  Desde a 1.4.0: a grade tem altura limitada e os cartões dela rolam por dentro com a barra fina (`ScrollArea`); o
  primeiro cartão da direita (Hoje) ocupa o que sobra e o último (Meta) fica do tamanho do conteúdo. `DayHeader` com
  `name={undefined}` mostra o espaço do nome pulsando: passe o nome assim que tiver (nunca só "Bom dia").
- **Rolagem (desde a 1.4.0)**: `ScrollArea` do pacote no lugar da barra nativa (menu lateral e cartões do Seu dia já
  usam); `SectionCard scroll` faz o corpo de qualquer cartão rolar assim, se o pai limitar a altura.
- **Select**: o `Select` do pacote no lugar do `Select` da Kumo, a começar pelos de etapa, responsável e funil.
  Dentro de um diálogo que prende o foco, passe `portalContainer` com o elemento do diálogo.
- **Comemorações**: `const celebrate = useCelebrate()` nos momentos certos (negócio ganho, fatura paga, fila zerada,
  meta batida com `size: 'big'`). Em Configurações, uma página Experiência com `<ExperiencePreferences />`.
- **Sons**: troque os sons atuais pelos do mar com `const play = useSound()`, que respeita a preferência "Sons".
  No CRM: a notificação em tempo real toca `play(soundForNotification(n.type))` no lugar do bipe e do
  `happy-bells-notification.wav`; mensagem chegando na conversa aberta é `play('message', { volume: 0.6 })`; enviar é
  `play('sent')`; o assistente usa `aiAsk` e `aiReply`; a ligação usa `startRingtone()` e chama o retorno para parar.
  Fila zerada toca `calm`. Comemorações já tocam sozinhas (`win` nas pequenas, `goal` nas grandes).
  Regra do PO: cada som é só a coisa em si (água, bicho, sino, vento, buzina); nunca notas musicais por cima.
- **Telas vazias e erro**: `EmptyState` e `ErrorState` no lugar dos vazios atuais. Nunca "Nenhum dado".

## 4. Substituir a Kumo (dentro do design system)

Em `src/kumo/index.ts`, um componente feito por nós com a **mesma API** da Kumo é exportado pelo nome e vence o
`export *`. Todas as telas de todos os produtos trocam juntas, sem mudar nenhum import:

```ts
export * from '@cloudflare/kumo';
export { Badge } from '../components/kumo/badge';   // a versão própria passa a valer em todo lugar
```

Ordem sugerida, pelo uso no CRM: Badge (92), Banner (31), Loader (14), Switch (48), Checkbox (24), Radio (10),
Input (110), Textarea (38), Tabs (33), Tooltip (10), Popover (18), DropdownMenu (34), Dialog (21), Table (34),
Button e LinkButton (415). Cada um precisa de testes de unidade e de uma conferência visual nos quatro produtos
antes de sair. Quando o último sair, a Kumo sai das dependências.

## Como o pacote chega aos produtos

A fonte fica aqui, em `packages/ui` (repositório privado). Cada versão é publicada no repositório **público**
[Proativia/wavups-ui](https://github.com/Proativia/wavups-ui), que tem só o pacote, com uma release contendo o
`.tgz`. O produto instala pelo link da release, com versão fixa:

```json
"@wavups/ui": "https://github.com/Proativia/wavups-ui/releases/download/v1.5.0/wavups-ui-1.5.0.tgz"
```

Sem token, sem git na imagem do build e sem conta no npm: o `npm ci` do Cloud Build baixa o arquivo direto, e o
`package-lock.json` guarda a assinatura dele. Atualizar é trocar o número da versão no link e rodar `npm install`.

**Publicar uma versão nova** (daqui, na main):

1. Suba a versão em `packages/ui/package.json` seguindo semver: correção muda o último número, componente ou opção
   nova muda o do meio, mudança que quebra tela muda o primeiro. Faça o merge.
2. `node scripts/release-ui.mjs` confere e mostra o que faria; `node scripts/release-ui.mjs --publish` publica.

O repositório público tem só CSS, componentes e cores que já aparecem nos sites. O manual da marca, os modelos e
as instruções para agentes continuam privados.
