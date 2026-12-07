/**
 * @wavups/ui/kumo: a porta de troca da Kumo.
 *
 * Hoje reexporta tudo de "@cloudflare/kumo" sem mudança (o visual Carta náutica vem do css/kumo-bridge.css).
 * Os produtos importam daqui em vez de "@cloudflare/kumo" (o script migrate-imports faz a troca). Quando um
 * componente ganhar versão própria com a MESMA API, ele é exportado aqui pelo nome e passa a valer em todas as
 * telas de uma vez, sem mexer nos produtos: uma exportação com nome vence o `export *`.
 *
 * Componentes com API diferente (o nosso Select, por exemplo) NÃO entram aqui: ficam em "@wavups/ui" e a troca
 * é tela a tela.
 */
export * from '@cloudflare/kumo';
