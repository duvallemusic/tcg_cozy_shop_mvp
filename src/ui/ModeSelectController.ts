export type ModeChoice = "game" | "catalog";

export class ModeSelectController {
  constructor(
    private readonly root: HTMLElement,
    private readonly onChoose: (mode: ModeChoice) => void
  ) {}

  mount(): void {
    this.root.hidden = false;
    this.root.setAttribute("aria-hidden", "false");
    this.root.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode as ModeChoice | undefined;
        if (mode === "game" || mode === "catalog") {
          this.hide();
          this.onChoose(mode);
        }
      });
    });
    window.setTimeout(() => {
      this.root.querySelector<HTMLButtonElement>("[data-mode='game']")?.focus();
    }, 0);
  }

  hide(): void {
    this.root.hidden = true;
    this.root.setAttribute("aria-hidden", "true");
  }

  show(): void {
    this.root.hidden = false;
    this.root.setAttribute("aria-hidden", "false");
  }
}
