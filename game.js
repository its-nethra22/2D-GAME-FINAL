(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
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

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt) {
    state.elapsed += dt;
  }

  function render() {
    const { width, height, elapsed } = state;

    ctx.fillStyle = "#161210";
    ctx.fillRect(0, 0, width, height);

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2);
    ctx.fillStyle = `rgba(232, 138, 68, ${0.12 + pulse * 0.08})`;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f4ece1";
    ctx.font = "600 28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Kiln-Glaze Archimedes", width / 2, height / 2 - 12);

    ctx.fillStyle = "#b8a99a";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText("Canvas & Game Loop Ready", width / 2, height / 2 + 18);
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
