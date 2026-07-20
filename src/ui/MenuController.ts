import { analytics } from "../services/AnalyticsService";
import { cartService, itemSubtotal } from "../services/CartService";
import { catalogService, zoneToCategory } from "../services/CatalogService";
import { estimateCardValue } from "../services/PricingService";
import { DIALOGS, RIVAL_LINES } from "../data/dialogs";
import { appEvents } from "../events/appEvents";
import type { Product } from "../types/catalog";
import type { MenuItem, MenuScreen } from "../types/ui";
import { formatBRL } from "./format";
import { renderScreen } from "./renderers";

type DomRefs = {
  root: HTMLElement;
  backdrop: HTMLElement;
  modal: HTMLElement;
  title: HTMLElement;
  panel: HTMLElement;
  hint: HTMLElement;
  btnA: HTMLButtonElement;
  btnB: HTMLButtonElement;
  live: HTMLElement;
};

export class MenuController {
  private stack: MenuScreen[] = [];
  private selectedIndex = 0;
  private isOpen = false;
  private currentZoneId: string | null = null;
  private lastFocus: HTMLElement | null = null;
  private unsubscribers: Array<() => void> = [];
  private feedbackTimer: number | null = null;

  constructor(private readonly dom: DomRefs) {}

  get open(): boolean {
    return this.isOpen;
  }

  mount(): void {
    this.dom.backdrop.addEventListener("click", () => this.close());
    this.dom.btnA.addEventListener("click", () => this.confirm());
    this.dom.btnB.addEventListener("click", () => this.back());
    window.addEventListener("keydown", this.onKeyDown);

    this.unsubscribers.push(
      appEvents.on("game-to-ui", (ev) => {
        if (ev.type === "open-menu") {
          void this.openMenu(ev.zoneId, ev.title);
        }
      }),
      appEvents.on("ui-to-game", (ev) => {
        if (!this.isOpen) return;
        if (ev.type === "interact") this.confirm();
        if (ev.type === "cancel") this.back();
      }),
      () => window.removeEventListener("keydown", this.onKeyDown)
    );
  }

  destroy(): void {
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
    if (this.feedbackTimer) window.clearTimeout(this.feedbackTimer);
  }

  async openCatalogBrowser(): Promise<void> {
    this.currentZoneId = "catalog_direct";
    this.beginOpen();
    this.dom.panel.innerHTML = `<div class="content"><div class="state state--loading">Carregando catálogo…</div></div>`;
    await catalogService.load();
    analytics.track("zone_visited", { zoneId: "catalog_direct" });
    this.stack = [this.buildCatalogRoot()];
    this.selectedIndex = 0;
    this.render();
  }

  async openMenu(zoneId: string, title: string): Promise<void> {
    this.currentZoneId = zoneId;
    this.beginOpen();
    this.dom.title.textContent = title;
    this.dom.panel.innerHTML = `<div class="content"><div class="state state--loading">Carregando…</div></div>`;
    await catalogService.load();
    analytics.track("zone_visited", { zoneId });
    this.stack = [this.buildMenuForZone(zoneId, title)];
    this.selectedIndex = 0;
    this.render();
  }

  private beginOpen(): void {
    this.isOpen = true;
    this.lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.dom.root.classList.add("is-open");
    this.dom.root.setAttribute("aria-hidden", "false");
    this.dom.modal.focus();
    appEvents.emit("ui-to-game", { type: "menu-opened" });
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.currentZoneId = null;
    this.stack = [];
    this.dom.root.classList.remove("is-open");
    this.dom.root.setAttribute("aria-hidden", "true");
    appEvents.emit("ui-to-game", { type: "menu-closed" });
    this.lastFocus?.focus();
    this.lastFocus = null;
  }

  private buildCatalogRoot(): MenuScreen {
    return {
      kind: "list",
      title: "Catálogo Cozy Spiral",
      flavor: "Compre sem jogar — mesmos produtos e mesmo carrinho da loja.",
      items: [
        { id: "cat_sealed", title: "Lacrados", desc: "Boosters, boxes e decks", badge: "→" },
        { id: "cat_singles", title: "Singles", desc: "Cartas avulsas da Spiral Series", badge: "→" },
        { id: "cat_accessories", title: "Acessórios", desc: "Sleeves, shields e fichários", badge: "→" },
        { id: "cat_toys", title: "Brinquedos", desc: "Pelúcias e figures", badge: "→" },
        { id: "view_cart", title: "Ver carrinho", desc: "Revisar itens", badge: String(cartService.count()) },
        { id: "close", title: "Fechar", desc: "Voltar à escolha inicial", badge: "B" },
      ],
    };
  }

