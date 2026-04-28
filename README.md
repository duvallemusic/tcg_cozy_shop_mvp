# TCG Cozy Shop MVP (Loja online com frontend de jogo)

Este repositório é um MVP de “loja como jogo”, inspirado em RPG 2D (estilo Pokémon), com estética **pixel/cozy** e foco em validar a hipótese:
> “Um modo ‘jogo’ opcional aumenta engajamento e conversão para uma loja de TCG?”

## O que tem pronto
- Mapa em grid 20×15 (ASCII) com colisão e zonas de interação (`src/assets/map.json`)
- Movimento tile-to-tile (feel retrô) em Phaser (`src/ShopScene.ts`)
- UI mobile estilo “Gameboy” (d-pad + A/B) e UI desktop (WASD/setas + Enter/Esc)
- Modal único reutilizável (menu por setor)
- Catálogo mock (`public/catalog.json`)
- Carrinho persistido em `localStorage` (`tcg_cart_v1`)

## Arquitetura
### Camadas
1) **Game (Phaser/TS)**: mapa + player + detecção de zona + abrir modal
2) **UI (HTML/CSS/JS)**: overlay gameboy + modal (menus)
3) **Dados**: catálogo em JSON + carrinho em localStorage

### Comunicação Game ↔ UI
- Phaser abre: `ui` event `{ type:"open", zoneId }`
- UI fecha: `ui` event `{ type:"closed" }`
- Controles mobile: `pad` event `{ type:"move" | "A" | "B" }`

## Rodar localmente
Node 18+.

```bash
npm install
npm run dev
```

Build (GitHub Pages):

```bash
npm run build
npm run preview
```

## Próximos passos (prompts para Cursor)
1) **Sprites e animações**
- Substituir `drawDebugMap()` por tileset e sprites.
- Player com animações (idle/walk 4 direções).

2) **Highlight de interação**
- Mostrar ícone “A” quando `activeZoneId` existir.
- No mobile, fazer o botão A piscar.

3) **Carrinho completo**
- Remover item / diminuir quantidade.
- Total por item e total geral na tela do carrinho.
- Botão “Ir pro checkout real (URL)” como stub.

4) **Integração com loja real (futuro)**
- Interface `CatalogProvider` + provider para Shopify/Woo.

5) **Avaliação com preço real (futuro)**
- Endpoint (serverless) para buscar preço médio real por código/nome + estado.
