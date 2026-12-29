(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusText = document.getElementById("statusText");

  function renderScaffold() {
    ctx.fillStyle = "#121720";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#2c3749";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CAVE RESCUE", canvas.width / 2, canvas.height / 2 - 16);

    ctx.fillStyle = "#8fa0b8";
    ctx.font = "16px Segoe UI, system-ui, sans-serif";
    ctx.fillText(
      "Phase 1: Project Scaffold Initialized",
      canvas.width / 2,
      canvas.height / 2 + 22
    );

    if (statusText) {
      statusText.textContent = "Scaffold Loaded";
    }
  }

  renderScaffold();
})();
