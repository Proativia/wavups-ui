# @wavups/ui: Carta náutica

O design system das plataformas WavUps (CRM, Mail, Finance, Coworking). O estilo é a **Carta náutica**, escolhida
pelo PO em 2026-12-07: estrutura reta e precisa, como uma carta de navegação, que passa organização e credibilidade.

- Contornos de 1px no lugar de sombra, raio de 8px nos controles e 10px nos cartões.
- O único elemento redondo é o **botão em pílula com a onda líquida**: a assinatura da marca.
- A cor do produto (a "corrente") entra só no primário, nos estados ativos, no marcador da régua e nas comemorações.
- Fonte Geist. Números com dígitos de mesma largura.
- Mar calmo e `prefers-reduced-motion` desligam todo movimento.

A prévia aprovada está no artifact da análise de experiência (`analises/estilos.html`).

## O que tem

| Camada | Import | Para quê |
|---|---|---|
| Tokens | `@wavups/ui/css/tokens.css` | Papel, tintas, linhas, raios e estados do mar (`--wv-*`) |
| Corrente do produto | `@wavups/ui/css/products/<crm\|mail\|finance\|coworking\|beauty\|partners>.css` | `--wv-c`, `--wv-ci`, `--wv-ch`, `--wv-cl`, `--wv-c-paper/mist/strong` |
| Ponte da Kumo | `@wavups/ui/css/kumo-bridge.css` | Veste **todos** os componentes Kumo com a Carta náutica, sem mudar código |
| Componentes | `@wavups/ui/css/components.css` + `@wavups/ui` | Os componentes de experiência (abaixo) |
| Porta da Kumo | `@wavups/ui/kumo` | Reexporta a Kumo; é por onde ela vai sendo substituída aos poucos |

`@wavups/ui/css/index.css` importa tokens, componentes e ponte de uma vez.

### Componentes

| Componente | O que é |
|---|---|
| `AppSidebar` | A barra lateral organizada: conta, "Buscar ou ir para" (Ctrl K), o essencial do dia, grupos, fixados, rodapé com a pessoa e destaque que desliza. Itens com sub-lista (`children`): os fixados (Pipelines, Projetos) terminam em "Todos"; um produto inteiro dentro de outro (1.7.0: Marketing, Finance e Mail no CRM) usa `showAll: false`, sub-itens com `section` (título de seção) e abre e fecha pelo produto (`open` no item + `onItemToggle`) |
| `PageHeader`, `SectionCard` | Cabeçalho de página e cartão de seção com contorno |
| `TideBand` | A maré do dia: sinal do mar, o número que importa, a próxima ação, movimento por hora e a régua |
| `SoundingRuler`, `HourBars` | A régua de sondagem (0 a 20+, Calmo, Marola, Agitado) e as barras por hora |
| `QueueList` | Quem espera, mais antigo primeiro, com ações no hover e no foco e navegação por setas |
| `DayTimeline` | O que está marcado para hoje, com a linha tracejada do agora |
| `FigureRow`, `GoalMeter` | Números do período em linha regrada e o tubo da meta |
| `SeaChip`, `Tag`, `Avatar`, `Kbd` | Sinais e etiquetas de contorno |
| `Select`, `OptionDot` | Select com lista própria: grupos, descrição, bolinha/avatar, busca sem acento, teclado completo |
| `EmptyState`, `ErrorState`, `WaveLoader`, `Skeleton` | A baía calma nas telas vazias, erro honesto, carregando com ondas |
| `ExperienceProvider`, `useCelebrate`, `ExperiencePreferences` | Comemorações na cor do produto, com "Desativar comemorações" em todo aviso e o painel de Configurações > Experiência (todas, só as grandes, nenhuma, sons, Mar calmo) |
| `useSound`, `playSound`, `startRingtone`, `soundForNotification` | Os 13 sons do mar aprovados pelo PO (golfinho, bolhas, gaivota, sino do navio, brisa, farol, maré cheia, buzina, sonar...), sintetizados na hora, sem arquivo. Nunca notas musicais por cima |
| `ExperienceProvider seasonal`, `SeasonalMark`, `isChristmasSeason` | Clima de fim de ano (1.7.0): de 1º/12 a 6/1 os 13 sons viram de Natal (guizos do trenó, "Jingle Bells", "Noite Feliz", "Carol of the Bells"; aqui há notas, é o que soa Natal), o símbolo do menu ganha neve e a meta batida fecha com o "ho ho ho" (`christmasVoiceUrl`, arquivo do produto). Só nos produtos que passam `seasonal`; a pessoa desliga em Configurações > Experiência (preferência `seasonal`, salva no ID) |
| `WaveToaster` | O `<Toaster />` do sonner com a cara da Carta náutica: todos os `toast()` que já existem mudam sozinhos |
| `ProductMark`, `Lockup` | Os símbolos reais da marca |

Funções puras exportadas (com testes): `seaState`, `waitLevel`, `formatWait`, `rulerModel`, `hourBars`, `norm`, `matches`, `initials`, `parsePrefs`, `shouldCelebrate`, `soundForNotification`.

## Comandos

```bash
npm install          # dentro de packages/ui
npm run typecheck    # tsc
npm test             # vitest (lógica + render no servidor)
```

O que é gerado vem de `tokens/brand.json` (bloco `platform` e cores dos produtos): rode `npm run build:ui` na raiz do
repositório depois de mudar o brand.json. Não edite `css/tokens.css`, `css/products/*.css` nem `src/generated/`.

Para conferir o visual sem um produto: `WV_DEMO_OUT=/caminho/seu-dia.html npx vitest run test/render.test.tsx`
grava um "Seu dia" completo montado com os componentes.

## Instalar num produto

```json
"@wavups/ui": "https://github.com/Proativia/wavups-ui/releases/download/v1.5.3/wavups-ui-1.5.3.tgz"
```

As versões estão nas [releases](https://github.com/Proativia/wavups-ui/releases). Este repositório público é um
espelho: a fonte e as mudanças ficam no design system da WavUps.

Adoção e migração da Kumo: [MIGRATION.md](MIGRATION.md).
