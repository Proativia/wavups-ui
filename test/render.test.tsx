import { writeFileSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AppSidebar,
  DayGrid,
  DayHeader,
  HeaderSearch,
  DayTimeline,
  EmptyState,
  FigureRow,
  GoalMeter,
  HourBars,
  PageHeader,
  QueueList,
  SectionCard,
  Select,
  SeaChip,
  TideBand,
  WaveLoader,
  OptionDot,
} from '../src';

/** O "Seu dia" do CRM montado só com os componentes do pacote (os mesmos dados da prévia aprovada). */
function SeuDia() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '264px minmax(0,1fr)', minHeight: '100vh' }}>
      <AppSidebar
        product="crm"
        account={{ name: 'Doce Lar Móveis', plan: 'Plano Equipe' }}
        onSearch={() => {}}
        currentId="dia"
        groups={[
          {
            id: 'main',
            items: [
              { id: 'dia', label: 'Seu dia', href: '/' },
              { id: 'conversas', label: 'Conversas', href: '/conversas', count: 12 },
              { id: 'tarefas', label: 'Tarefas', href: '/tarefas', count: 3 },
            ],
          },
          {
            id: 'vendas',
            label: 'Vendas',
            items: [
              { id: 'negocios', label: 'Negócios', href: '/negocios' },
              { id: 'contatos', label: 'Contatos', href: '/contatos' },
              { id: 'campanhas', label: 'Campanhas', href: '/campanhas' },
            ],
          },
          {
            id: 'fixados',
            label: 'Fixados',
            items: [
              { id: 'f1', label: 'Funil Lojas', href: '/funil/1', pinColor: '#8B5CF6' },
              { id: 'f2', label: 'Funil Atacado', href: '/funil/2', pinColor: '#F59E0B' },
            ],
          },
        ]}
        footer={[
          { id: 'cfg', label: 'Configurações', href: '/configuracoes' },
          { id: 'ajuda', label: 'Ajuda', href: '/ajuda' },
        ]}
        user={{ name: 'Ana Ribeiro', status: 'Disponível', presence: 'online' }}
      />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16, background: 'var(--wv-paper)' }}>
        <PageHeader title="Bom dia, Ana" subtitle="Domingo, 7 de dezembro" />
        <TideBand
          count={12}
          label="pessoas esperando resposta"
          detail="A mais antiga espera há 42 min. A IA respondeu 31 conversas hoje."
          aside={<HourBars label="Conversas por hora" summary="pico às 10h" hours={[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]} values={[6, 14, 19]} />}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 16 }}>
          <SectionCard title="Quem espera" count="12">
            <QueueList
              onOpen={() => {}}
              items={[
                { id: '1', name: 'Marina Lopes', preview: 'Consegue entregar até sexta?', waitingMinutes: 42 },
                { id: '2', name: 'Pedro Alves', preview: 'Mandei o comprovante agora', waitingMinutes: 18 },
                { id: '3', name: 'Carla Dias', preview: 'Tem na cor areia?', waitingMinutes: 4 },
              ]}
            />
          </SectionCard>
          <SectionCard title="Hoje">
            <DayTimeline
              now="10:12"
              entries={[
                { id: 'a', time: '09:00', title: 'Reunião de vendas', done: true },
                { id: 'b', time: '11:30', title: 'Ligar para Marina Lopes', detail: 'Proposta R$ 18.400' },
                { id: 'c', time: '15:00', title: 'Visita à loja do centro' },
              ]}
            />
          </SectionCard>
        </div>
        <SectionCard title="Dezembro">
          <FigureRow
            figures={[
              { id: 'v', label: 'Vendido', value: 'R$ 84.300', hint: '+12% sobre novembro' },
              { id: 'n', label: 'Negócios ganhos', value: '23' },
              { id: 't', label: 'Tempo de resposta', value: '6 min' },
              { id: 'c', label: 'Conversão', value: '18%' },
            ]}
          />
          <GoalMeter label="Meta de dezembro" progress={0.7} valueText="R$ 84.300 de R$ 120.000" hint="Faltam R$ 35.700 em 17 dias úteis." />
        </SectionCard>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 16, alignItems: 'start' }}>
          <SectionCard title="Sinais">
            <div style={{ display: 'flex', gap: 8, padding: 18 }}>
              <SeaChip state="calm" />
              <SeaChip state="swell" />
              <SeaChip state="rough" />
            </div>
            <div style={{ padding: '0 18px 18px' }}>
              <Select
                aria-label="Etapa"
                value="b"
                onValueChange={() => {}}
                options={[
                  { value: 'a', label: 'Primeiro contato', lead: <OptionDot color="#94A3B8" /> },
                  { value: 'b', label: 'Proposta enviada', lead: <OptionDot color="#8B5CF6" /> },
                ]}
              />
            </div>
          </SectionCard>
          <SectionCard title="Tarefas atrasadas">
            <EmptyState title="Nada atrasado" description="Tudo em dia. Novas tarefas aparecem aqui quando passarem do prazo." />
          </SectionCard>
          <SectionCard title="Carregando">
            <div style={{ display: 'grid', placeItems: 'center', padding: 24 }}>
              <WaveLoader />
            </div>
          </SectionCard>
        </div>
      </main>
    </div>
  );
}

