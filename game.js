(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // Logical chamber dimensions so the entire playable chamber fits on one screen
  const WORLD = {
    width: 1280,
    height: 720,
    wallThickness: 56,
  };

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    lastTime: 0,
    elapsed: 0,
    running: false,
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    state.dpr = dpr;
    state.width = width;
    state.height = height;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const scaleX = width / WORLD.width;
    const scaleY = height / WORLD.height;
    state.scale = Math.min(scaleX, scaleY);
    state.offsetX = (width - WORLD.width * state.scale) * 0.5;
    state.offsetY = (height - WORLD.height * state.scale) * 0.5;
  }

  function update(dt) {
    state.elapsed += dt;
  }

  function drawCeramicTiles() {
    const pad = WORLD.wallThickness;
    const innerW = WORLD.width - pad * 2;
    const innerH = WORLD.height - pad * 2;
    const tileSize = 48;

    // Base chamber floor/backplate
    ctx.fillStyle = "#261d18";
    ctx.fillRect(pad, pad, innerW, innerH);

    // Glazed ceramic tile grid
    for (let y = pad; y < pad + innerH; y += tileSize) {
      for (let x = pad; x < pad + innerW; x += tileSize) {
        const w = Math.min(tileSize, pad + innerW - x);
        const h = Math.min(tileSize, pad + innerH - y);
        const checker = ((Math.floor(x / tileSize) + Math.floor(y / tileSize)) & 1) === 0;

        ctx.fillStyle = checker ? "#2e241f" : "#29201b";
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

        // Subtle ceramic glaze highlight on top-left edge
        ctx.fillStyle = "rgba(255, 224, 194, 0.04)";
        ctx.fillRect(x + 2, y + 2, w - 4, 3);
      }
    }
  }

  function drawTerracottaWalls() {
    const t = WORLD.wallThickness;
    const w = WORLD.width;
    const h = WORLD.height;

    // Outer terracotta frame
    ctx.fillStyle = "#9c4a2d";
    ctx.fillRect(0, 0, w, t); // Top
    ctx.fillRect(0, h - t, w, t); // Bottom
    ctx.fillRect(0, t, t, h - t * 2); // Left
    ctx.fillRect(w - t, t, t, h - t * 2); // Right

    // Brick courses along top & bottom walls
    const brickW = 64;
    const brickH = t / 2;
    ctx.strokeStyle = "#5c2716";
    ctx.lineWidth = 2;

    for (let row = 0; row < 2; row++) {
      const offset = row % 2 === 0 ? 0 : brickW / 2;
      for (let x = -offset; x < w; x += brickW) {
        // Top wall brick
        ctx.fillStyle = (Math.floor(x / brickW) + row) % 2 === 0 ? "#a95233" : "#934328";
        ctx.fillRect(x + 1, row * brickH + 1, brickW - 2, brickH - 2);
        ctx.strokeRect(x, row * brickH, brickW, brickH);

        // Bottom wall brick
        ctx.fillStyle = (Math.floor(x / brickW) + row) % 2 === 0 ? "#934328" : "#a95233";
        ctx.fillRect(x + 1, h - t + row * brickH + 1, brickW - 2, brickH - 2);
        ctx.strokeRect(x, h - t + row * brickH, brickW, brickH);
      }
    }

    // Brick courses along left & right walls
    const sideBrickH = 56;
    const sideBrickW = t / 2;
    for (let col = 0; col < 2; col++) {
      const offset = col % 2 === 0 ? 0 : sideBrickH / 2;
      for (let y = t - offset; y < h - t; y += sideBrickH) {
        ctx.fillStyle = (Math.floor(y / sideBrickH) + col) % 2 === 0 ? "#a95233" : "#934328";
        ctx.fillRect(col * sideBrickW + 1, y + 1, sideBrickW - 2, sideBrickH - 2);
        ctx.strokeRect(col * sideBrickW, y, sideBrickW, sideBrickH);

        ctx.fillStyle = (Math.floor(y / sideBrickH) + col) % 2 === 0 ? "#934328" : "#a95233";
        ctx.fillRect(w - t + col * sideBrickW + 1, y + 1, sideBrickW - 2, sideBrickH - 2);
        ctx.strokeRect(w - t + col * sideBrickW, y, sideBrickW, sideBrickH);
      }
    }

    // Inner bevel shadow
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(t, t, w - t * 2, h - t * 2);
  }

  function drawKilnHearth(elapsed) {
    const cx = 220;
    const cy = 220;
    const flicker = Math.sin(elapsed * 5.2) * 0.04 + Math.cos(elapsed * 8.7) * 0.03;

    // Warm radial kiln glow
    const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 340);
    glow.addColorStop(0, `rgba(255, 168, 76, ${0.42 + flicker})`);
    glow.addColorStop(0.45, `rgba(224, 98, 36, ${0.18 + flicker * 0.5})`);
    glow.addColorStop(1, "rgba(224, 98, 36, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(WORLD.wallThickness, WORLD.wallThickness, 620, 480);

    // Kiln brick arch
    ctx.fillStyle = "#4d281c";
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 74, Math.PI, 0);
    ctx.lineTo(cx + 74, cy + 84);
    ctx.lineTo(cx - 74, cy + 84);
    ctx.closePath();
    ctx.fill();

    // Inner glowing kiln mouth
    const fireGrad = ctx.createRadialGradient(cx, cy + 40, 8, cx, cy + 40, 58);
    fireGrad.addColorStop(0, "#fff2b2");
    fireGrad.addColorStop(0.45, "#ff8c2b");
    fireGrad.addColorStop(1, "#9e2a14");

    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + 24, 48, Math.PI, 0);
    ctx.lineTo(cx + 48, cy + 80);
    ctx.lineTo(cx - 48, cy + 80);
    ctx.closePath();
    ctx.fill();

    // Hearth sill
    ctx.fillStyle = "#6e3826";
    ctx.fillRect(cx - 86, cy + 80, 172, 16);
  }

  function drawCopperPipe(x1, y1, x2, y2, radius) {
    const isHorizontal = Math.abs(y2 - y1) < 1;
    ctx.save();

    if (isHorizontal) {
      const len = x2 - x1;
      const grad = ctx.createLinearGradient(0, y1 - radius, 0, y1 + radius);
      grad.addColorStop(0, "#70381e");
      grad.addColorStop(0.3, "#e08d58");
      grad.addColorStop(0.55, "#f5b889");
      grad.addColorStop(1, "#5c2b15");

      ctx.fillStyle = grad;
      ctx.fillRect(x1, y1 - radius, len, radius * 2);

      // Pipe flanges
      ctx.fillStyle = "#9b522c";
      ctx.fillRect(x1 + 12, y1 - radius - 4, 10, radius * 2 + 8);
      ctx.fillRect(x2 - 22, y1 - radius - 4, 10, radius * 2 + 8);
    } else {
      const len = y2 - y1;
      const grad = ctx.createLinearGradient(x1 - radius, 0, x1 + radius, 0);
      grad.addColorStop(0, "#70381e");
      grad.addColorStop(0.3, "#e08d58");
      grad.addColorStop(0.55, "#f5b889");
      grad.addColorStop(1, "#5c2b15");

      ctx.fillStyle = grad;
      ctx.fillRect(x1 - radius, y1, radius * 2, len);

      // Pipe flanges
      ctx.fillStyle = "#9b522c";
      ctx.fillRect(x1 - radius - 4, y1 + 12, radius * 2 + 8, 10);
      ctx.fillRect(x1 - radius - 4, y2 - 22, radius * 2 + 8, 10);
    }

    ctx.restore();
  }

  function drawCopperPipeNetwork() {
    // Upper supply pipe
    drawCopperPipe(110, 112, 1170, 112, 12);
    // Vertical drop pipes
    drawCopperPipe(540, 112, 540, 390, 12);
    drawCopperPipe(980, 112, 980, 500, 12);

    // Copper elbow joints
    const joints = [
      [540, 112],
      [980, 112],
    ];
    for (const [jx, jy] of joints) {
      ctx.fillStyle = "#c97442";
      ctx.beginPath();
      ctx.arc(jx, jy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#5c2b15";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawWaterChannels(elapsed) {
    // Lower horizontal water channel + right basin
    const channelY = 510;
    const channelH = 74;
    const channelX = 110;
    const channelW = 1060;

    // Stone/ceramic channel trough
    ctx.fillStyle = "#191513";
    ctx.fillRect(channelX - 8, channelY - 8, channelW + 16, channelH + 16);
    ctx.strokeStyle = "#5e4a3e";
    ctx.lineWidth = 4;
    ctx.strokeRect(channelX - 8, channelY - 8, channelW + 16, channelH + 16);

    // Water body gradient
    const waterGrad = ctx.createLinearGradient(0, channelY, 0, channelY + channelH);
    waterGrad.addColorStop(0, "#2f8ca3");
    waterGrad.addColorStop(0.5, "#1f687d");
    waterGrad.addColorStop(1, "#144657");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(channelX, channelY, channelW, channelH);

    // Animated water ripples
    ctx.save();
    ctx.beginPath();
    ctx.rect(channelX, channelY, channelW, channelH);
    ctx.clip();

    ctx.strokeStyle = "rgba(186, 240, 255, 0.28)";
    ctx.lineWidth = 2;
    const waveSpeed = elapsed * 48;
    for (let row = 0; row < 3; row++) {
      const baseY = channelY + 18 + row * 20;
      ctx.beginPath();
      for (let x = channelX; x <= channelX + channelW; x += 16) {
        const y = baseY + Math.sin((x + waveSpeed + row * 40) * 0.03) * 3;
        if (x === channelX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChamberVignette() {
    const cx = WORLD.width / 2;
    const cy = WORLD.height / 2;
    const vignette = ctx.createRadialGradient(cx, cy, 260, cx, cy, 780);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(12, 8, 6, 0.45)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }

  function render() {
    const { width, height, dpr, scale, offsetX, offsetY, elapsed } = state;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#120e0c";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawCeramicTiles();
    drawKilnHearth(elapsed);
    drawWaterChannels(elapsed);
    drawCopperPipeNetwork();
    drawTerracottaWalls();
    drawChamberVignette();

    ctx.restore();
  }

  function gameLoop(timestamp) {
    if (!state.running) return;

    if (!state.lastTime) {
      state.lastTime = timestamp;
    }

    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
    state.lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function init() {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    state.running = true;
    requestAnimationFrame(gameLoop);
  }

  init();
})();
