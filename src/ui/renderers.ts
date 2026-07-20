import type { Product } from "../types/catalog";
import type { MenuItem, MenuScreen } from "../types/ui";
import { escapeHtml, formatBRL } from "./format";

export type RenderHandlers = {
  onSelectIndex: (index: number) => void;
  onQtyChange?: (qty: number) => void;
  onAddToCart?: () => void;
  onEstimate?: () => void;
};

export function renderScreen(
  panel: HTMLElement,
  screen: MenuScreen,
  selectedIndex: number,
  handlers: RenderHandlers
): void {
  switch (screen.kind) {
    case "product-detail":
      renderProductDetail(panel, screen.product, screen.qty, handlers);
      return;
    case "pricing":
      renderPricing(panel, handlers);
      return;
    case "list":
    case "cart":
    case "message":
      renderList(panel, screen.flavor, screen.items, selectedIndex, handlers);
      return;
  }
}

function renderList(
  panel: HTMLElement,
  flavor: string | undefined,
  items: MenuItem[],
  selectedIndex: number,
  handlers: RenderHandlers
): void {
  const flavorHtml = flavor
    ? `<p class="content__p">${escapeHtml(flavor)}</p>`
    : "";

  if (!items.length) {
    panel.innerHTML = `
      <div class="content">
        ${flavorHtml}
        <div class="state state--empty" role="status">Nada por aqui ainda.</div>
      </div>`;
    return;
  }

  panel.innerHTML = `
    <div class="content">
      ${flavorHtml}
      <div class="list" role="listbox" aria-label="Opções do menu">
        ${items
          .map((item, idx) => {
            const selected = idx === selectedIndex;
            return `
            <button
              type="button"
              class="item ${selected ? "is-selected" : ""} ${item.disabled ? "is-disabled" : ""}"
              role="option"
              aria-selected="${selected ? "true" : "false"}"
              data-idx="${idx}"
              ${item.disabled ? "disabled" : ""}
            >
              <span class="item__left">
                <span class="item__title">${escapeHtml(item.title)}</span>
                <span class="item__desc">${escapeHtml(item.desc || "")}</span>
              </span>
              <span class="item__right">
                ${item.badge ? `<span class="badge">${escapeHtml(item.badge)}</span>` : ""}
                <span class="chev" aria-hidden="true">›</span>
              </span>
            </button>`;
          })
          .join("")}
      </div>
    </div>`;

  panel.querySelectorAll<HTMLButtonElement>(".item").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.idx || 0);
      handlers.onSelectIndex(idx);
    });
  });
}

function renderProductDetail(
  panel: HTMLElement,
  product: Product,
  qty: number,
  handlers: RenderHandlers
): void {
  const meta = [
    product.collection ? `Coleção: ${product.collection}` : null,
    product.rarity ? `Raridade: ${product.rarity}` : null,
    product.condition ? `Estado: ${product.condition}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const outOfStock = product.stock <= 0;

  panel.innerHTML = `
    <div class="content product">
      <div class="product__media">
        <img class="product__img" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="96" height="96" />
      </div>
      <h3 class="product__name">${escapeHtml(product.name)}</h3>
      <p class="product__meta">${escapeHtml(product.category)} · Estoque: ${product.stock}</p>
      ${meta ? `<p class="product__meta">${escapeHtml(meta)}</p>` : ""}
      <p class="content__p">${escapeHtml(product.description)}</p>
      <p class="product__price">${formatBRL(product.price)}</p>
      ${
        outOfStock
          ? `<div class="state state--error" role="status">Produto esgotado.</div>`
          : `<div class="qty" role="group" aria-label="Quantidade">
        <button type="button" class="qty__btn" data-qty="-1" aria-label="Diminuir quantidade">−</button>
        <span class="qty__value" aria-live="polite">${qty}</span>
        <button type="button" class="qty__btn" data-qty="1" aria-label="Aumentar quantidade">+</button>
      </div>`
      }
      <div class="actions">
        <button type="button" class="btn btn--primary" id="btnAddCart" ${outOfStock ? "disabled" : ""}>
          ${outOfStock ? "Indisponível" : "Adicionar ao carrinho"}
        </button>
        <button type="button" class="btn" id="btnBackDetail" data-action="back">Voltar</button>
      </div>
    </div>`;

  if (!outOfStock) {
    panel.querySelectorAll<HTMLButtonElement>("[data-qty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = Number(btn.dataset.qty || 0);
        handlers.onQtyChange?.(Math.max(1, qty + delta));
      });
    });
    panel.querySelector("#btnAddCart")?.addEventListener("click", () => handlers.onAddToCart?.());
  }
  panel.querySelector("#btnBackDetail")?.addEventListener("click", () => handlers.onSelectIndex(-1));
}

function renderPricing(panel: HTMLElement, handlers: RenderHandlers): void {
  panel.innerHTML = `
    <div class="content">
      <p class="content__p">
        Busque por código ou nome no banco fictício da Spiral Series.
        O resultado é uma <strong>simulação de MVP</strong>.
      </p>
      <div class="field">
        <label class="label" for="cardQuery">Código ou nome</label>
        <input class="input" id="cardQuery" name="cardQuery" placeholder="Ex: CS-001 ou Lumina Fox" autocomplete="off" />
      </div>
      <div class="row">
        <div class="field">
          <label class="label" for="cardCondition">Estado</label>
          <input class="input" id="cardCondition" name="cardCondition" placeholder="NM / LP / MP / HP" autocomplete="off" />
        </div>
        <div class="field">
          <label class="label" for="cardQty">Quantidade</label>
          <input class="input" id="cardQty" name="cardQty" placeholder="1" inputmode="numeric" autocomplete="off" />
        </div>
      </div>
      <button type="button" class="item" id="btnEstimate">
        <span class="item__left">
          <span class="item__title">Calcular estimativa</span>
          <span class="item__desc">Determinística com base no banco local</span>
        </span>
        <span class="item__right"><span class="badge">A</span></span>
      </button>
      <div class="content__p" id="estimateOut" hidden></div>
    </div>`;

  panel.querySelector("#btnEstimate")?.addEventListener("click", () => handlers.onEstimate?.());
  window.setTimeout(() => panel.querySelector<HTMLInputElement>("#cardQuery")?.focus(), 0);
}