  private buildMenuForZone(zoneId: string, fallbackTitle?: string): MenuScreen {
    const dialog = DIALOGS[zoneId];
    const category = zoneToCategory(zoneId);

    if (zoneId === "zone_pricing") {
      return { kind: "pricing", title: "Avaliação de Carta" };
    }

    if (zoneId === "zone_checkout") {
      return {
        kind: "list",
        title: "Caixa / Carrinho",
        flavor: dialog?.flavor,
        items: [
          { id: "view_cart", title: "Ver carrinho", desc: "Itens salvos neste navegador", badge: String(cartService.count()) },
          { id: "go_checkout", title: "Finalizar compra", desc: "Checkout simulado (MVP)", badge: "→" },
          { id: "clear_cart", title: "Limpar carrinho", desc: "Remove todos os itens", badge: "!" },
        ],
      };
    }

    if (zoneId === "zone_welcome" || zoneId.startsWith("banner_")) {
      return {
        kind: "list",
        title: fallbackTitle || dialog?.items?.[0]?.title || "Menu",
        flavor: dialog?.flavor,
        items: dialog?.items ?? [{ id: "close", title: "Fechar", desc: "", badge: "B" }],
      };
    }

    if (category) {
      const products = catalogService.byCategory(category);
      const err = catalogService.getError();
      const flavorParts = [
        dialog?.flavor,
        zoneId === "zone_singles" ? RIVAL_LINES.join(" ") : null,
        err ? `Aviso: catálogo com falha (${err}).` : null,
      ].filter(Boolean);

      return {
        kind: "list",
        title: fallbackTitle || category,
        flavor: flavorParts.join(" "),
        items: products.length
          ? products.map((p) => ({
              id: p.sku,
              title: p.name,
              desc: p.description,
              badge: formatBRL(p.price),
            }))
          : [{ id: "back", title: "Voltar", desc: "Sem produtos neste setor", badge: "B" }],
      };
    }

    return {
      kind: "list",
      title: fallbackTitle || "Menu",
      flavor: dialog?.flavor,
      items: [{ id: "close", title: "Fechar", desc: "", badge: "B" }],
    };
  }

