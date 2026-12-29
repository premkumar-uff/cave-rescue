(() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusText = document.getElementById("statusText");

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene();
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
    ctx.fillText("CAVE RESCUE", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 16);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px Segoe UI, system-ui, sans-serif";
    ctx.fillText(
      "Phase 2: DPI-Scaled Single-Screen Viewport Ready",
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 20
    );

    if (statusText) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      statusText.textContent = `${LOGICAL_WIDTH}×${LOGICAL_HEIGHT} @ ${dpr}x DPR`;
    }
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
})();
