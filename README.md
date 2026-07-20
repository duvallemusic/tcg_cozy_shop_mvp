# Cozy Spiral Shop — TCG Cozy MVP

Loja TCG com frontend gamificado: exploração em grid tile-based inspirada em RPGs 2D de era 16-bit, estética **pixel/cozy**, e um modo direto de catálogo.

Repositório: [duvallemusic/tcg_cozy_shop_mvp](https://github.com/duvallemusic/tcg_cozy_shop_mvp)

> Personagens, produtos e a marca **Cozy Spiral TCG** são fictícios. Não usamos nomes, logos ou artes protegidas de franquias reais.

## Problema de negócio

Lojas de TCG competem em preço e estoque. Poucas exploram **experiência** como diferencial de engajamento — especialmente em mobile, onde o funil é frio.

## Hipótese

> Um modo “jogo” opcional (explorar a loja) aumenta engajamento e conversão em relação a um catálogo tradicional, sem bloquear quem só quer comprar.

Este MVP permite comparar os dois modos com o **mesmo catálogo e o mesmo carrinho**, medindo eventos via `AnalyticsService`.

## Demo

**Live:** [https://duvallemusic.github.io/tcg_cozy_shop_mvp/](https://duvallemusic.github.io/tcg_cozy_shop_mvp/)

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

Build estático (GitHub Pages, `base: "./"`):

```bash
npm run build
npm run preview
```

O workflow `.github/workflows/pages.yml` publica `dist/` em cada push na `main`.  
Em **Settings → Pages**, selecione a source **GitHub Actions** na primeira vez.

### Screenshots

| Fluxo | Preview |
|---|---|
| Escolha de modo | ![Escolha de modo](docs/screenshots/mode-select.png) |
| Loja (modo jogo) | ![Mapa da loja](docs/screenshots/shop-interact.png) |
| Detalhe de produto | ![Detalhe do produto](docs/screenshots/product-detail.png) |
| Carrinho | ![Carrinho](docs/screenshots/cart.png) |

Para regenerar as capturas (requer Chromium via Playwright):

```bash
npm run build && npx vite preview --host 127.0.0.1 --port 4173
# em outro terminal, com playwright instalado:
# npm i -D playwright && npx playwright install chromium
npm run capture:docs
```## Funcionalidades

- Escolha de modo: **Explorar a loja** ou **Comprar sem jogar**
- Mapa 20×15 com colisão (paredes, móveis e NPCs)
- Interação por **tile à frente** (facing) + indicador **A** (pulse no mobile)
- Catálogo fictício Cozy Spiral (sealed, singles, accessories, toys)
- Detalhe de produto com quantidade e estoque
- Carrinho completo (±, remover, limpar, subtotal, total) em `localStorage`
- Checkout **simulado**
- Avaliação de cartas determinística (banco local fictício)
- Diálogos cozy por setor / banner
- Analytics desacoplado (console em dev + `sessionStorage`)
- Acessibilidade básica no modal e no modo catálogo

## Arquitetura

```text
src/
  game/           # Phaser (ShopScene + mapLogic puro)
  ui/             # Menu, input, mode select, badge, renderers
  services/       # Cart, Catalog, Analytics, Pricing
  events/         # Event bus tipado (Game ↔ UI)
  types/          # Contratos
  data/           # Diálogos
public/
  catalog.json
  styles.css
  imgs/
```

### Camadas

1. **Game (Phaser/TS)** — mapa, player, NPCs, facing, colisão
2. **UI (DOM/TS)** — modal, listas, detalhes, catálogo direto
3. **Services** — regras de carrinho/catálogo/analytics (sem Phaser)

### Fluxo Game ↔ UI

Eventos discriminados em `src/events/appEvents.ts`:

- Game → UI: `open-menu`, `interaction-changed`, `cart-updated`
- UI → Game: `menu-opened`, `menu-closed`, `move`, `interact`, `cancel`
- Carrinho: `cart-changed` (badge + `aria-live`)

## Modelo de dados

```ts
type Product = {
  sku: string;
  name: string;
  category: "sealed" | "singles" | "accessories" | "toys";
  price: number;
  description: string;
  image: string;
  stock: number;
  collection?: string;
  rarity?: string;
  condition?: "NM" | "LP" | "MP" | "HP";
  tags?: string[];
};
```

Carrinho: `{ items: [{ sku, name, price, qty, image? }] }` em `localStorage` (`tcg_cart_v1`), com validação na leitura.

## Eventos de analytics

| Evento | Quando |
|--------|--------|
| `session_started` | Bootstrap |
| `mode_selected` | Explorar / catálogo |
| `zone_visited` | Abre setor |
| `interaction_started` | Interação válida |
| `product_viewed` | Detalhe |
| `product_added` | Add to cart |
| `cart_opened` / `cart_updated` | Carrinho |
| `checkout_started` / `checkout_completed_mock` | Checkout simulado |

Em desenvolvimento, eventos vão para o console. A sessão fica em `sessionStorage`.

### Conectar PostHog / GA4 (futuro)

Substitua o sink de `AnalyticsService.track` por um adapter:

```ts
track(name, payload) {
  posthog.capture(name, payload); // ou gtag('event', name, payload)
}
```

Mantenha o contrato de nomes; não envie PII.

## Como executar

**Node ≥ 20.19** (Vite 8). Recomendado: Node 22.

```bash
npm ci
npm run dev
```

## Como testar

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

CI: `.github/workflows/ci.yml` roda os mesmos passos em push/PR.

## Decisões técnicas

- Phaser permanece só na camada de jogo; menu é DOM para acessibilidade e iteração rápida
- Funções puras de mapa/carrinho/pricing extraídas para testes sem canvas
- Catálogo e carrinho compartilhados entre modo jogo e modo direto
- Assets de produto em SVG local (sem dependência de CDN)
- `base: "./"` para deploy estático

## Limitações

- Sem backend, estoque ou pagamento real
- Sprites/tiles ainda procedurais / placeholders
- Analytics local (não envia a um provedor)
- Avaliação de cartas é simulação com banco pequeno
- GIF animado de walkthrough ainda não está no repositório (há screenshots estáticos)

## Roadmap

1. Tileset e sprites reais originais
2. Checkout com URL stub de loja real
3. `CatalogProvider` (Shopify/Woo)
4. Adapter PostHog/GA4
5. Mais cobertura de testes de UI (Testing Library)

## Créditos e licenças

- Código: MIT (`LICENSE`)
- Assets: ver `ASSETS.md`
- Phaser 3 · Vite · TypeScript · Vitest · ESLint
