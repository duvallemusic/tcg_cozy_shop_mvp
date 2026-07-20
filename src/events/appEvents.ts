import type { Direction, InteractionTarget } from "../types/map";

export type GameToUiEvent =
  | { type: "open-menu"; zoneId: string; title: string }
  | { type: "interaction-changed"; target: InteractionTarget | null }
  | { type: "cart-updated"; count: number; total: number };

export type UiToGameEvent =
  | { type: "menu-opened" }
  | { type: "menu-closed" }
  | { type: "move"; direction: Direction }
  | { type: "interact" }
  | { type: "cancel" };

export type AppEventMap = {
  "game-to-ui": GameToUiEvent;
  "ui-to-game": UiToGameEvent;
  "cart-changed": { count: number; total: number };
};

type Handler<T> = (detail: T) => void;

function emit<K extends keyof AppEventMap>(name: K, detail: AppEventMap[K]): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

function on<K extends keyof AppEventMap>(name: K, handler: Handler<AppEventMap[K]>): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = (ev: Event) => {
    handler((ev as CustomEvent<AppEventMap[K]>).detail);
  };
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}

export const appEvents = { emit, on };
