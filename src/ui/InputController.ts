import { appEvents } from "../events/appEvents";
import type { Direction } from "../types/map";

export class InputController {
  private repeatTimer: number | null = null;
  private activeDir: Direction | null = null;
  private unsubscribers: Array<() => void> = [];

  constructor(private readonly menuIsOpen: () => boolean) {}

  mount(): void {
    const repeatMs = 90;

    const emitMove = (direction: Direction) => {
      appEvents.emit("ui-to-game", { type: "move", direction });
    };

    const startRepeat = (direction: Direction) => {
      this.activeDir = direction;
      emitMove(direction);
      this.clearRepeat();
      this.repeatTimer = window.setInterval(() => {
        if (this.activeDir) emitMove(this.activeDir);
      }, repeatMs);
    };

    document.querySelectorAll<HTMLButtonElement>(".dpad__btn").forEach((btn) => {
      const dir = btn.getAttribute("data-dir") as Direction | null;
      if (!dir) return;

      const onDown = (e: PointerEvent) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        if (!this.menuIsOpen()) startRepeat(dir);
      };
      const onUp = (e: PointerEvent) => {
        e.preventDefault();
        this.clearRepeat();
      };

      btn.addEventListener("pointerdown", onDown);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
      const onLeave = () => this.clearRepeat();
      btn.addEventListener("pointerleave", onLeave);
      this.unsubscribers.push(() => {
        btn.removeEventListener("pointerdown", onDown);
        btn.removeEventListener("pointerup", onUp);
        btn.removeEventListener("pointercancel", onUp);
        btn.removeEventListener("pointerleave", onLeave);
      });
    });

    const btnA = document.getElementById("btnA");
    const btnB = document.getElementById("btnB");

    const onA = (e: Event) => {
      e.preventDefault();
      appEvents.emit("ui-to-game", { type: "interact" });
    };
    const onB = (e: Event) => {
      e.preventDefault();
      appEvents.emit("ui-to-game", { type: "cancel" });
    };

    btnA?.addEventListener("click", onA);
    btnB?.addEventListener("click", onB);
    this.unsubscribers.push(() => {
      btnA?.removeEventListener("click", onA);
      btnB?.removeEventListener("click", onB);
    });

    const hint = document.getElementById("hint");
    const mq = window.matchMedia("(min-width: 860px)");
    const updateHint = () => {
      if (!hint) return;
      hint.textContent = mq.matches
        ? "E/Enter: Interagir • Esc: Voltar"
        : "A: Interagir • B: Voltar";
    };
    updateHint();
    mq.addEventListener("change", updateHint);
    this.unsubscribers.push(() => mq.removeEventListener("change", updateHint));
  }

  private clearRepeat(): void {
    if (this.repeatTimer !== null) {
      window.clearInterval(this.repeatTimer);
      this.repeatTimer = null;
    }
    this.activeDir = null;
  }

  destroy(): void {
    this.clearRepeat();
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
  }
}

export function setInteractPulse(active: boolean): void {
  document.getElementById("btnA")?.classList.toggle("is-pulse", active);
}
