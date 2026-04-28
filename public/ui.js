(function () {
  const repeatMs = 90;
  let repeatTimer = null;
  let activeDir = null;

  function emit(detail) {
    window.dispatchEvent(new CustomEvent("pad", { detail }));
  }

  function startRepeat(dir) {
    activeDir = dir;
    emit({ type: "move", dir });

    stopRepeat();
    repeatTimer = setInterval(() => {
      emit({ type: "move", dir: activeDir });
    }, repeatMs);
  }

  function stopRepeat() {
    if (repeatTimer) clearInterval(repeatTimer);
    repeatTimer = null;
    activeDir = null;
  }

  document.querySelectorAll(".dpad__btn").forEach((btn) => {
    const dir = btn.getAttribute("data-dir");

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      startRepeat(dir);
    });

    btn.addEventListener("pointerup", (e) => {
      e.preventDefault();
      stopRepeat();
    });

    btn.addEventListener("pointercancel", (e) => {
      e.preventDefault();
      stopRepeat();
    });

    btn.addEventListener("pointerleave", () => {
      stopRepeat();
    });
  });

  const btnA = document.getElementById("btnA");
  const btnB = document.getElementById("btnB");

  btnA?.addEventListener("click", (e) => {
    e.preventDefault();
    emit({ type: "A" });
  });

  btnB?.addEventListener("click", (e) => {
    e.preventDefault();
    emit({ type: "B" });
  });

  const hint = document.getElementById("hint");
  const isDesktop = window.matchMedia("(min-width: 860px)");
  function updateHint() {
    if (!hint) return;
    hint.textContent = isDesktop.matches
      ? "E/Enter: Interagir • Esc: Voltar"
      : "A: Interagir • B: Voltar";
  }
  updateHint();
  isDesktop.addEventListener?.("change", updateHint);
})();