describe('render no servidor', () => {
  const html = renderToStaticMarkup(<SeuDia />);

  it('monta o Seu dia inteiro sem erro, com a semântica esperada', () => {
    expect(html).toContain('aria-label="Menu principal"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('data-state="rough"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('role="meter"');
    expect(html).toContain('aria-valuenow="70"');
    // A linha do "agora" entra entre 09:00 e 11:30
    expect(html.indexOf('Agora, 10:12')).toBeGreaterThan(html.indexOf('09:00'));
    expect(html.indexOf('Agora, 10:12')).toBeLessThan(html.indexOf('11:30'));
    // Contagem zero não aparece; espera de 42 min é marola
    expect(html).toContain('data-level="swell"');
  });

  it('grava uma página de conferência visual quando WV_DEMO_OUT está definido', () => {
    const out = process.env.WV_DEMO_OUT;
    if (!out) return;
    const css = ['tokens.css', 'components.css', 'kumo-bridge.css', 'products/crm.css']
      .map((f) => readFileSync(new URL(`../css/${f}`, import.meta.url), 'utf8'))
      .join('\n');
    writeFileSync(
      out,
      `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/geist@1/dist/fonts/geist-sans/style.css"><style>${css}\nbody{margin:0;font-family:var(--wv-font);font-size:14px;color:var(--wv-ink)}</style></head><body>${html}</body></html>`,
    );
  });
});

describe('barra lateral recolhível', () => {
  const groups = [
    { id: 'dia', items: [{ id: 'msgs', label: 'Mensagens', href: '/m', count: 4, testId: 'sidebar-item-messages', countTestId: 'sidebar-unread-messages' }] },
    { id: 'pins', label: 'Fixados', items: [{ id: 'p1', label: 'Vendas B2B', href: '/p/1', pinColor: '#F59E0B' }] },
  ];

  it('aberta: botão de recolher, testids e contador com data-count', () => {
    const html = renderToStaticMarkup(
      <AppSidebar product="crm" account={{ name: 'Conta' }} groups={groups} currentId="msgs" onCollapsedChange={() => {}} homeHref="/" data-testid="account-sidebar" />,
    );
    expect(html).toContain('data-collapsible="true"');
    expect(html).not.toContain('data-collapsed');
    expect(html).toContain('data-testid="account-sidebar"');
    expect(html).toContain('data-testid="sidebar-item-messages"');
    expect(html).toContain('data-testid="sidebar-unread-messages"');
    expect(html).toContain('data-count="4"');
    expect(html).toContain('aria-label="Recolher o menu"');
    expect(html).toContain('data-testid="sidebar-logo"');
  });

  it('recolhida: trilho com o nome de cada item na dica', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" account={{ name: 'Conta' }} groups={groups} collapsed onCollapsedChange={() => {}} />);
    expect(html).toContain('data-collapsed="true"');
    expect(html).toContain('title="Mensagens"');
    expect(html).toContain('title="Vendas B2B"');
    expect(html).toContain('aria-label="Expandir o menu"');
  });

  it('sem onCollapsedChange continua como antes (sem largura própria nem botão)', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" account={{ name: 'Conta' }} groups={groups} />);
    expect(html).not.toContain('data-collapsible');
    expect(html).not.toContain('sidebar-toggle');
    expect(html).not.toContain('wv-sb-scrim');
  });
});

