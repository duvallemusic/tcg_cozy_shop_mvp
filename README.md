# TCG Cozy Shop MVP (Loja online com frontend de jogo)

MVP de “loja como jogo”, inspirado em RPG 2D (estilo Pokémon), com estética **pixel/cozy**. Hipótese a validar:

> “Um modo ‘jogo’ opcional aumenta engajamento e conversão para uma loja de TCG?”

Repositório: [duvallemusic/tcg_cozy_shop_mvp](https://github.com/duvallemusic/tcg_cozy_shop_mvp)

## O que tem pronto

- Mapa em grid 20×15 (ASCII) com colisão e zonas de interação (`src/assets/map.json`)
- Movimento tile-to-tile (feel retrô) em Phaser (`src/ShopScene.ts`)
- Chão com tiles em `public/imgs/` + overlays para paredes/móveis
- Player e NPCs com sprites procedurais (idle/walk em 4 direções)
- Highlight de interação (ícone **A** quando há zona ativa)
- UI mobile estilo “Gameboy” (d-pad + A/B) e UI desktop (WASD/setas + E/Enter/Esc)
- Modal único reutilizável (menu por setor)
- Catálogo mock (`public/catalog.json`)
- Carrinho persistido em `localStorage` (`tcg_cart_v1`)

## Arquitetura

### Camadas

1. **Game (Phaser/TS)**: mapa + player + detecção de zona + abrir modal
2. **UI (HTML/CSS/JS)**: overlay gameboy + modal (menus)
3. **Dados**: catálogo em JSON + carrinho em localStorage

### Comunicação Game ↔ UI

- Phaser abre: `ui` event `{ type:"open", zoneId }`
- UI fecha: `ui` event `{ type:"closed" }`
- Controles mobile: `pad` event `{ type:"move" | "A" | "B" }`

## Controles

| Ação | Desktop | Mobile |
|------|---------|--------|
| Mover | WASD / setas | D-pad |
| Interagir | E / Enter | Botão A |
| Voltar / fechar | Esc | Botão B |

## Rodar localmente

Node 18+.

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

Build / preview:

```bash
npm run build
npm run preview
```

## Estrutura

```
public/          # estáticos (CSS, UI JS, catalog.json, imgs/)
src/
  ShopScene.ts   # cena Phaser (mapa, player, NPCs, zonas)
  main.ts        # bootstrap do jogo
  assets/map.json
imgs/            # assets de referência / WIP (não todos usados no runtime)
```

## Próximos passos

1. **Sprites reais** — substituir overlays/procedurais por tileset e spritesheet de player/NPCs
2. **Highlight mobile** — fazer o botão A piscar quando houver zona ativa
3. **Carrinho completo** — remover item / diminuir quantidade; stub de checkout real (URL)
4. **Integração com loja real** — `CatalogProvider` + Shopify/Woo
5. **Avaliação com preço real** — endpoint serverless para preço médio por carta/estado
