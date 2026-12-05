# PDV & Estoque Inteligente

> **Aplicação online:** [https://mvneves-dev.github.io/pdv-estoque-inteligente/](https://mvneves-dev.github.io/pdv-estoque-inteligente/)

Aplicação local de frente de caixa, controle transacional de estoque e análise de Curva ABC para operações de varejo.

[![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/) [![Lucide React](https://img.shields.io/badge/Lucide_React-icons-F56565)](https://lucide.dev/) [![Recharts](https://img.shields.io/badge/Recharts-3.11.3-22A699)](https://recharts.org/) [![MIT](https://img.shields.io/badge/license-MIT-15803D)](LICENSE)

## Problema e solução

Em uma operação de balcão, uma venda não pode ser concluída se o saldo já foi consumido por outra alteração. Ao mesmo tempo, ajustes e estornos precisam permanecer auditáveis, e a equipe precisa identificar quais produtos concentram o faturamento antes de definir reposições.

O aplicativo reúne caixa, catálogo, movimentações, histórico e Curva ABC em uma interface local-first. O motor de domínio valida o saldo antes de gerar uma transição de venda, registra a saída de cada item e mantém estornos como eventos rastreáveis. O relatório Pareto considera somente vendas concluídas.

## Arquitetura e decisões técnicas

- **Local-first:** o estado completo é armazenado em `localStorage` sob `app:pdv-estoque-inteligente:`. Alterações de outras abas são recebidas por `StorageEvent`; backup JSON permite mover e restaurar o estado. A chave da API é omitida do arquivo de backup.
- **Motor transacional puro:** `lib/estoque.ts` recebe um snapshot, valida cada linha e o total consolidado por produto, calcula os valores e devolve o novo estado. A UI persiste o resultado completo após a operação.
- **Auditoria sem exclusão destrutiva:** entradas, saídas de venda, perdas, ajustes e estornos são movimentações com saldo anterior e resultante. Um estorno altera o status original, registra motivo e data, recompõe as unidades e grava novos eventos.
- **Curva ABC determinística:** o cálculo distribui o desconto proporcionalmente entre os itens, exclui vendas estornadas, ordena o faturamento e calcula participação e percentual acumulado.
- **Impressão de cupom:** o recibo é HTML com texto selecionável. `@media print` oculta o restante do aplicativo e prepara a saída em 80 mm.
- **IA opcional:** o adaptador usa Chat Completions compatível com OpenAI, Groq, OpenRouter e Ollama. O diagnóstico envia somente dados agregados do relatório e dos alertas de saldo.

```mermaid
flowchart LR
  Screens[Telas de caixa, estoque e relatórios] --> Domain[Motor de estoque e Curva ABC]
  Domain --> State[Estado imutável da operação]
  State --> Storage[(localStorage)]
  Storage -->|StorageEvent| Tabs[Outras abas abertas]
  State --> Receipt[Recibo HTML]
  Receipt --> Print[Impressão em 80 mm]
  Domain --> Aggregate[Resumo agregado de compras]
  Aggregate --> OptionalAI[Adaptador de IA opcional]
```

## Funcionalidades principais

| Módulo | Recursos e regras de negócio |
|---|---|
| Frente de Caixa | Busca por nome, SKU e código de barras; filtros por categoria; atalhos F2, F8 e Esc; desconto em valor ou percentual; quatro formas de pagamento; cálculo de troco; bloqueio de venda acima do saldo; recibo imprimível. |
| Estoque | Cadastro e edição de produtos, unicidade de SKU e EAN, ativação/inativação, alertas de mínimo e zero, entradas, ajustes e perdas com motivo obrigatório. |
| Movimentações | Auditoria de data, tipo, quantidade, saldo anterior e saldo após a movimentação. |
| Histórico de vendas | Filtros por período, pagamento e status; faturamento líquido, lucro bruto estimado e ticket médio; consulta/impressão e estorno com reposição; CSV. |
| Relatório ABC | Classes A/B/C, participação individual e acumulada, prioridade de reposição, gráfico combinado e CSV compatível com Excel em português. |
| Dados locais | Salvamento automático, sincronização entre abas, backup JSON validado e restauração dos dados de demonstração. |
| Diagnóstico opcional | Teste de conexão e análise de compras via endpoint compatível; sem chave, o aplicativo orienta a configuração. |

O primeiro acesso carrega uma massa de demonstração reproduzível com 16 produtos, 12 vendas e movimentações correspondentes. Os dados servem para explorar os fluxos e não representam registros de uma loja real.

## Stack tecnológica

| Tecnologia | Papel | Justificativa |
|---|---|---|
| React 18 | Interface | Componentes separados por módulo e estado reativo. |
| TypeScript 5.6 | Domínio e UI | Contratos estritos para vendas, produtos e movimentações. |
| Vite 6 | Servidor e build | Desenvolvimento local e empacotamento da aplicação. |
| Tailwind CSS 3.4 | Base de estilos | Diretivas de base e suporte ao sistema visual definido em CSS. |
| Lucide React | Ícones | Ícones vetoriais consistentes na interface operacional. |
| Recharts 3.11 | Gráfico ABC | Barras de faturamento e linha de participação acumulada. |

## Estrutura do projeto

```text
src/
├── App.tsx                      # Estado persistido, navegação e modais globais
├── main.tsx                     # Bootstrap React e identificação de autoria
├── index.css                    # Tokens, componentes visuais, responsividade e impressão
├── lib/
│   ├── tipos.ts                 # Entidades e contratos de domínio
│   ├── nucleo.ts                # Storage, validação, backup e formatadores
│   ├── exemplos.ts              # Catálogo, vendas e trilha de movimentos demonstrativa
│   ├── estoque.ts               # Venda, estorno e movimentação atômicos
│   ├── curvaAbc.ts              # Pareto e exportação CSV
│   └── ia.ts                    # Adaptador Chat Completions
├── components/
│   ├── Ui.tsx                   # Botões, campos, badge, métricas, estado vazio e modal
│   ├── Sidebar.tsx              # Navegação, backup e autoria
│   ├── ModalApi.tsx             # Configuração e teste de conexão
│   └── ReciboVenda.tsx          # Cupom de venda para consulta e impressão
└── telas/
    ├── FrenteCaixa.tsx         # Catálogo, carrinho, pagamento e fechamento
    ├── Estoque.tsx             # Cadastro, resumo e auditoria de estoque
    ├── HistoricoVendas.tsx     # Filtros, indicadores, recibos e estornos
    └── RelatorioABC.tsx        # Pareto, reposição, gráfico e diagnóstico
```

## Como executar localmente

```bash
git clone https://github.com/mvneves-dev/pdv-estoque-inteligente.git
cd pdv-estoque-inteligente
npm install
```

Para habilitar o diagnóstico por IA, copie `.env.example` para `.env` e configure as variáveis do endpoint, ou use **Configurar IA** dentro do aplicativo. A aplicação funciona sem credenciais de IA.

```bash
npm run dev
npx tsc --noEmit
npm run build
```

## Roadmap técnico

- Integração com leitor USB de código de barras e fila de leitura dedicada.
- Fechamento de caixa com conferência de sangria e suprimento.
- Persistência opcional em IndexedDB ou serviço remoto para múltiplos dispositivos.
- Integração fiscal para emissão de NFC-e por serviço autorizado.

## Autor

**Marcus V. Neves • NVX** — [github.com/mvneves-dev](https://github.com/mvneves-dev)