describe('item com sub-lista (1.5.2)', () => {
  const pipelines = {
    id: 'pipelines',
    label: 'Pipelines',
    href: '/pipelines',
    testId: 'sidebar-item-pipelines',
    subTestId: 'sidebar-sub-pipelines',
    allTestId: 'sidebar-sub-all-pipelines',
    emptyLabel: 'Nenhum pipeline ainda',
    children: [
      { id: 'pin:1', label: 'Vendas', href: '/pipelines/1', pinColor: '#F59E0B', testId: 'sidebar-pin-1' },
      { id: 'pin:2', label: 'Pós-venda', href: '/pipelines/2', pinColor: '#0EA5E9' },
    ],
  };
  const groups = [{ id: 'vendas', label: 'Vendas', items: [pipelines] }];

  it('fechado: botão com aria-expanded, sub-lista inerte e "Todos" no fim', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} currentId="leads" />);
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-testid="sidebar-item-pipelines"/);
    expect(html).toContain('data-testid="sidebar-sub-pipelines"');
    expect(html).toContain('inert=""');
    expect(html).toContain('data-testid="sidebar-pin-1"');
    expect(html).toMatch(/data-testid="sidebar-sub-all-pipelines"[^>]*>.*Todos/);
    expect(html.indexOf('Pós-venda')).toBeLessThan(html.indexOf('Todos'));
  });

  it('abre sozinho quando um sub-item está ativo e o destaque vai para ele', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} currentId="pin:1" />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).not.toContain('inert');
    const link = html.match(/<a[^>]*href="\/pipelines\/1"[^>]*>/)?.[0] ?? '';
    expect(link).toContain('aria-current="page"');
    expect(html).not.toContain('data-sb-current');
  });

  it('na lista ("Todos") também abre e marca o "Todos"', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} currentId="pipelines" />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toMatch(/aria-current="page"[^>]*data-testid="sidebar-sub-all-pipelines"/);
  });

  it('fechado com o item ativo dentro: o destaque fica no pai', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={[{ id: 'v', items: [{ ...pipelines, defaultOpen: false }] }]} currentId="pin:1" />);
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-sb-current=""/);
  });

  it('sem sub-itens mostra o texto de vazio', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={[{ id: 'v', items: [{ ...pipelines, children: [] }] }]} />);
    expect(html).toContain('Nenhum pipeline ainda');
  });

  it('recolhida: volta a ser o link da lista', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} collapsed onCollapsedChange={() => {}} />);
    expect(html).not.toMatch(/<button[^>]*data-testid="sidebar-item-pipelines"/);
    const link = html.match(/<a[^>]*href="\/pipelines"[^>]*>/)?.[0] ?? '';
    expect(link).toContain('title="Pipelines"');
    expect(link).toContain('data-testid="sidebar-item-pipelines"');
    expect(html).not.toContain('sidebar-sub-pipelines');
  });
});

describe('padrão da casca (1.3.0)', () => {
  const groups = [{ id: 'dia', items: [{ id: 'dia', label: 'Seu dia', href: '/' }] }];

  it('sem conta, sem busca e sem pessoa: só a marca, os apps, o menu e o rodapé', () => {
    const html = renderToStaticMarkup(
      <AppSidebar product="mail" groups={groups} appSwitcher={<button data-testid="apps">apps</button>} footer={[{ id: 'settings', label: 'Configurações', href: '/s' }, { id: 'help', label: 'Ajuda', href: '/h' }]} />,
    );
    expect(html).not.toContain('wv-sb__account');
    expect(html).not.toContain('wv-sb__search');
    expect(html).not.toContain('wv-sb__user');
    expect(html).toContain('data-testid="apps"');
    expect(html.indexOf('Configurações')).toBeLessThan(html.indexOf('Ajuda'));
  });

  it('recolhida: os apps continuam ao lado da marca', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} collapsed onCollapsedChange={() => {}} appSwitcher={<button data-testid="apps">apps</button>} />);
    expect(html).toContain('data-testid="apps"');
  });

  it('DayHeader: saudação com o primeiro nome e a data', () => {
    const html = renderToStaticMarkup(<DayHeader name="João Pedro Souza" detail="Espaço VIP" />);
    expect(html).toMatch(/(Boa madrugada|Bom dia|Boa tarde|Boa noite), João</);
    expect(html).toContain('data-testid="day-greeting"');
    expect(html).toContain(' · Espaço VIP');
  });

  it('DayGrid e HeaderSearch', () => {
    const grid = renderToStaticMarkup(<DayGrid main={<section>fila</section>} aside={<section>hoje</section>} data-testid="grid" />);
    expect(grid).toContain('class="wv-day"');
    expect(grid).toContain('wv-day__main');
    expect(grid).toContain('wv-day__aside');
    const search = renderToStaticMarkup(<HeaderSearch placeholder="Buscar e-mails" onOpen={() => {}} data-testid="header-search" />);
    expect(search).toContain('Buscar e-mails');
    expect(search).toContain('data-testid="header-search"');
  });
});

