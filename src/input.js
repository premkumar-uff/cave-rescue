(() => {
  const PREVENT_DEFAULT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    " ",
    "Spacebar",
  ]);

  function createInputManager(callbacks = {}) {
    const held = new Set();
    const justPressed = new Set();

    function normalizeKey(event) {
      if (event.code === "Space") return "Space";
      return event.key.length === 1 ? event.key.toLowerCase() : event.key;
    }

    function onKeyDown(event) {
      if (PREVENT_DEFAULT_KEYS.has(event.key) || event.code === "Space") {
        event.preventDefault();
      }
      const key = normalizeKey(event);
      if (!held.has(key)) {
        justPressed.add(key);

        if (key === "p" && callbacks.onPause) callbacks.onPause();
        if (key === "r" && callbacks.onRestart) callbacks.onRestart();
        if ((key === "1" || key === "2" || key === "3") && callbacks.onSelectSlot) {
          callbacks.onSelectSlot(Number(key) - 1);
        }
        if ((key === "Space" || key === "e") && callbacks.onUse) {
          callbacks.onUse();
        }
      }
      held.add(key);
    }

    function onKeyUp(event) {
      held.delete(normalizeKey(event));
    }

    function onBlur() {
      held.clear();
      justPressed.clear();
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return {
      isDown: (...keys) => keys.some((k) => held.has(k)),
      wasPressed: (...keys) => keys.some((k) => justPressed.has(k)),
      getMoveAxis() {
        const left = held.has("a") || held.has("ArrowLeft") ? 1 : 0;
        const right = held.has("d") || held.has("ArrowRight") ? 1 : 0;
        const up = held.has("w") || held.has("ArrowUp") ? 1 : 0;
        const down = held.has("s") || held.has("ArrowDown") ? 1 : 0;
        return { x: right - left, y: down - up };
      },
      getActiveKeys: () => Array.from(held),
      endFrame: () => justPressed.clear(),
      destroy() {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
      },
    };
  }

  window.CaveInput = { createInputManager };
})();
