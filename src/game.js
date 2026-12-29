(() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusText = document.getElementById("statusText");

  const FIXED_DT = 1 / 60;
  const MAX_FRAME_DT = 0.05;

  const loop = {
    rafId: null,
    lastTime: 0,
    accumulator: 0,
    elapsed: 0,
    paused: false,
    ticks: 0,
    fps: 0,
    fpsFrames: 0,
    fpsTimer: 0,
  };

  let selectedSlot = 0;
  let lastAction = "none";

  const input = window.CaveInput.createInputManager({
    onPause: () => togglePause(),
    onRestart: () => {
      resetLoop();
      lastAction = "restart";
    },
    onSelectSlot: (slot) => {
      selectedSlot = slot;
      lastAction = `equip #${slot + 1}`;
    },
    onUse: () => {
      lastAction = `use #${selectedSlot + 1}`;
    },
  });

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene();
  }

  function resetLoop() {
    loop.accumulator = 0;
    loop.elapsed = 0;
    loop.ticks = 0;
    loop.paused = false;
    loop.lastTime = performance.now();
  }

  function togglePause() {
    loop.paused = !loop.paused;
    if (!loop.paused) {
      loop.lastTime = performance.now();
    }
  }

  function update(dt) {
    loop.elapsed += dt;
    loop.ticks += 1;
    input.endFrame();
  }

  function drawCaveBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    grad.addColorStop(0, "#10151f");
    grad.addColorStop(0.55, "#19202d");
    grad.addColorStop(1, "#0d1118");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle cavern grid for spatial reference
    ctx.strokeStyle = "rgba(143, 160, 184, 0.06)";
    ctx.lineWidth = 1;
    const tile = 40;
    for (let x = tile; x < LOGICAL_WIDTH; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = tile; y < LOGICAL_HEIGHT; y += tile) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Outer cave rock frame
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, LOGICAL_WIDTH - 24, LOGICAL_HEIGHT - 24);
  }

  function renderScene() {
    drawCaveBackground();

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CAVE RESCUE", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 24);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px Segoe UI, system-ui, sans-serif";
    ctx.fillText(
      `Phase 4: Input Manager (${loop.paused ? "PAUSED" : "RUNNING"})`,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 12
    );

    const axis = input.getMoveAxis();
    ctx.fillStyle = "#64748b";
    ctx.font = "14px Consolas, monospace";
    ctx.fillText(
      `axis=(${axis.x},${axis.y})  slot=#${selectedSlot + 1}  last=${lastAction}  fps=${loop.fps}`,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 40
    );

    ctx.fillStyle = "#475569";
    ctx.font = "12px Segoe UI, system-ui, sans-serif";
    ctx.fillText(
      "WASD/Arrows: Move  |  1-3: Equip  |  Space/E: Use  |  P: Pause  |  R: Restart",
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 72
    );

    if (statusText) {
      statusText.textContent = `${loop.fps} FPS | ${loop.paused ? "Paused" : "Running"}`;
    }
  }

  function frame(now) {
    const rawDt = (now - loop.lastTime) / 1000;
    loop.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

    if (!loop.paused) {
      loop.accumulator += dt;
      while (loop.accumulator >= FIXED_DT) {
        update(FIXED_DT);
        loop.accumulator -= FIXED_DT;
      }
    }

    loop.fpsFrames += 1;
    loop.fpsTimer += rawDt;
    if (loop.fpsTimer >= 0.5) {
      loop.fps = Math.round(loop.fpsFrames / loop.fpsTimer);
      loop.fpsFrames = 0;
      loop.fpsTimer = 0;
    }

    renderScene();
    loop.rafId = requestAnimationFrame(frame);
  }

  window.CaveRescue = {
    resetLoop,
    togglePause,
    getLoopState: () => ({ ...loop }),
  };

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  resetLoop();
  loop.rafId = requestAnimationFrame(frame);
})();
