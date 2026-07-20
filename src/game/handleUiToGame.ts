import type { Direction } from "../types/map";
import type { UiToGameEvent } from "../events/appEvents";

export type SceneUiHandlers = {
  lock: () => void;
  unlock: () => void;
  move: (direction: Direction) => void;
  interact: () => void;
};

/**
 * Aplica eventos UI→Game na cena.
 * `cancel` é intencionalmente ignorado — o MenuController já consome o evento.
 * Reemitir cancel aqui causaria recursão infinita.
 */
export function handleSceneUiToGame(ev: UiToGameEvent, handlers: SceneUiHandlers): void {
  if (ev.type === "menu-opened") handlers.lock();
  if (ev.type === "menu-closed") handlers.unlock();
  if (ev.type === "move") handlers.move(ev.direction);
  if (ev.type === "interact") handlers.interact();
}