  private buildCartScreen(): MenuScreen {
    analytics.track("cart_opened");
    const cart = cartService.getCart();
    if (!cart.items.length) {
      return {
        kind: "cart",
        title: "Seu carrinho",
        flavor: "Carrinho vazio. Explore a loja e traga algo aconchegante.",
        items: [{ id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" }],
      };
    }

    const items: MenuItem[] = [];
    for (const item of cart.items) {
      items.push({
        id: `cart_item:${item.sku}`,
        title: `${item.name} ×${item.qty}`,
        desc: `Subtotal ${formatBRL(itemSubtotal(item))}`,
        badge: formatBRL(item.price),
      });
      items.push({
        id: `cart_inc:${item.sku}`,
        title: `Aumentar ${item.name}`,
        desc: "Soma 1 unidade",
        badge: "+",
      });
      items.push({
        id: `cart_dec:${item.sku}`,
        title: `Diminuir ${item.name}`,
        desc: "Subtrai 1 (zera remove)",
        badge: "−",
      });
      items.push({
        id: `cart_rm:${item.sku}`,
        title: `Remover ${item.name}`,
        desc: "Tira do carrinho",
        badge: "✕",
      });
    }

    items.push({
      id: "go_checkout",
      title: "Ir ao checkout",
      desc: `Total ${formatBRL(cartService.total())} · ${cartService.count()} un.`,
      badge: "→",
    });
    items.push({ id: "back", title: "Voltar", desc: "Retorna ao menu anterior", badge: "B" });

    return {
      kind: "cart",
      title: "Seu carrinho",
      flavor: `Total: ${formatBRL(cartService.total())} · ${cartService.count()} itens`,
      items,
    };
  }

  private openCartFromStack(): void {
    // Preserve previous screens; push cart on top so Back returns to sector.
    this.push(this.buildCartScreen());
  }

  /** Abre o carrinho a partir do badge (menu fechado ou já aberto). */
  async openCart(): Promise<void> {
    await catalogService.load();
    if (!this.isOpen) {
      this.currentZoneId = "zone_checkout";
      this.beginOpen();
      this.stack = [this.buildMenuForZone("zone_checkout"), this.buildCartScreen()];
      this.selectedIndex = 0;
      this.render();
      return;
    }
    if (this.current()?.kind === "cart") {
      this.replaceCartScreen();
      return;
    }
    this.openCartFromStack();
  }

  private push(screen: MenuScreen): void {
    this.stack.push(screen);
    this.selectedIndex = 0;
    this.render();
  }

  private pop(): void {
    if (this.stack.length > 1) {
      this.stack.pop();
      this.selectedIndex = 0;
      this.render();
      return;
    }
    this.close();
  }

  private current(): MenuScreen | undefined {
    return this.stack[this.stack.length - 1];
  }

  private render(): void {
    const screen = this.current();
    if (!screen) return;
    this.dom.title.textContent = screen.title;
    this.dom.hint.textContent =
      screen.kind === "product-detail"
        ? "Ajuste a quantidade e adicione • B volta"
        : screen.kind === "pricing"
          ? "A: Calcular • B: Voltar"
          : "Use A para selecionar • B para voltar";

    renderScreen(this.dom.panel, screen, this.selectedIndex, {
      onSelectIndex: (idx) => {
        if (idx < 0) {
          this.back();
          return;
        }
        this.selectedIndex = idx;
        this.confirm();
      },
      onQtyChange: (qty) => {
        const cur = this.current();
        if (cur?.kind !== "product-detail") return;
        if (cur.product.stock <= 0) {
          cur.qty = 0;
          this.render();
          return;
        }
        const max = Math.max(1, cur.product.stock);
        cur.qty = Math.max(1, Math.min(max, qty));
        this.render();
      },
      onAddToCart: () => this.addCurrentProduct(),
      onEstimate: () => this.runEstimate(),
    });
  }

  private announce(message: string): void {
    this.dom.live.textContent = message;
    this.dom.root.classList.add("has-feedback");
    if (this.feedbackTimer) window.clearTimeout(this.feedbackTimer);
    this.feedbackTimer = window.setTimeout(() => {
      this.dom.root.classList.remove("has-feedback");
    }, 500);
  }

  private addCurrentProduct(): void {
    const screen = this.current();
    if (screen?.kind !== "product-detail") return;
    const { product, qty } = screen;

    if (product.stock <= 0) {
      this.announce("Produto sem estoque");
      this.push({
        kind: "message",
        title: "Sem estoque",
        flavor: `${product.name} está esgotado no momento.`,
        items: [{ id: "back", title: "Voltar", desc: "Retorna ao detalhe", badge: "B" }],
      });
      return;
    }

    const { addedQty } = cartService.addProduct(product, qty);
    if (addedQty <= 0) {
      this.announce("Não foi possível adicionar");
      this.push({
        kind: "message",
        title: "Limite atingido",
        flavor: `Não há mais unidades disponíveis de ${product.name} (estoque ${product.stock}).`,
        items: [
          { id: "back", title: "Continuar comprando", desc: "Volta ao setor", badge: "✓" },
          { id: "to_cart", title: "Ir ao carrinho", desc: "Revisar quantidades", badge: "→" },
        ],
      });
      return;
    }

    analytics.track("product_added", { sku: product.sku, qty: addedQty });
    analytics.track("cart_updated", { count: cartService.count(), total: cartService.total() });
    this.announce(`${product.name} ×${addedQty} adicionado`);
    this.push({
      kind: "message",
      title: "Adicionado!",
      flavor: `${product.name} ×${addedQty} entrou no carrinho.`,
      items: [
        { id: "back", title: "Continuar comprando", desc: "Volta ao setor", badge: "✓" },
        { id: "to_cart", title: "Ir ao carrinho", desc: "Revisar quantidades e total", badge: "→" },
      ],
    });
  }

  private runEstimate(): void {
    const query = this.dom.panel.querySelector<HTMLInputElement>("#cardQuery")?.value ?? "";
    const condition = this.dom.panel.querySelector<HTMLInputElement>("#cardCondition")?.value ?? "NM";
    const qty = this.dom.panel.querySelector<HTMLInputElement>("#cardQty")?.value ?? "1";
    const out = this.dom.panel.querySelector<HTMLElement>("#estimateOut");
    if (!out) return;

    const result = estimateCardValue(query, condition, qty);
    out.hidden = false;
    if (!result.found) {
      out.innerHTML = `Não encontrei <strong>${query || "(vazio)"}</strong> no banco Spiral. Tente CS-001 ou Lumina Fox.`;
      return;
    }
    out.innerHTML = `
      <strong>${result.card.name}</strong> (${result.card.code}) · ${result.card.collection} · ${result.card.rarity}<br/>
      Base ${formatBRL(result.card.basePrice)} × estado ${result.condition} (${result.multiplier}) × ${result.qty}<br/>
      Unidade ${formatBRL(result.unit)} · Total <strong>${formatBRL(result.total)}</strong><br/>
      <span class="muted">* Simulação de MVP — não é cotação real.</span>`;
  }

  private confirm(): void {
    if (!this.isOpen) return;
    const screen = this.current();
    if (!screen) return;

    if (screen.kind === "pricing") {
      this.runEstimate();
      return;
    }

    if (screen.kind === "product-detail") {
      this.addCurrentProduct();
      return;
    }

    const items = screen.items || [];
    const item = items[this.selectedIndex];
    if (!item || item.disabled) return;

    if (item.id === "start" || item.id === "close") {
      this.close();
      return;
    }
    if (item.id === "back") {
      this.pop();
      return;
    }
    if (item.id === "to_cart" || item.id === "view_cart") {
      this.openCartFromStack();
      return;
    }

    if (item.id.startsWith("cart_inc:")) {
      const sku = item.id.slice("cart_inc:".length);
      const before = cartService.getCart().items.find((entry) => entry.sku === sku)?.qty ?? 0;
      cartService.increment(sku);
      const after = cartService.getCart().items.find((entry) => entry.sku === sku)?.qty ?? 0;
      analytics.track("cart_updated", { count: cartService.count() });
      this.announce(after > before ? "Quantidade aumentada" : "Limite de estoque atingido");
      this.replaceCartScreen();
      return;
    }
    if (item.id.startsWith("cart_dec:")) {
      cartService.decrement(item.id.slice("cart_dec:".length));
      analytics.track("cart_updated", { count: cartService.count() });
      this.announce("Quantidade diminuída");
      this.replaceCartScreen();
      return;
    }
    if (item.id.startsWith("cart_rm:")) {
      cartService.remove(item.id.slice("cart_rm:".length));
      analytics.track("cart_updated", { count: cartService.count() });
      this.announce("Item removido");
      this.replaceCartScreen();
      return;
    }
    if (item.id.startsWith("cart_item:")) {
      return;
    }

    if (item.id === "clear_cart") {
      cartService.clear();
      analytics.track("cart_updated", { count: 0 });
      this.announce("Carrinho limpo");
      this.stack = [this.buildMenuForZone(this.currentZoneId || "zone_checkout")];
      this.selectedIndex = 0;
      this.render();
      return;
    }

    if (item.id === "go_checkout") {
      analytics.track("checkout_started", { total: cartService.total() });
      this.push({
        kind: "message",
        title: "Checkout (simulado)",
        flavor: `Pedido mock registrado. Total ${formatBRL(cartService.total())}. Nenhum pagamento real foi processado.`,
        items: [
          {
            id: "checkout_done",
            title: "Concluir simulação",
            desc: "Mantém o carrinho e volta à loja",
            badge: "✓",
          },
          { id: "back", title: "Voltar", desc: "Retorna ao carrinho", badge: "B" },
        ],
      });
      return;
    }

    if (item.id === "checkout_done") {
      analytics.track("checkout_completed_mock", { total: cartService.total() });
      this.announce("Checkout simulado concluído");
      this.close();
      return;
    }

    if (item.id === "how") {
      this.push({
        kind: "message",
        title: "Como funciona",
        flavor:
          "Ande até um NPC ou balcão, fique olhando para ele (tile à frente) e pressione A. No mobile o botão A pulsa quando há interação.",
        items: [{ id: "back", title: "Entendi", desc: "", badge: "✓" }],
      });
      return;
    }

    if (item.id.startsWith("cat_")) {
      const map: Record<string, string> = {
        cat_sealed: "zone_sealed",
        cat_singles: "zone_singles",
        cat_accessories: "zone_accessories",
        cat_toys: "zone_toys",
      };
      const zone = map[item.id];
      if (zone) {
        this.currentZoneId = zone;
        this.push(this.buildMenuForZone(zone));
      }
      return;
    }

    const product = catalogService.bySku(item.id);
    if (product) {
      this.openProduct(product);
      return;
    }

    this.push({
      kind: "message",
      title: item.title,
      flavor: item.desc || "",
      items: [{ id: "back", title: "Voltar", desc: "", badge: "B" }],
    });
  }

  private replaceCartScreen(): void {
    if (this.current()?.kind !== "cart") return;
    this.stack[this.stack.length - 1] = this.buildCartScreen();
    const next = this.current();
    const max = next && "items" in next ? next.items.length - 1 : 0;
    this.selectedIndex = Math.min(this.selectedIndex, Math.max(0, max));
    this.render();
  }

  private openProduct(product: Product): void {
    analytics.track("product_viewed", { sku: product.sku });
    this.push({
      kind: "product-detail",
      title: product.name,
      product,
      qty: product.stock > 0 ? 1 : 0,
    });
  }

  private back(): void {
    if (!this.isOpen) return;
    this.pop();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      this.back();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") {
        if (e.key === "Enter" && this.current()?.kind === "pricing") {
          e.preventDefault();
          this.runEstimate();
        }
        return;
      }
      e.preventDefault();
      this.confirm();
      return;
    }

    const screen = this.current();
    if (!screen || screen.kind === "pricing" || screen.kind === "product-detail") return;
    const max = (screen.items?.length ?? 1) - 1;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.selectedIndex = Math.min(max, this.selectedIndex + 1);
      this.render();
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.render();
    }
  };
}
