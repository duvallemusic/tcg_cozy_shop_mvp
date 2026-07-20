import Phaser from "phaser";
import { appEvents } from "./events/appEvents";
import { analytics } from "./services/AnalyticsService";
import { catalogService } from "./services/CatalogService";
import { ShopScene } from "./game/ShopScene";
import { CartBadgeController } from "./ui/CartBadgeController";
import { InputController } from "./ui/InputController";
import { MenuController } from "./ui/MenuController";
import { ModeSelectController } from "./ui/ModeSelectController";

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento #${id} não encontrado`);
  return el as T;
}

let game: Phaser.Game | null = null;

function startGame(): void {
  if (game) return;
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    backgroundColor: "#0b0f14",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 640,
      height: 480,
    },
    render: {
      pixelArt: true,
      roundPixels: true,
    },
    scene: [ShopScene],
  });
}

async function bootstrap(): Promise<void> {
  analytics.track("session_started");

  const menu = new MenuController({
    root: requireEl("uiRoot"),
    backdrop: requireEl("uiBackdrop"),
    modal: requireEl("uiModal"),
    title: requireEl("uiTitle"),
    panel: requireEl("uiPanel"),
    hint: requireEl("uiHint"),
    btnA: requireEl<HTMLButtonElement>("uiBtnA"),
    btnB: requireEl<HTMLButtonElement>("uiBtnB"),
    live: requireEl("cartLive"),
  });
  menu.mount();

  const badge = new CartBadgeController(
    requireEl<HTMLButtonElement>("cartBadge"),
    requireEl("cartLive"),
    () => {
      void menu.openCart();
    }
  );
  badge.mount();

  const input = new InputController(() => menu.open);
  input.mount();

  void catalogService.load();

  const modeSelect = new ModeSelectController(requireEl("modeSelect"), async (mode) => {
    analytics.track("mode_selected", { mode });
    if (mode === "game") {
      startGame();
      return;
    }
    await menu.openCatalogBrowser();
  });
  modeSelect.mount();

  appEvents.on("ui-to-game", (ev) => {
    if (ev.type === "menu-closed" && !game) {
      modeSelect.show();
    }
  });
}

void bootstrap();
