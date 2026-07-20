import { appEvents } from "../events/appEvents";
import { cartService } from "../services/CartService";
import { formatBRL } from "./format";

export class CartBadgeController {
  private unsub: (() => void) | null = null;

  constructor(
    private readonly badge: HTMLElement,
    private readonly live: HTMLElement
  ) {}

  mount(): void {
    this.refresh(cartService.count(), cartService.total());
    this.unsub = appEvents.on("cart-changed", ({ count, total }) => {
      this.refresh(count, total);
    });
  }

  private refresh(count: number, total: number): void {
    this.badge.textContent = String(count);
    this.badge.hidden = count <= 0;
    this.badge.setAttribute("aria-label", `Carrinho: ${count} itens, total ${formatBRL(total)}`);
    this.live.textContent = count > 0 ? `Carrinho atualizado: ${count} itens` : "Carrinho vazio";
  }

  destroy(): void {
    this.unsub?.();
    this.unsub = null;
  }
}
