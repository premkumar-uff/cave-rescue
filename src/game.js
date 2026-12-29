(() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;
  const OFFSET_Y = 20; // leaves clean top strip for compact HUD
  const { TILE_SIZE, COLS, ROWS, LEVELS } = window.CaveLevels;
  const SFX = window.CaveAudio;

  const FIXED_DT = 1 / 60;
  const MAX_FRAME_DT = 0.05;
  const GRAVITY = 1050;
  const MOVE_SPEED = 195;
  const CLIMB_SPEED = 145;
  const JUMP_SPEED = -390;

  const STATE = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY",
  };

  const EQUIPMENT = [
    { key: "rope", label: "ROPE", hotkey: "1", color: "#fbbf24" },
    { key: "drill", label: "DRILL", hotkey: "2", color: "#38bdf8" },
    { key: "medkit", label: "MEDKIT", hotkey: "3", color: "#4ade80" },
  ];

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const statusText = document.getElementById("statusText");

  let gameState = STATE.TITLE;
  let paused = false;
  let levelIndex = 0;
  let levelData = null;
  let tiles = [];
  let ropes = [];
  let explorers = [];
  let switches = [];
  let doors = [];
  let vents = [];
  let particles = [];
  let floatingTexts = [];
  let dust = [];
  let exitPos = { x: 0, y: 0 };

  let charges = { rope: 0, drill: 0, medkit: 0 };
  let selectedSlot = 0;
  let timeLeft = 0;
  let lastTickSec = 0;
  let hitstop = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let gameOverReason = "";
  let totalTimeUsed = 0;
  let elapsed = 0;
  let lastTime = 0;
  let accumulator = 0;
  let stepCooldown = 0;

  const player = {
    x: 80,
    y: 80,
    w: 24,
    h: 32,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    onRope: false,
    coyote: 0,
    hurtTimer: 0,
    hp: 3,
    useCooldown: 0,
  };

  function initDust() {
    dust = Array.from({ length: 28 }, () => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      r: 1 + Math.random() * 1.8,
      vx: -8 + Math.random() * 16,
      vy: 4 + Math.random() * 10,
      alpha: 0.12 + Math.random() * 0.25,
    }));
  }

  function addShake(duration = 0.12, mag = 4) {
    shakeTime = Math.max(shakeTime, duration);
    shakeMag = Math.max(shakeMag, mag);
  }

  function spawnParticles(x, y, color, count = 10, speed = 110) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  function addFloatingText(x, y, text, color = "#fef08a") {
    floatingTexts.push({ x, y, text, color, life: 1.0, vy: -34 });
  }

  function loadLevel(idx) {
    levelIndex = idx;
    levelData = LEVELS[idx];
    tiles = [];
    ropes = [];
    explorers = [];
    particles = [];
    floatingTexts = [];
    switches = levelData.switches.map((s) => ({ ...s, active: false }));
    doors = levelData.doors.map((d) => ({ ...d, open: false }));
    vents = levelData.vents.map((v) => ({ ...v, active: true }));
    charges = { ...levelData.charges };
    selectedSlot = 0;
    timeLeft = levelData.timeLimit;
    lastTickSec = Math.ceil(timeLeft);
    gameOverReason = "";
    paused = false;

    for (let r = 0; r < ROWS; r++) {
      const rowStr = levelData.map[r];
      const rowArr = [];
      for (let c = 0; c < COLS; c++) {
        const ch = rowStr[c] || "#";
        const px = c * TILE_SIZE;
        const py = OFFSET_Y + r * TILE_SIZE;
        if (ch === "S") {
          player.x = px + (TILE_SIZE - player.w) / 2;
          player.y = py + (TILE_SIZE - player.h);
          player.vx = 0;
          player.vy = 0;
          player.hp = 3;
          player.hurtTimer = 0;
          player.facing = 1;
          rowArr.push(".");
        } else if (ch === "E") {
          exitPos = { x: px + TILE_SIZE / 2, y: py + TILE_SIZE / 2 };
          rowArr.push(".");
        } else if (ch === "X") {
          explorers.push({
            x: px + 8,
            y: py + 8,
            w: 24,
            h: 32,
            rescued: false,
            bob: Math.random() * Math.PI * 2,
          });
          rowArr.push(".");
        } else {
          rowArr.push(ch);
        }
      }
      tiles.push(rowArr);
    }

    if (statusText) {
      statusText.textContent = `${levelData.name} | ${levelData.strictCap ? "STRICT CAP" : "GUIDED"}`;
    }
  }

  function startGame() {
    totalTimeUsed = 0;
    loadLevel(0);
    gameState = STATE.PLAYING;
  }

  function restartLevel() {
    loadLevel(levelIndex);
    gameState = STATE.PLAYING;
  }

  function nextLevel() {
    if (levelIndex + 1 < LEVELS.length) {
      loadLevel(levelIndex + 1);
      gameState = STATE.PLAYING;
    } else {
      gameState = STATE.VICTORY;
    }
  }

  function togglePause() {
    if (gameState !== STATE.PLAYING) return;
    paused = !paused;
  }

  function isSolidAt(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return true;
    const ch = tiles[row][col];
    if (ch === "#" || ch === "B") return true;
    for (const d of doors) {
      if (!d.open && col === d.col && row >= d.row && row < d.row + d.h) {
        return true;
      }
    }
    return false;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function playerOverlapsRope() {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    return ropes.some(
      (r) =>
        Math.abs(cx - r.x) < 18 &&
        cy >= r.top - 10 &&
        cy <= r.bottom + 8
    );
  }

  function useEquipment() {
    if (gameState !== STATE.PLAYING || paused || player.useCooldown > 0) return;
    const eq = EQUIPMENT[selectedSlot];
    if (charges[eq.key] <= 0) {
      SFX.empty();
      addFloatingText(player.x + player.w / 2, player.y - 10, `NO ${eq.label}!`, "#f87171");
      player.useCooldown = 0.25;
      return;
    }

    if (eq.key === "rope") {
      const col = Math.floor((player.x + player.w / 2) / TILE_SIZE);
      const startRow = Math.floor((player.y + player.h / 2 - OFFSET_Y) / TILE_SIZE);
      let topRow = startRow;
      while (topRow > 1 && !isSolidAt(col, topRow - 1)) topRow--;
      let bottomRow = startRow;
      while (bottomRow < ROWS - 2 && !isSolidAt(col, bottomRow + 1)) bottomRow++;
      const top = OFFSET_Y + topRow * TILE_SIZE;
      const bottom = OFFSET_Y + (bottomRow + 1) * TILE_SIZE;
      ropes.push({ x: col * TILE_SIZE + TILE_SIZE / 2, top, bottom });
      charges.rope -= 1;
      player.useCooldown = 0.28;
      SFX.rope();
      spawnParticles(col * TILE_SIZE + TILE_SIZE / 2, player.y, "#fbbf24", 8, 60);
      addFloatingText(player.x + player.w / 2, player.y - 12, "ROPE DEPLOYED", "#fbbf24");
    } else if (eq.key === "drill") {
      const targetCol = Math.floor((player.x + player.w / 2 + player.facing * 28) / TILE_SIZE);
      const targetRow = Math.floor((player.y + player.h / 2 - OFFSET_Y) / TILE_SIZE);
      const candidates = [
        [targetCol, targetRow],
        [targetCol, targetRow + 1],
        [Math.floor((player.x + player.w / 2) / TILE_SIZE), targetRow + 1],
      ];
      let broke = false;
      for (const [c, r] of candidates) {
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS && tiles[r][c] === "B") {
          tiles[r][c] = ".";
          const px = c * TILE_SIZE + TILE_SIZE / 2;
          const py = OFFSET_Y + r * TILE_SIZE + TILE_SIZE / 2;
          spawnParticles(px, py, "#94a3b8", 16, 150);
          spawnParticles(px, py, "#38bdf8", 8, 90);
          addFloatingText(px, py - 18, "CLEARED!", "#38bdf8");
          addShake(0.15, 5);
          hitstop = 0.04;
          broke = true;
          break;
        }
      }
      if (broke) {
        charges.drill -= 1;
        SFX.drill();
      } else {
        SFX.empty();
        addFloatingText(player.x + player.w / 2, player.y - 10, "NO ROCK", "#94a3b8");
      }
      player.useCooldown = 0.26;
    } else if (eq.key === "medkit") {
      let rescuedAny = false;
      for (const ex of explorers) {
        if (ex.rescued) continue;
        const dx = ex.x + ex.w / 2 - (player.x + player.w / 2);
        const dy = ex.y + ex.h / 2 - (player.y + player.h / 2);
        if (Math.hypot(dx, dy) < 62) {
          ex.rescued = true;
          rescuedAny = true;
          charges.medkit -= 1;
          SFX.medkit();
          spawnParticles(ex.x + ex.w / 2, ex.y + ex.h / 2, "#4ade80", 18, 120);
          addFloatingText(ex.x + ex.w / 2, ex.y - 10, "+1 RESCUED!", "#4ade80");
          break;
        }
      }
      if (!rescuedAny) {
        SFX.empty();
        addFloatingText(player.x + player.w / 2, player.y - 10, "TOO FAR", "#94a3b8");
      }
      player.useCooldown = 0.3;
    }
  }

  const input = window.CaveInput.createInputManager({
    onPause: () => togglePause(),
    onRestart: () => {
      if (gameState === STATE.PLAYING || gameState === STATE.GAME_OVER) {
        restartLevel();
      } else if (gameState === STATE.VICTORY) {
        startGame();
      }
    },
    onSelectSlot: (slot) => {
      selectedSlot = slot;
    },
    onUse: () => {
      if (gameState === STATE.TITLE) {
        startGame();
      } else if (gameState === STATE.LEVEL_COMPLETE) {
        nextLevel();
      } else if (gameState === STATE.GAME_OVER) {
        restartLevel();
      } else if (gameState === STATE.VICTORY) {
        startGame();
      } else {
        useEquipment();
      }
    },
  });

  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "m") SFX.toggleMute();
  });

  function updatePhysics(dt) {
    const axis = input.getMoveAxis();
    if (axis.x !== 0) player.facing = axis.x;

    player.onRope = playerOverlapsRope();

    if (player.onRope && (axis.y !== 0 || Math.abs(player.vy) < 40)) {
      player.vy = axis.y * CLIMB_SPEED;
      player.vx = axis.x * (MOVE_SPEED * 0.65);
    } else {
      player.vx = axis.x * MOVE_SPEED;
      player.vy = Math.min(player.vy + GRAVITY * dt, 580);
    }

    if (player.grounded) player.coyote = 0.1;
    else player.coyote = Math.max(0, player.coyote - dt);

    if (axis.y < 0 && !player.onRope && player.coyote > 0) {
      player.vy = JUMP_SPEED;
      player.grounded = false;
      player.coyote = 0;
      SFX.jump();
    }

    // Horizontal move + collision
    player.x += player.vx * dt;
    const minRowH = Math.floor((player.y - OFFSET_Y + 2) / TILE_SIZE);
    const maxRowH = Math.floor((player.y + player.h - OFFSET_Y - 2) / TILE_SIZE);
    if (player.vx > 0) {
      const col = Math.floor((player.x + player.w) / TILE_SIZE);
      for (let r = minRowH; r <= maxRowH; r++) {
        if (isSolidAt(col, r)) {
          player.x = col * TILE_SIZE - player.w - 0.01;
          player.vx = 0;
          break;
        }
      }
    } else if (player.vx < 0) {
      const col = Math.floor(player.x / TILE_SIZE);
      for (let r = minRowH; r <= maxRowH; r++) {
        if (isSolidAt(col, r)) {
          player.x = (col + 1) * TILE_SIZE + 0.01;
          player.vx = 0;
          break;
        }
      }
    }

    // Vertical move + collision
    player.grounded = false;
    player.y += player.vy * dt;
    const minColV = Math.floor((player.x + 2) / TILE_SIZE);
    const maxColV = Math.floor((player.x + player.w - 2) / TILE_SIZE);
    if (player.vy >= 0) {
      const row = Math.floor((player.y + player.h - OFFSET_Y) / TILE_SIZE);
      for (let c = minColV; c <= maxColV; c++) {
        if (isSolidAt(c, row)) {
          player.y = OFFSET_Y + row * TILE_SIZE - player.h;
          player.vy = 0;
          player.grounded = true;
          break;
        }
      }
    } else {
      const row = Math.floor((player.y - OFFSET_Y) / TILE_SIZE);
      for (let c = minColV; c <= maxColV; c++) {
        if (isSolidAt(c, row)) {
          player.y = OFFSET_Y + (row + 1) * TILE_SIZE;
          player.vy = 0;
          break;
        }
      }
    }

    if (player.grounded && Math.abs(player.vx) > 20) {
      stepCooldown -= dt;
      if (stepCooldown <= 0) {
        SFX.step();
        stepCooldown = 0.24;
      }
    }
  }

  function updateWorld(dt) {
    // Switches
    for (const sw of switches) {
      if (sw.active) continue;
      const sx = sw.col * TILE_SIZE;
      const sy = OFFSET_Y + sw.row * TILE_SIZE;
      if (rectsOverlap(player, { x: sx + 4, y: sy + 18, w: TILE_SIZE - 8, h: 22 })) {
        sw.active = true;
        SFX.switchOn();
        spawnParticles(sx + TILE_SIZE / 2, sy + 24, sw.color, 12, 90);
        addFloatingText(sx + TILE_SIZE / 2, sy, `${sw.label} ON`, sw.color);
        for (const d of doors) {
          if (d.id === sw.id && !d.open) {
            d.open = true;
            SFX.doorOpen();
            addShake(0.18, 4);
            addFloatingText(d.col * TILE_SIZE + 20, OFFSET_Y + d.row * TILE_SIZE, "GATE OPEN!", d.color);
          }
        }
        for (const v of vents) {
          if (v.id === sw.id) {
            v.active = false;
            addFloatingText(v.col * TILE_SIZE + 20, OFFSET_Y + v.row * TILE_SIZE, "VENT OFF", "#4ade80");
          }
        }
      }
    }

    // Gas vent hazards
    for (const v of vents) {
      if (!v.active) continue;
      const vx = v.col * TILE_SIZE;
      const vy = OFFSET_Y + v.row * TILE_SIZE;
      if (
        player.hurtTimer <= 0 &&
        rectsOverlap(player, { x: vx + 4, y: vy + 4, w: TILE_SIZE - 8, h: TILE_SIZE - 8 })
      ) {
        player.hp -= 1;
        player.hurtTimer = 1.1;
        SFX.hurt();
        addShake(0.22, 6);
        addFloatingText(player.x + 12, player.y - 10, "GAS! -1 HP", "#f87171");
        spawnParticles(player.x + 12, player.y + 12, "#22c55e", 14, 100);
        if (player.hp <= 0) {
          gameState = STATE.GAME_OVER;
          gameOverReason = "Overcome by toxic cave gas";
          SFX.lose();
          return;
        }
      }
    }

    // Check exit condition
    const allRescued = explorers.every((e) => e.rescued);
    if (allRescued) {
      const dist = Math.hypot(
        player.x + player.w / 2 - exitPos.x,
        player.y + player.h / 2 - exitPos.y
      );
      if (dist < 30) {
        totalTimeUsed += levelData.timeLimit - timeLeft;
        SFX.win();
        gameState = levelIndex + 1 < LEVELS.length ? STATE.LEVEL_COMPLETE : STATE.VICTORY;
      }
    }
  }

  function update(dt) {
    elapsed += dt;
    for (const d of dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > LOGICAL_HEIGHT) d.y = -4;
      if (d.x < 0) d.x = LOGICAL_WIDTH;
      if (d.x > LOGICAL_WIDTH) d.x = 0;
    }

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      return;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const t = floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) floatingTexts.splice(i, 1);
    }

    if (gameState !== STATE.PLAYING || paused) {
      input.endFrame();
      return;
    }

    if (player.useCooldown > 0) player.useCooldown -= dt;
    if (player.hurtTimer > 0) player.hurtTimer -= dt;

    timeLeft = Math.max(0, timeLeft - dt);
    const sec = Math.ceil(timeLeft);
    if (sec <= 10 && sec > 0 && sec !== lastTickSec) {
      SFX.tick();
    }
    lastTickSec = sec;
    if (timeLeft <= 0) {
      gameState = STATE.GAME_OVER;
      gameOverReason = "Oxygen timer expired!";
      SFX.lose();
      input.endFrame();
      return;
    }

    updatePhysics(dt);
    updateWorld(dt);
    input.endFrame();
  }

  function drawTile(c, r, ch) {
    const x = c * TILE_SIZE;
    const y = OFFSET_Y + r * TILE_SIZE;
    if (ch === "#") {
      ctx.fillStyle = "#263042";
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = "#334155";
      ctx.fillRect(x, y, TILE_SIZE, 5);
      ctx.strokeStyle = "#18202c";
      ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
    } else if (ch === "B") {
      ctx.fillStyle = "#5c4d3c";
      ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeStyle = "#3b2f24";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      // Cracks hinting Drill usage
      ctx.strokeStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 8);
      ctx.lineTo(x + 22, y + 20);
      ctx.lineTo(x + 16, y + 32);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  function drawScene() {
    ctx.save();
    if (shakeTime > 0) {
      const dx = (Math.random() - 0.5) * shakeMag * 2;
      const dy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(dx, dy);
    }

    // Background cave gradient
    const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bg.addColorStop(0, "#0e131d");
    bg.addColorStop(1, "#182030");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Ambient dust
    for (const d of dust) {
      ctx.fillStyle = `rgba(226, 232, 240, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (levelData) {
      // Tiles
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          drawTile(c, r, tiles[r][c]);
        }
      }

      // Doors
      for (const d of doors) {
        if (d.open) continue;
        const x = d.col * TILE_SIZE + 6;
        const y = OFFSET_Y + d.row * TILE_SIZE;
        ctx.fillStyle = d.color;
        ctx.fillRect(x, y, TILE_SIZE - 12, d.h * TILE_SIZE);
        ctx.fillStyle = "rgba(15,23,42,0.5)";
        ctx.fillRect(x + 6, y + 6, TILE_SIZE - 24, d.h * TILE_SIZE - 12);
      }

      // Switches
      for (const sw of switches) {
        const x = sw.col * TILE_SIZE;
        const y = OFFSET_Y + sw.row * TILE_SIZE;
        ctx.fillStyle = sw.active ? "#4ade80" : sw.color;
        ctx.fillRect(x + 6, y + (sw.active ? 32 : 26), TILE_SIZE - 12, sw.active ? 8 : 14);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 9px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(sw.label, x + TILE_SIZE / 2, y + 19);
      }

      // Gas vents
      for (const v of vents) {
        if (!v.active) continue;
        const x = v.col * TILE_SIZE;
        const y = OFFSET_Y + v.row * TILE_SIZE;
        const pulse = 0.25 + 0.2 * Math.sin(elapsed * 6);
        ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = "#86efac";
        ctx.font = "bold 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("GAS", x + TILE_SIZE / 2, y + 24);
      }

      // Ropes
      for (const rp of ropes) {
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(rp.x, rp.top);
        ctx.lineTo(rp.x, rp.bottom);
        ctx.stroke();
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 2;
        for (let y = rp.top + 10; y < rp.bottom; y += 14) {
          ctx.beginPath();
          ctx.moveTo(rp.x - 5, y);
          ctx.lineTo(rp.x + 5, y);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
      }

      // Exit beacon
      const allRescued = explorers.every((e) => e.rescued);
      const exPulse = 0.6 + 0.4 * Math.sin(elapsed * 5);
      ctx.fillStyle = allRescued ? `rgba(74, 222, 128, ${exPulse})` : "rgba(148, 163, 184, 0.35)";
      ctx.beginPath();
      ctx.arc(exitPos.x, exitPos.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = allRescued ? "#052e16" : "#e2e8f0";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EXIT", exitPos.x, exitPos.y + 4);

      // Trapped explorers
      for (const ex of explorers) {
        if (ex.rescued) continue;
        const bob = Math.sin(elapsed * 4 + ex.bob) * 2;
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(ex.x, ex.y + 10 + bob, ex.w, 22);
        ctx.fillStyle = "#fed7aa";
        ctx.beginPath();
        ctx.arc(ex.x + ex.w / 2, ex.y + 7 + bob, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f43f5e";
        ctx.font = "bold 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("HELP!", ex.x + ex.w / 2, ex.y - 4 + bob);
      }

      // Guided prompts
      if (gameState === STATE.PLAYING && levelData.prompts) {
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        for (const pr of levelData.prompts) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          const w = ctx.measureText(pr.text).width + 12;
          ctx.fillRect(pr.x - w / 2, pr.y - 12, w, 18);
          ctx.fillStyle = "#fde68a";
          ctx.fillText(pr.text, pr.x, pr.y + 1);
        }
      }

      // Rescuer sprite
      if (player.hurtTimer <= 0 || Math.floor(elapsed * 16) % 2 === 0) {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(player.x, player.y + 10, player.w, player.h - 10);
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(player.x + player.w / 2, player.y + 8, 8, 0, Math.PI * 2);
        ctx.fill();
        // Helmet & lamp
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(player.x + 3, player.y - 2, player.w - 6, 7);
        ctx.fillStyle = "#fef08a";
        const lampX = player.facing > 0 ? player.x + player.w - 2 : player.x - 4;
        ctx.fillRect(lampX, player.y + 1, 6, 4);
      }

      // Warm headlamp cone glow
      const glow = ctx.createRadialGradient(
        player.x + player.w / 2 + player.facing * 20,
        player.y + 8,
        8,
        player.x + player.w / 2 + player.facing * 20,
        player.y + 8,
        150
      );
      glow.addColorStop(0, "rgba(254, 240, 138, 0.14)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating texts
      ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      for (const t of floatingTexts) {
        ctx.globalAlpha = Math.max(0, t.life);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;

      drawHUD();
    }

    if (gameState !== STATE.PLAYING || paused) {
      drawOverlay();
    }

    ctx.restore();
  }

  function drawHUD() {
    ctx.fillStyle = "rgba(10, 14, 22, 0.92)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 32);

    const rescued = explorers.filter((e) => e.rescued).length;
    const swOn = switches.filter((s) => s.active).length;

    ctx.font = "bold 12px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#f59e0b";
    ctx.fillText(`LVL ${levelData.id}${levelData.strictCap ? " [CAP]" : ""}`, 12, 20);

    ctx.fillStyle = "#4ade80";
    ctx.fillText(`SAVED ${rescued}/${explorers.length}`, 106, 20);

    ctx.fillStyle = "#f87171";
    ctx.fillText(`HP ${player.hp}/3`, 204, 20);

    if (switches.length > 0) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`SW ${swOn}/${switches.length}`, 268, 20);
    }

    // O2 / Timer
    const pct = Math.max(0, timeLeft / levelData.timeLimit);
    ctx.fillStyle = timeLeft <= 15 ? "#f87171" : "#e2e8f0";
    ctx.fillText(`O2 ${Math.ceil(timeLeft)}s`, 340, 20);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(410, 10, 110, 12);
    ctx.fillStyle = timeLeft <= 15 ? "#ef4444" : "#38bdf8";
    ctx.fillRect(410, 10, Math.round(110 * pct), 12);

    // Equipment hotbar
    let hx = 560;
    EQUIPMENT.forEach((eq, idx) => {
      const active = idx === selectedSlot;
      ctx.fillStyle = active ? "rgba(245, 158, 11, 0.25)" : "rgba(30, 41, 59, 0.8)";
      ctx.fillRect(hx, 4, 118, 24);
      ctx.strokeStyle = active ? eq.color : "#334155";
      ctx.strokeRect(hx + 0.5, 4.5, 117, 23);
      ctx.fillStyle = charges[eq.key] > 0 ? eq.color : "#64748b";
      ctx.fillText(`[${eq.hotkey}] ${eq.label}:${charges[eq.key]}`, hx + 8, 20);
      hx += 126;
    });
  }

  function drawOverlay() {
    ctx.fillStyle = "rgba(8, 12, 20, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.textAlign = "center";

    if (gameState === STATE.TITLE) {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 46px Segoe UI, system-ui, sans-serif";
      ctx.fillText("CAVE RESCUE", LOGICAL_WIDTH / 2, 195);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "18px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Rapidly deploy equipment to reach trapped explorers.", LOGICAL_WIDTH / 2, 238);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "14px Consolas, monospace";
      ctx.fillText("WASD/Arrows: Move & Jump   |   1-3: Equip   |   Space/E: Use   |   P: Pause   |   R: Restart", LOGICAL_WIDTH / 2, 286);
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 20px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Press SPACE or E to Start Rescue", LOGICAL_WIDTH / 2, 345);
    } else if (paused) {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
      ctx.fillText("PAUSED", LOGICAL_WIDTH / 2, 245);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "16px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Press P to resume  |  R to restart level", LOGICAL_WIDTH / 2, 285);
    } else if (gameState === STATE.LEVEL_COMPLETE) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 38px Segoe UI, system-ui, sans-serif";
      ctx.fillText("LEVEL COMPLETE!", LOGICAL_WIDTH / 2, 215);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "17px Consolas, monospace";
      ctx.fillText(
        `Time Left: ${Math.ceil(timeLeft)}s  |  Equipment Left: R:${charges.rope} D:${charges.drill} M:${charges.medkit}`,
        LOGICAL_WIDTH / 2,
        260
      );
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 18px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Press SPACE / E for Next Level", LOGICAL_WIDTH / 2, 315);
    } else if (gameState === STATE.GAME_OVER) {
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 40px Segoe UI, system-ui, sans-serif";
      ctx.fillText("RESCUE FAILED", LOGICAL_WIDTH / 2, 215);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "17px Segoe UI, system-ui, sans-serif";
      ctx.fillText(gameOverReason, LOGICAL_WIDTH / 2, 258);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 18px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Press SPACE / E or R to Retry", LOGICAL_WIDTH / 2, 312);
    } else if (gameState === STATE.VICTORY) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 42px Segoe UI, system-ui, sans-serif";
      ctx.fillText("ALL EXPLORERS SAVED!", LOGICAL_WIDTH / 2, 210);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "17px Consolas, monospace";
      ctx.fillText(`Total Mission Time: ${totalTimeUsed.toFixed(1)}s`, LOGICAL_WIDTH / 2, 256);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 18px Segoe UI, system-ui, sans-serif";
      ctx.fillText("Press SPACE / E to Play Again", LOGICAL_WIDTH / 2, 312);
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

    accumulator += dt;
    while (accumulator >= FIXED_DT) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    drawScene();
    requestAnimationFrame(frame);
  }

  window.CaveRescue = {
    startGame,
    restartLevel,
    togglePause,
    getState: () => ({
      gameState,
      level: levelData ? levelData.id : 0,
      timeLeft: Number(timeLeft.toFixed(1)),
      rescued: explorers.filter((e) => e.rescued).length,
      totalExplorers: explorers.length,
      charges: { ...charges },
      hp: player.hp,
    }),
  };

  window.addEventListener("resize", resizeCanvas);
  initDust();
  resizeCanvas();
  loadLevel(0);
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
