/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from "vitest";
import { appEvents } from "../events/appEvents";
import { handleSceneUiToGame } from "./handleUiToGame";

describe("handleSceneUiToGame", () => {
  it("does not re-emit cancel (avoids infinite recursion)", () => {
    const seen: string[] = [];
    const handlers = {
      lock: vi.fn(),
      unlock: vi.fn(),
      move: vi.fn(),
      interact: vi.fn(),
    };

    const off = appEvents.on("ui-to-game", (ev) => {
      seen.push(ev.type);
      handleSceneUiToGame(ev, handlers);
    });

    appEvents.emit("ui-to-game", { type: "cancel" });

    expect(seen).toEqual(["cancel"]);
    expect(handlers.lock).not.toHaveBeenCalled();
    expect(handlers.interact).not.toHaveBeenCalled();
    off();
  });

  it("routes move, interact and menu lock lifecycle", () => {
    const handlers = {
      lock: vi.fn(),
      unlock: vi.fn(),
      move: vi.fn(),
      interact: vi.fn(),
    };

    handleSceneUiToGame({ type: "menu-opened" }, handlers);
    handleSceneUiToGame({ type: "move", direction: "left" }, handlers);
    handleSceneUiToGame({ type: "interact" }, handlers);
    handleSceneUiToGame({ type: "menu-closed" }, handlers);
    handleSceneUiToGame({ type: "cancel" }, handlers);

    expect(handlers.lock).toHaveBeenCalledOnce();
    expect(handlers.move).toHaveBeenCalledWith("left");
    expect(handlers.interact).toHaveBeenCalledOnce();
    expect(handlers.unlock).toHaveBeenCalledOnce();
  });
});
