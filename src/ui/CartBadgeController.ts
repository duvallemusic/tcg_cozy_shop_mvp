import { appEvents } from "../events/appEvents";
import { cartService } from "../services/CartService";
import { formatBRL } from "./format";

export class CartBadgeController {
  private unsubscribers: Array<() => void> = [];

  constructor(
    private readonly badge: HTMLButtonElement,
    private readonly live: HTMLElement,
    private readonly onOpenCart: () => void
  ) {}

  mount(): void {
    this.refresh(cartService.count(), cartService.total());

    const onClick = () => {
      this.onOpenCart();
    };
    this.badge.addEventListener("click", onClick);
    this.unsubscribers.push(() => this.badge.removeEventListener("click", onClick));

    this.unsubscribers.push(
      appEvents.on("cart-changed", ({ count, total }) => {
        this.refresh(count, total);
      })
    );
  }

  private refresh(count: number, total: number): void {
    this.badge.textContent = String(count);
    this.badge.hidden = count <= 0;
    this.badge.disabled = count <= 0;
    this.badge.setAttribute(
      "aria-label",
      count > 0
        ? `Abrir carrinho: ${count} itens, total ${formatBRL(total)}`
        : "Carrinho vazio"
    );
    this.live.textContent = count > 0 ? `Carrinho atualizado: ${count} itens` : "Carrinho vazio";
  }

  destroy(): void {
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
  }
}