describe('ajustes da 1.4.0', () => {
  it('cartões dentro do DayGrid rolam com a barra fina; fora dele, não', () => {
    const inGrid = renderToStaticMarkup(<DayGrid main={<SectionCard title="Quem espera">fila</SectionCard>} aside={<SectionCard title="Hoje">dia</SectionCard>} />);
    expect(inGrid.match(/wv-card__body/g)?.length).toBe(2);
    const alone = renderToStaticMarkup(<SectionCard title="Meta">meta</SectionCard>);
    expect(alone).not.toContain('wv-card__body');
  });
  it('menu lateral rola com a barra fina', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={[{ id: 'dia', items: [{ id: 'dia', label: 'Seu dia', href: '/' }] }]} />);
    expect(html).toContain('wv-sb__scroll');
  });
  it('DayHeader sem nome ainda: saudação com o espaço do nome pulsando, nunca sozinha', () => {
    const html = renderToStaticMarkup(<DayHeader name={undefined} />);
    expect(html).toContain('data-loading="true"');
    expect(html).toContain('wv-ph__name-loading');
  });
});

describe('rolagem encadeada (1.4.1)', () => {
  it('a área de rolagem não prende a roda do mouse: no fim, a página continua rolando', () => {
    const css = readFileSync(new URL('../css/components.css', import.meta.url), 'utf8');
    const rule = css.match(/\.wv-scroll__viewport \{[^}]*\}/)?.[0] ?? '';
    expect(rule).toContain('overscroll-behavior: auto');
    expect(rule).not.toContain('contain');
  });
});

describe('item de produto com sub-lista (1.7.0: Marketing, Finance e Mail no CRM)', () => {
  const mail = {
    id: 'mail',
    label: 'Mail',
    href: '/mail',
    testId: 'sidebar-item-mail',
    showAll: false,
    children: [
      { id: 'mail:home', label: 'Seu dia', href: '/mail' },
      { id: 'mail:inbox', label: 'Entrada', href: '/mail/mail/inbox', count: 3 },
      { id: 'mail:sent', label: 'Enviados', href: '/mail/mail/sent', section: 'Pastas' },
      { id: 'mail:trash', label: 'Lixeira', href: '/mail/mail/trash', section: 'Pastas' },
      { id: 'mail:library', label: 'Anexos', href: '/mail/library', section: 'Organizar' },
    ],
  };
  const groups = [{ id: 'wavups', label: 'WavUps', items: [mail] }];

  it('sem o "Todos" e com o título de cada seção uma vez, antes do primeiro item dela', () => {
    const html = renderToStaticMarkup(<AppSidebar product="crm" groups={groups} currentId="mail:inbox" />);
    expect(html).not.toContain('Todos');
    expect(html.match(/wv-sb__subsection/g)).toHaveLength(2);
    expect(html.indexOf('Entrada')).toBeLessThan(html.indexOf('>Pastas<'));
    expect(html.indexOf('>Pastas<')).toBeLessThan(html.indexOf('Enviados'));
    expect(html.indexOf('Lixeira')).toBeLessThan(html.indexOf('>Organizar<'));
  });

  it('aberto ou fechado pelo produto (open), mesmo com o item ativo dentro', () => {
    const closed = renderToStaticMarkup(<AppSidebar product="crm" groups={[{ id: 'w', items: [{ ...mail, open: false }] }]} currentId="mail:inbox" />);
    expect(closed).toMatch(/<button[^>]*aria-expanded="false"[^>]*data-sb-current=""/);
    const open = renderToStaticMarkup(<AppSidebar product="crm" groups={[{ id: 'w', items: [{ ...mail, open: true }] }]} currentId="leads" />);
    expect(open).toContain('aria-expanded="true"');
  });
});

