(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const GAME_STATES = Object.freeze({
    TITLE: "title",
    PLAYING: "playing",
    PAUSED: "paused",
    VICTORY: "victory",
    DEFEAT: "defeat",
  });

  const ORIENTATIONS = 4; // 0: Right, 1: Down, 2: Left, 3: Up

  function orientationToAngle(orientation) {
    return (orientation * Math.PI) / 2;
  }

  function isNodeAligned(node) {
    if (node.validOrientations) {
      return node.validOrientations.includes(node.orientation);
    }
    return node.orientation === node.targetOrientation;
  }

  function circleRectOverlap(cx, cy, r, rect) {
    const closestX = Math.max(rect.left, Math.min(cx, rect.right));
    const closestY = Math.max(rect.top, Math.min(cy, rect.bottom));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  function circleCircleOverlap(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const rad = r1 + r2;
    return dx * dx + dy * dy <= rad * rad;
  }

  function hitsSolidWall(cx, cy, r) {
    return CHAMBER_COLLIDERS.some((wall) => circleRectOverlap(cx, cy, r, wall));
  }

  // Logical chamber dimensions so the entire playable chamber fits on one screen
  const WORLD = {
    width: 1280,
    height: 720,
    wallThickness: 56,
  };

  const LEVELS = [
    {
      id: 1,
      name: "Level 1 — Tutorial Chamber",
      thermalCracksEnabled: false,
      spotlightEnabled: false,
      pressureEnabled: false,
      targetDeliveries: 5,
      chamber: {
        reservoir: {
          x: 110,
          y: 520,
          width: 260,
          height: 110,
          bounds: { left: 110, top: 520, right: 370, bottom: 630 },
        },
        channels: [
          { id: "ch-0", x: 370, y: 545, width: 130, height: 44, bounds: { left: 370, top: 545, right: 500, bottom: 589 } },
          { id: "ch-1", x: 500, y: 380, width: 290, height: 44, bounds: { left: 500, top: 380, right: 790, bottom: 424 } },
          { id: "ch-2", x: 790, y: 205, width: 130, height: 44, bounds: { left: 790, top: 205, right: 920, bottom: 249 } },
        ],
        cistern: {
          x: 920,
          y: 150,
          width: 250,
          height: 130,
          bounds: { left: 920, top: 150, right: 1170, bottom: 280 },
        },
      },
      pumps: [
        { id: 1, x: 500, y: 484, radius: 36, orientation: 1, targetOrientation: 0 },
        { id: 2, x: 790, y: 314, radius: 36, orientation: 2, targetOrientation: 0 },
      ],
    },
    {
      id: 2,
      name: "Level 2 — Kiln Finale",
      thermalCracksEnabled: true,
      spotlightEnabled: true,
      pressureEnabled: true,
      targetDeliveries: 6,
      chamber: {
        reservoir: {
          x: 96,
          y: 530,
          width: 210,
          height: 100,
          bounds: { left: 96, top: 530, right: 306, bottom: 630 },
        },
        channels: [
          { id: "ch-0", x: 306, y: 552, width: 114, height: 42, bounds: { left: 306, top: 552, right: 420, bottom: 594 } },
          { id: "ch-1", x: 420, y: 420, width: 230, height: 42, bounds: { left: 420, top: 420, right: 650, bottom: 462 } },
          { id: "ch-2", x: 650, y: 290, width: 230, height: 42, bounds: { left: 650, top: 290, right: 880, bottom: 332 } },
          { id: "ch-3", x: 880, y: 175, width: 100, height: 42, bounds: { left: 880, top: 175, right: 980, bottom: 217 } },
        ],
        cistern: {
          x: 980,
          y: 120,
          width: 210,
          height: 125,
          bounds: { left: 980, top: 120, right: 1190, bottom: 245 },
        },
      },
      pumps: [
        { id: 1, x: 420, y: 506, radius: 34, orientation: 1, targetOrientation: 0 },
        { id: 2, x: 650, y: 376, radius: 34, orientation: 3, targetOrientation: 0 },
        { id: 3, x: 880, y: 254, radius: 34, orientation: 2, targetOrientation: 0 },
      ],
    },
    {
      id: 3,
      name: "Level 3 — Twin Cisterns",
      thermalCracksEnabled: true,
      spotlightEnabled: true,
      pressureEnabled: true,
      targetDeliveries: 6, // 3 per cistern
      chamber: {
        reservoir: {
          x: 520,
          y: 535,
          width: 240,
          height: 95,
          bounds: { left: 520, top: 535, right: 760, bottom: 630 },
        },
        channels: [
          { id: "ch-feed", x: 590, y: 470, width: 100, height: 38, bounds: { left: 590, top: 470, right: 690, bottom: 508 } },
          { id: "ch-left", x: 340, y: 350, width: 260, height: 38, bounds: { left: 340, top: 350, right: 600, bottom: 388 } },
          { id: "ch-right", x: 680, y: 350, width: 260, height: 38, bounds: { left: 680, top: 350, right: 940, bottom: 388 } },
          { id: "ch-left-top", x: 240, y: 175, width: 100, height: 38, bounds: { left: 240, top: 175, right: 340, bottom: 213 } },
          { id: "ch-right-top", x: 940, y: 175, width: 100, height: 38, bounds: { left: 940, top: 175, right: 1040, bottom: 213 } },
        ],
        cisterns: [
          {
            id: "left",
            x: 90,
            y: 120,
            width: 150,
            height: 115,
            bounds: { left: 90, top: 120, right: 240, bottom: 235 },
          },
          {
            id: "right",
            x: 1040,
            y: 120,
            width: 150,
            height: 115,
            bounds: { left: 1040, top: 120, right: 1190, bottom: 235 },
          },
        ],
      },
      pumps: [
        { id: 1, x: 640, y: 425, radius: 34, orientation: 1, targetOrientation: 0, validOrientations: [0, 2] },
        { id: 2, x: 340, y: 270, radius: 34, orientation: 1, targetOrientation: 2 },
        { id: 3, x: 940, y: 270, radius: 34, orientation: 2, targetOrientation: 0 },
      ],
    },
  ];

  const CHAMBER_COLLIDERS = [
    { id: "wall-top", left: 0, top: 0, right: 1280, bottom: 56 },
    { id: "wall-bottom", left: 0, top: 664, right: 1280, bottom: 720 },
    { id: "wall-left", left: 0, top: 56, right: 56, bottom: 664 },
    { id: "wall-right", left: 1224, top: 56, right: 1280, bottom: 664 },
  ];

  const state = {
    gameState: GAME_STATES.TITLE,
    currentLevelIndex: 0,
    unlockedLevel: 1,
    width: 0,
    height: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    lastTime: 0,
    ambientTime: 0,
    playTime: 0,
    running: false,
    selectedNodeIndex: 0,
    parcels: [],
    splashes: [],
    parcelSpawnTimer: 0,
    deliveredCount: 0,
    cisternFill: 0,
    cisternCounts: [0, 0],
    cisternFills: [0, 0],
    pressure: 0,
    spotlight: {
      x: 640,
      y: 360,
      angle: 0,
      speed: 0.4,
      spread: Math.PI / 3.0,
      range: 760,
    },
    thermalCracks: [
      {
        id: "crack-1",
        x1: 515,
        y1: 420,
        x2: 560,
        y2: 420,
        baseY: 420,
        amplitude: 55,
        speed: 1.0,
        phase: 0,
        hitRadius: 5,
      },
      {
        id: "crack-2",
        x1: 745,
        y1: 290,
        x2: 790,
        y2: 290,
        baseY: 290,
        amplitude: 55,
        speed: 0.9,
        phase: Math.PI * 0.6,
        hitRadius: 5,
      },
    ],
    keys: {
      ArrowLeft: false,
      ArrowRight: false,
    },
    pumpNodes: [],
  };

  function getActiveLevel() {
    return LEVELS[state.currentLevelIndex];
  }

  function resetGameplay() {
    const level = getActiveLevel();
    state.playTime = 0;
    state.selectedNodeIndex = 0;
    state.parcels = [];
    state.splashes = [];
    state.parcelSpawnTimer = 0.6;
    state.deliveredCount = 0;
    state.cisternFill = 0;
    state.cisternCounts = [0, 0];
    state.cisternFills = [0, 0];
    state.pressure = 0;
    state.spotlight.angle = 0;
    state.keys.ArrowLeft = false;
    state.keys.ArrowRight = false;
    state.pumpNodes = level.pumps.map((p) => ({
      ...p,
      angle: orientationToAngle(p.orientation),
      rotationSpeed: 10,
      direction: 0,
      active: false,
      aligned: p.orientation === p.targetOrientation,
    }));
  }

  function setGameState(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) return;
    if (state.gameState === nextState) return;

    const prevState = state.gameState;
    state.gameState = nextState;

    if (
      nextState === GAME_STATES.PLAYING &&
      (prevState === GAME_STATES.TITLE ||
        prevState === GAME_STATES.VICTORY ||
        prevState === GAME_STATES.DEFEAT)
    ) {
      if (prevState === GAME_STATES.VICTORY) {
        state.currentLevelIndex =
          state.currentLevelIndex < LEVELS.length - 1 ? state.currentLevelIndex + 1 : 0;
      } else if (prevState === GAME_STATES.TITLE) {
        state.currentLevelIndex = 0;
      }
      resetGameplay();
    }
  }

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

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - state.offsetX) / state.scale,
      y: (sy - state.offsetY) / state.scale,
    };
  }

  function handleKeyDown(e) {
    const key = e.key.toLowerCase();

    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      state.keys[e.key] = true;
      if (state.gameState === GAME_STATES.PLAYING) {
        e.preventDefault();
        const selected = state.pumpNodes[state.selectedNodeIndex];
        if (selected) {
          const step = e.key === "ArrowRight" ? 1 : -1;
          selected.orientation = (selected.orientation + step + ORIENTATIONS) % ORIENTATIONS;
          selected.direction = step;
          selected.active = true;
          selected.aligned = isNodeAligned(selected);
        }
      }
      return;
    }

    if (state.gameState === GAME_STATES.TITLE) {
      if (key === "enter" || key === " ") {
        e.preventDefault();
        setGameState(GAME_STATES.PLAYING);
      }
      return;
    }

    if (state.gameState === GAME_STATES.PLAYING) {
      if (key === "p" || key === "escape") {
        e.preventDefault();
        setGameState(GAME_STATES.PAUSED);
        return;
      }

      if (key === "r") {
        e.preventDefault();
        resetGameplay();
        return;
      }

      const num = parseInt(key, 10);
      if (num >= 1 && num <= state.pumpNodes.length) {
        state.selectedNodeIndex = num - 1;
      }
      return;
    }

    if (state.gameState === GAME_STATES.PAUSED) {
      if (key === "p" || key === "escape" || key === " ") {
        e.preventDefault();
        setGameState(GAME_STATES.PLAYING);
      } else if (key === "r") {
        e.preventDefault();
        resetGameplay();
        setGameState(GAME_STATES.PLAYING);
      }
      return;
    }

    if (
      state.gameState === GAME_STATES.VICTORY ||
      state.gameState === GAME_STATES.DEFEAT
    ) {
      if (key === "enter" || key === " " || key === "r") {
        e.preventDefault();
        setGameState(GAME_STATES.PLAYING);
      } else if (key === "escape") {
        e.preventDefault();
        setGameState(GAME_STATES.TITLE);
      }
    }
  }

  function handleKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      state.keys[e.key] = false;
    }
  }

  const OVERLAY_RESTART_BTN = {
    x: WORLD.width * 0.5 - 90,
    y: WORLD.height * 0.5 + 48,
    width: 180,
    height: 38,
  };

  function isPointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  }

  function handlePointerDown(e) {
    if (state.gameState === GAME_STATES.TITLE) {
      setGameState(GAME_STATES.PLAYING);
      return;
    }

    if (
      state.gameState === GAME_STATES.PAUSED ||
      state.gameState === GAME_STATES.VICTORY ||
      state.gameState === GAME_STATES.DEFEAT
    ) {
      const pos = screenToWorld(e.clientX, e.clientY);
      if (isPointInRect(pos.x, pos.y, OVERLAY_RESTART_BTN)) {
        resetGameplay();
        state.gameState = GAME_STATES.PLAYING;
        return;
      }
      if (
        state.gameState === GAME_STATES.VICTORY ||
        state.gameState === GAME_STATES.DEFEAT
      ) {
        setGameState(GAME_STATES.PLAYING);
      }
      return;
    }

    if (state.gameState === GAME_STATES.PLAYING) {
      const pos = screenToWorld(e.clientX, e.clientY);
      for (let i = 0; i < state.pumpNodes.length; i++) {
        const node = state.pumpNodes[i];
        const dx = pos.x - node.x;
        const dy = pos.y - node.y;
        if (dx * dx + dy * dy <= (node.radius + 10) * (node.radius + 10)) {
          state.selectedNodeIndex = i;
          break;
        }
      }
    }
  }

  function updateGameplay(dt) {
    state.playTime += dt;

    for (const node of state.pumpNodes) {
      node.aligned = isNodeAligned(node);
      const targetAngle = orientationToAngle(node.orientation);
      let diff = targetAngle - node.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      if (Math.abs(diff) < 0.01) {
        node.angle = targetAngle;
        node.active = false;
        node.direction = 0;
      } else {
        node.angle += diff * Math.min(1, node.rotationSpeed * dt);
        node.active = true;
      }
    }

    const level = getActiveLevel();
    updateParcels(dt);
    updateSplashes(dt);

    if (level.thermalCracksEnabled) {
      updateThermalCracks(dt);
    }

    if (level.spotlightEnabled) {
      state.spotlight.angle += state.spotlight.speed * dt;
    }

    if (level.pressureEnabled) {
      state.pressure = Math.min(100, state.pressure + 1.8 * dt);
      if (state.pressure >= 100) {
        setGameState(GAME_STATES.DEFEAT);
        return;
      }
    }

    const targetFill = Math.min(1, state.deliveredCount / level.targetDeliveries);
    state.cisternFill += (targetFill - state.cisternFill) * Math.min(1, dt * 4);

    if (level.id === 3) {
      const perTarget = level.targetDeliveries / 2;
      for (let c = 0; c < 2; c++) {
        const tf = Math.min(1, state.cisternCounts[c] / perTarget);
        state.cisternFills[c] += (tf - state.cisternFills[c]) * Math.min(1, dt * 4);
      }
    }
  }

  function updateThermalCracks(dt) {
    for (const crack of state.thermalCracks) {
      crack.phase += crack.speed * dt;
      const y = crack.baseY + Math.sin(crack.phase) * crack.amplitude;
      crack.y1 = y;
      crack.y2 = y;
    }
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (px - x1) ** 2 + (py - y1) ** 2;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return (px - projX) ** 2 + (py - projY) ** 2;
  }

  function spawnSplash(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 45 + Math.random() * 65;
      state.splashes.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 25,
        life: 0.45,
        maxLife: 0.45,
        color,
        radius: 2 + Math.random() * 2,
      });
    }
  }

  function updateSplashes(dt) {
    for (let i = state.splashes.length - 1; i >= 0; i--) {
      const s = state.splashes[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.splashes.splice(i, 1);
        continue;
      }
      s.vy += 180 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  function drawSplashes() {
    for (const s of state.splashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function spawnParcel() {
    const ch = getActiveLevel().chamber.channels[0];
    state.parcels.push({
      x: ch.x,
      y: ch.y + ch.height * 0.5,
      stage: "channel",
      index: 0,
      currentNode: ch.id,
      movementState: "flowing",
      progress: 0,
      radius: 8,
    });
  }

  function updateParcels(dt) {
    const level = getActiveLevel();
    if (level.id === 3) {
      updateLevel3Parcels(dt, level);
      return;
    }

    const { channels, cistern } = level.chamber;
    const pumps = state.pumpNodes;

    state.parcelSpawnTimer -= dt;
    if (state.parcelSpawnTimer <= 0 && state.parcels.length < 18) {
      spawnParcel();
      state.parcelSpawnTimer = 1.35;
    }

    for (let i = state.parcels.length - 1; i >= 0; i--) {
      const p = state.parcels[i];

      if (level.thermalCracksEnabled) {
        const hitCrack = state.thermalCracks.some((crack) => {
          const r = p.radius * 0.75 + crack.hitRadius;
          return pointToSegmentDistSq(p.x, p.y, crack.x1, crack.y1, crack.x2, crack.y2) <= r * r;
        });
        if (hitCrack) {
          spawnSplash(p.x, p.y, "#ff9e5e", 7);
          state.parcels.splice(i, 1);
          if (level.pressureEnabled) {
            state.pressure = Math.min(100, state.pressure + 6);
            if (state.pressure >= 100) {
              setGameState(GAME_STATES.DEFEAT);
              return;
            }
          }
          continue;
        }
      }

      if (p.stage === "channel") {
        const ch = channels[p.index];
        p.currentNode = ch.id;
        p.movementState = "flowing";
        const speed = ch.width > 200 ? 0.55 : 0.75;
        const nextProgress = p.progress + dt * speed;
        const nextX = ch.x + ch.width * Math.min(1, nextProgress);
        const nextY = ch.y + ch.height * 0.5;

        if (!hitsSolidWall(nextX, nextY, p.radius)) {
          p.progress = nextProgress;
          p.x = nextX;
          p.y = nextY;
        }

        if (p.index < pumps.length) {
          const pump = pumps[p.index];
          const intakeX = pump.x - 16;
          const intakeY = ch.y + ch.height * 0.5;
          if (
            p.progress >= 1 ||
            circleCircleOverlap(p.x, p.y, p.radius, intakeX, intakeY, 16)
          ) {
            p.stage = "pump";
            p.progress = 0;
            p.currentNode = `pump${pump.id}`;
          }
        } else if (
          p.progress >= 1 ||
          circleRectOverlap(p.x, p.y, p.radius, cistern.bounds)
        ) {
          p.stage = "cistern";
          p.progress = 0;
          p.currentNode = "cistern";
          p.movementState = "delivered";
          state.deliveredCount += 1;
          spawnSplash(p.x, p.y, "#7ee8ff", 8);
          if (level.pressureEnabled) {
            state.pressure = Math.max(0, state.pressure - 8);
          }
          if (state.deliveredCount >= level.targetDeliveries) {
            if (state.currentLevelIndex === 0) {
              state.unlockedLevel = Math.max(state.unlockedLevel, 2);
            }
            setGameState(GAME_STATES.VICTORY);
          }
        }
      } else if (p.stage === "pump") {
        const pump = pumps[p.index];
        const chIn = channels[p.index];
        const chOut = channels[p.index + 1];
        p.currentNode = `pump${pump.id}`;

        if (pump.aligned) {
          p.movementState = "lifting";
          p.progress += dt * 1.1;
          const startY = chIn.y + chIn.height * 0.5;
          const endY = chOut.y + chOut.height * 0.5;
          p.x = pump.x;
          p.y = startY + (endY - startY) * Math.min(1, p.progress);
          if (p.progress >= 1) {
            p.stage = "channel";
            p.index += 1;
            p.progress = 0;
          }
        } else {
          p.movementState = "waiting";
          p.x = pump.x - 16;
          p.y = chIn.y + chIn.height * 0.5;
        }
      } else if (p.stage === "cistern") {
        p.movementState = "delivered";
        p.progress += dt * 1.2;
        p.x = cistern.x + 24 + p.progress * 80;
        p.y = cistern.y + cistern.height * 0.5;
        if (p.progress >= 1) {
          state.parcels.splice(i, 1);
        }
      }
    }
  }

  function update(dt) {
    // Only advance gameplay when actively playing; freeze when paused or finished
    if (state.gameState === GAME_STATES.PLAYING) {
      state.ambientTime += dt;
      updateGameplay(dt);
    } else if (state.gameState === GAME_STATES.TITLE) {
      state.ambientTime += dt;
    }
  }

  function drawCeramicTiles() {
    const pad = WORLD.wallThickness;
    const innerW = WORLD.width - pad * 2;
    const innerH = WORLD.height - pad * 2;
    const tileSize = 48;

    ctx.fillStyle = "#261d18";
    ctx.fillRect(pad, pad, innerW, innerH);

    for (let y = pad; y < pad + innerH; y += tileSize) {
      for (let x = pad; x < pad + innerW; x += tileSize) {
        const w = Math.min(tileSize, pad + innerW - x);
        const h = Math.min(tileSize, pad + innerH - y);
        const checker = ((Math.floor(x / tileSize) + Math.floor(y / tileSize)) & 1) === 0;

        ctx.fillStyle = checker ? "#2e241f" : "#29201b";
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

        ctx.fillStyle = "rgba(255, 224, 194, 0.04)";
        ctx.fillRect(x + 2, y + 2, w - 4, 3);
      }
    }
  }

  function drawTerracottaWalls() {
    const t = WORLD.wallThickness;
    const w = WORLD.width;
    const h = WORLD.height;

    ctx.fillStyle = "#9c4a2d";
    ctx.fillRect(0, 0, w, t);
    ctx.fillRect(0, h - t, w, t);
    ctx.fillRect(0, t, t, h - t * 2);
    ctx.fillRect(w - t, t, t, h - t * 2);

    const brickW = 64;
    const brickH = t / 2;
    ctx.strokeStyle = "#5c2716";
    ctx.lineWidth = 2;

    for (let row = 0; row < 2; row++) {
      const offset = row % 2 === 0 ? 0 : brickW / 2;
      for (let x = -offset; x < w; x += brickW) {
        ctx.fillStyle = (Math.floor(x / brickW) + row) % 2 === 0 ? "#a95233" : "#934328";
        ctx.fillRect(x + 1, row * brickH + 1, brickW - 2, brickH - 2);
        ctx.strokeRect(x, row * brickH, brickW, brickH);

        ctx.fillStyle = (Math.floor(x / brickW) + row) % 2 === 0 ? "#934328" : "#a95233";
        ctx.fillRect(x + 1, h - t + row * brickH + 1, brickW - 2, brickH - 2);
        ctx.strokeRect(x, h - t + row * brickH, brickW, brickH);
      }
    }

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

    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(t, t, w - t * 2, h - t * 2);
  }

  function drawKilnHearth(elapsed) {
    const cx = 220;
    const cy = 220;
    const flicker = Math.sin(elapsed * 5.2) * 0.04 + Math.cos(elapsed * 8.7) * 0.03;

    const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 340);
    glow.addColorStop(0, `rgba(255, 168, 76, ${0.42 + flicker})`);
    glow.addColorStop(0.45, `rgba(224, 98, 36, ${0.18 + flicker * 0.5})`);
    glow.addColorStop(1, "rgba(224, 98, 36, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(WORLD.wallThickness, WORLD.wallThickness, 620, 480);

    ctx.fillStyle = "#4d281c";
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 74, Math.PI, 0);
    ctx.lineTo(cx + 74, cy + 84);
    ctx.lineTo(cx - 74, cy + 84);
    ctx.closePath();
    ctx.fill();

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

      ctx.fillStyle = "#9b522c";
      ctx.fillRect(x1 - radius - 4, y1 + 12, radius * 2 + 8, 10);
      ctx.fillRect(x1 - radius - 4, y2 - 22, radius * 2 + 8, 10);
    }

    ctx.restore();
  }

  function drawCopperPipeNetwork() {
    drawCopperPipe(110, 112, 1170, 112, 12);
    drawCopperPipe(540, 112, 540, 390, 12);
    drawCopperPipe(980, 112, 980, 500, 12);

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
    const level = getActiveLevel();
    const { reservoir, channels } = level.chamber;
    const cisternList = level.chamber.cisterns || [level.chamber.cistern];

    const basins = [reservoir, ...channels, ...cisternList];
    for (const b of basins) {
      ctx.fillStyle = "#191513";
      ctx.fillRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12);
      ctx.strokeStyle = "#5e4a3e";
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12);
    }

    const flowReached = new Set(["reservoir", channels[0].id]);
    if (level.id === 3) {
      if (state.pumpNodes[0]?.aligned) {
        flowReached.add("ch-left");
        flowReached.add("ch-right");
        if (state.pumpNodes[1]?.aligned) flowReached.add("ch-left-top");
        if (state.pumpNodes[2]?.aligned) flowReached.add("ch-right-top");
      }
    } else {
      for (let i = 0; i < state.pumpNodes.length; i++) {
        if (state.pumpNodes[i].aligned) {
          if (channels[i + 1]) flowReached.add(channels[i + 1].id);
        } else {
          break;
        }
      }
    }

    const waveSpeed = elapsed * 48;
    const namedBasins = [
      { key: "reservoir", b: reservoir },
      ...channels.map((c) => ({ key: c.id, b: c })),
      ...cisternList.map((c, idx) => ({ key: `cistern-${idx}`, isCistern: true, b: c })),
    ];

    for (const { key, isCistern, b } of namedBasins) {
      if (isCistern) {
        const cisternIdx = key === "cistern-1" ? 1 : 0;
        const fillRatio = level.id === 3 ? state.cisternFills[cisternIdx] : state.cisternFill;
        const pct =
          level.id === 3
            ? Math.min(100, Math.round((state.cisternCounts[cisternIdx] / (level.targetDeliveries / 2)) * 100))
            : Math.round((state.deliveredCount / level.targetDeliveries) * 100);

        ctx.fillStyle = "#1d1714";
        ctx.fillRect(b.x, b.y, b.width, b.height);

        const fillH = b.height * fillRatio;
        if (fillH > 1) {
          const surfaceY = b.y + b.height - fillH;
          const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, b.y + b.height);
          waterGrad.addColorStop(0, "#38a3bd");
          waterGrad.addColorStop(0.5, "#1f687d");
          waterGrad.addColorStop(1, "#144657");
          ctx.fillStyle = waterGrad;
          ctx.fillRect(b.x, surfaceY, b.width, fillH);

          ctx.save();
          ctx.beginPath();
          ctx.rect(b.x, b.y, b.width, b.height);
          ctx.clip();

          ctx.strokeStyle = "rgba(205, 246, 255, 0.7)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let x = b.x; x <= b.x + b.width; x += 10) {
            const wy = surfaceY + Math.sin((x + waveSpeed) * 0.045) * 2.5;
            if (x === b.x) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
          ctx.restore();
        }

        const pct = Math.round((state.deliveredCount / level.targetDeliveries) * 100);
        ctx.fillStyle = "#f4ece1";
        ctx.font = "700 16px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${pct}%`, b.x + b.width * 0.5, b.y + b.height * 0.5);
        continue;
      }

      const hasWater = flowReached.has(key);
      if (!hasWater) {
        ctx.fillStyle = "#1d1714";
        ctx.fillRect(b.x, b.y, b.width, b.height);
        continue;
      }

      const waterGrad = ctx.createLinearGradient(0, b.y, 0, b.y + b.height);
      waterGrad.addColorStop(0, "#2f8ca3");
      waterGrad.addColorStop(0.5, "#1f687d");
      waterGrad.addColorStop(1, "#144657");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(b.x, b.y, b.width, b.height);

      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.width, b.height);
      ctx.clip();

      ctx.strokeStyle = "rgba(186, 240, 255, 0.25)";
      ctx.lineWidth = 2;
      const rows = Math.max(2, Math.floor(b.height / 28));
      for (let r = 0; r < rows; r++) {
        const baseY = b.y + 14 + r * 24;
        ctx.beginPath();
        for (let x = b.x; x <= b.x + b.width; x += 14) {
          const y = baseY + Math.sin((x + waveSpeed + r * 35) * 0.035) * 2.5;
          if (x === b.x) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Labels for reservoir & cistern(s)
    ctx.save();
    ctx.fillStyle = "rgba(244, 236, 225, 0.72)";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LOWER RESERVOIR", reservoir.x + reservoir.width * 0.5, reservoir.y - 14);
    for (const c of cisternList) {
      ctx.fillText("UPPER CISTERN", c.x + c.width * 0.5, c.y - 14);
    }
    ctx.restore();
  }

  function updateLevel3Parcels(dt, level) {
    const { channels, cisterns } = level.chamber;
    const [pump1, pump2, pump3] = state.pumpNodes;
    const [chFeed, chLeft, chRight, chLeftTop, chRightTop] = channels;
    const perTarget = level.targetDeliveries / 2;

    state.parcelSpawnTimer -= dt;
    if (state.parcelSpawnTimer <= 0 && state.parcels.length < 18) {
      spawnParcel();
      state.parcelSpawnTimer = 1.35;
    }

    for (let i = state.parcels.length - 1; i >= 0; i--) {
      const p = state.parcels[i];

      if (level.thermalCracksEnabled) {
        const hitCrack = state.thermalCracks.some((crack) => {
          const r = p.radius * 0.75 + crack.hitRadius;
          return pointToSegmentDistSq(p.x, p.y, crack.x1, crack.y1, crack.x2, crack.y2) <= r * r;
        });
        if (hitCrack) {
          spawnSplash(p.x, p.y, "#ff9e5e", 7);
          state.parcels.splice(i, 1);
          if (level.pressureEnabled) {
            state.pressure = Math.min(100, state.pressure + 6);
            if (state.pressure >= 100) {
              setGameState(GAME_STATES.DEFEAT);
              return;
            }
          }
          continue;
        }
      }

      if (p.stage === "channel") {
        if (p.index === 0) {
          p.movementState = "flowing";
          p.progress += dt * 0.85;
          p.x = chFeed.x + chFeed.width * Math.min(1, p.progress);
          p.y = chFeed.y + chFeed.height * 0.5;
          if (p.progress >= 1) {
            p.stage = "pump";
            p.index = 0;
            p.progress = 0;
          }
        } else if (p.index === 1) {
          // Left branch: flows right-to-left toward Pump 2
          p.movementState = "flowing";
          p.progress += dt * 0.6;
          p.x = chLeft.x + chLeft.width * (1 - Math.min(1, p.progress));
          p.y = chLeft.y + chLeft.height * 0.5;
          if (p.progress >= 1) {
            p.stage = "pump";
            p.index = 1;
            p.progress = 0;
          }
        } else if (p.index === 2) {
          // Right branch: flows left-to-right toward Pump 3
          p.movementState = "flowing";
          p.progress += dt * 0.6;
          p.x = chRight.x + chRight.width * Math.min(1, p.progress);
          p.y = chRight.y + chRight.height * 0.5;
          if (p.progress >= 1) {
            p.stage = "pump";
            p.index = 2;
            p.progress = 0;
          }
        } else if (p.index === 3) {
          // Left top channel: flows right-to-left into Left Cistern
          p.movementState = "flowing";
          p.progress += dt * 0.85;
          p.x = chLeftTop.x + chLeftTop.width * (1 - Math.min(1, p.progress));
          p.y = chLeftTop.y + chLeftTop.height * 0.5;
          if (p.progress >= 1 || circleRectOverlap(p.x, p.y, p.radius, cisterns[0].bounds)) {
            p.stage = "cistern";
            p.branch = 0;
            p.progress = 0;
            state.cisternCounts[0] += 1;
            state.deliveredCount = Math.min(perTarget, state.cisternCounts[0]) + Math.min(perTarget, state.cisternCounts[1]);
            spawnSplash(p.x, p.y, "#7ee8ff", 8);
            if (level.pressureEnabled) state.pressure = Math.max(0, state.pressure - 8);
            if (state.cisternCounts[0] >= perTarget && state.cisternCounts[1] >= perTarget) {
              setGameState(GAME_STATES.VICTORY);
            }
          }
        } else if (p.index === 4) {
          // Right top channel: flows left-to-right into Right Cistern
          p.movementState = "flowing";
          p.progress += dt * 0.85;
          p.x = chRightTop.x + chRightTop.width * Math.min(1, p.progress);
          p.y = chRightTop.y + chRightTop.height * 0.5;
          if (p.progress >= 1 || circleRectOverlap(p.x, p.y, p.radius, cisterns[1].bounds)) {
            p.stage = "cistern";
            p.branch = 1;
            p.progress = 0;
            state.cisternCounts[1] += 1;
            state.deliveredCount = Math.min(perTarget, state.cisternCounts[0]) + Math.min(perTarget, state.cisternCounts[1]);
            spawnSplash(p.x, p.y, "#7ee8ff", 8);
            if (level.pressureEnabled) state.pressure = Math.max(0, state.pressure - 8);
            if (state.cisternCounts[0] >= perTarget && state.cisternCounts[1] >= perTarget) {
              setGameState(GAME_STATES.VICTORY);
            }
          }
        }
      } else if (p.stage === "pump") {
        if (p.index === 0) {
          // Middle Pump 1: orientation 2 -> Left, orientation 0 -> Right
          if (pump1.aligned) {
            p.movementState = "lifting";
            p.progress += dt * 1.1;
            p.x = pump1.x;
            const startY = chFeed.y + chFeed.height * 0.5;
            const endY = chLeft.y + chLeft.height * 0.5;
            p.y = startY + (endY - startY) * Math.min(1, p.progress);
            if (p.progress >= 1) {
              p.stage = "channel";
              p.index = pump1.orientation === 2 ? 1 : 2;
              p.progress = 0;
            }
          } else {
            p.movementState = "waiting";
            p.x = pump1.x;
            p.y = chFeed.y + chFeed.height * 0.5;
          }
        } else if (p.index === 1) {
          if (pump2.aligned) {
            p.movementState = "lifting";
            p.progress += dt * 1.1;
            p.x = pump2.x;
            const startY = chLeft.y + chLeft.height * 0.5;
            const endY = chLeftTop.y + chLeftTop.height * 0.5;
            p.y = startY + (endY - startY) * Math.min(1, p.progress);
            if (p.progress >= 1) {
              p.stage = "channel";
              p.index = 3;
              p.progress = 0;
            }
          } else {
            p.movementState = "waiting";
            p.x = pump2.x + 16;
            p.y = chLeft.y + chLeft.height * 0.5;
          }
        } else if (p.index === 2) {
          if (pump3.aligned) {
            p.movementState = "lifting";
            p.progress += dt * 1.1;
            p.x = pump3.x;
            const startY = chRight.y + chRight.height * 0.5;
            const endY = chRightTop.y + chRightTop.height * 0.5;
            p.y = startY + (endY - startY) * Math.min(1, p.progress);
            if (p.progress >= 1) {
              p.stage = "channel";
              p.index = 4;
              p.progress = 0;
            }
          } else {
            p.movementState = "waiting";
            p.x = pump3.x - 16;
            p.y = chRight.y + chRight.height * 0.5;
          }
        }
      } else if (p.stage === "cistern") {
        p.movementState = "delivered";
        p.progress += dt * 1.4;
        if (p.progress >= 1) {
          state.parcels.splice(i, 1);
        }
      }
    }
  }

  function drawThermalCracks(elapsed) {
    if (!getActiveLevel().thermalCracksEnabled) return;

    for (const crack of state.thermalCracks) {
      const flicker = 0.75 + 0.25 * Math.sin(elapsed * 12 + crack.phase);
      const midX = (crack.x1 + crack.x2) * 0.5;
      const midY = (crack.y1 + crack.y2) * 0.5 + Math.sin(elapsed * 8) * 3;

      ctx.save();
      ctx.strokeStyle = `rgba(255, 92, 40, ${0.45 * flicker})`;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(crack.x1, crack.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(crack.x2, crack.y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 214, 120, ${0.95 * flicker})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(crack.x1, crack.y1);
      ctx.lineTo(midX, midY);
      ctx.lineTo(crack.x2, crack.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParcels(elapsed) {
    for (const p of state.parcels) {
      const bob = Math.sin(elapsed * 6 + p.x * 0.05) * 2;
      const py = p.y + bob;

      ctx.save();
      ctx.fillStyle =
        p.movementState === "waiting"
          ? "rgba(255, 196, 107, 0.35)"
          : "rgba(116, 226, 255, 0.35)";
      ctx.beginPath();
      ctx.arc(p.x, py, p.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.movementState === "waiting" ? "#ffd27d" : "#7ee8ff";
      ctx.beginPath();
      ctx.arc(p.x, py, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(p.x - 2.5, py - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPumpNodes() {
    for (let i = 0; i < state.pumpNodes.length; i++) {
      const node = state.pumpNodes[i];
      const isSelected = i === state.selectedNodeIndex;

      ctx.save();
      ctx.translate(node.x, node.y);

      if (isSelected) {
        ctx.strokeStyle = "rgba(255, 204, 112, 0.85)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Alignment feedback ring
      ctx.strokeStyle = node.aligned
        ? "rgba(99, 199, 138, 0.9)"
        : "rgba(224, 90, 71, 0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 4, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating outlet nozzle
      ctx.save();
      ctx.rotate(node.angle);
      ctx.fillStyle = node.aligned ? "#63c78a" : "#c97442";
      ctx.fillRect(node.radius - 6, -9, 16, 18);
      ctx.strokeStyle = "#3d1e0f";
      ctx.lineWidth = 2;
      ctx.strokeRect(node.radius - 6, -9, 16, 18);
      ctx.restore();

      // Screw-pump housing
      ctx.fillStyle = isSelected ? "#c97442" : "#8f4b27";
      ctx.beginPath();
      ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3d1e0f";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rotating Archimedes spiral inside pump
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, node.radius - 4, 0, Math.PI * 2);
      ctx.clip();

      ctx.rotate(node.angle);
      ctx.strokeStyle = node.active ? "#fff0d1" : "#f4d1a6";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      const turns = 2.25;
      const steps = 48;
      const maxR = node.radius - 6;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const theta = t * Math.PI * 2 * turns;
        const r = t * maxR;
        const sx = Math.cos(theta) * r;
        const sy = Math.sin(theta) * r;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.fillStyle = node.active ? "#ffcc70" : "#f4ece1";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Active rotation indicator (spinning dashed arc)
      if (node.active) {
        ctx.save();
        ctx.rotate(node.angle * 1.5);
        ctx.strokeStyle = "rgba(255, 224, 150, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Blocked flow indicator when misaligned and parcels are waiting at this pump
      const pumpKey = `pump${node.id}`;
      const isBlocked =
        !node.aligned &&
        state.parcels.some((p) => p.currentNode === pumpKey && p.movementState === "waiting");
      if (isBlocked) {
        ctx.fillStyle = "#e05a47";
        ctx.font = "700 11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("BLOCKED", 0, node.radius + 16);
      } else if (node.aligned) {
        ctx.fillStyle = "#63c78a";
        ctx.font = "700 11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("ALIGNED", 0, node.radius + 16);
      }

      // Node number badge
      ctx.fillStyle = isSelected ? "#ffcc70" : "#231a15";
      ctx.beginPath();
      ctx.arc(0, -node.radius - 16, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSelected ? "#1c1410" : "#f4ece1";
      ctx.font = "700 13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(node.id), 0, -node.radius - 15);

      ctx.restore();
    }
  }

  function getTutorialHint() {
    const level = getActiveLevel();
    if (level.id === 3) {
      return `Level 3: Align all 3 pumps ([1-3], [←/→]) to fill both Upper Cisterns! (${state.deliveredCount}/${level.targetDeliveries})`;
    }
    if (level.id === 2) {
      return `Align all 3 pumps ([1-3], [←/→]) and avoid thermal cracks! (${state.deliveredCount}/${level.targetDeliveries})`;
    }

    const pump1 = state.pumpNodes[0];
    const pump2 = state.pumpNodes[1];

    if (!pump1.aligned) {
      return state.selectedNodeIndex === 0
        ? "Step 1: Press [← / →] to rotate Pump 1 until its outlet turns green."
        : "Step 1: Click Pump 1 or press [1] to select it.";
    }
    if (!pump2.aligned) {
      return state.selectedNodeIndex === 1
        ? "Step 2: Press [← / →] to rotate Pump 2 until its outlet turns green."
        : "Step 2: Click Pump 2 or press [2] to select it.";
    }
    return `Water is flowing! Deliver ${level.targetDeliveries} parcels to the Upper Cistern (${state.deliveredCount}/${level.targetDeliveries}).`;
  }

  function drawHUD() {
    if (state.gameState !== GAME_STATES.PLAYING) return;

    const level = getActiveLevel();
    const pct = Math.round((state.deliveredCount / level.targetDeliveries) * 100);
    const selectedPump = state.pumpNodes[state.selectedNodeIndex];

    ctx.save();
    // Top HUD bar positioned inside the top wall margin (clear of playable chamber)
    ctx.fillStyle = "rgba(20, 14, 11, 0.9)";
    ctx.fillRect(56, 8, WORLD.width - 112, 40);
    ctx.strokeStyle = "rgba(232, 138, 68, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 8, WORLD.width - 112, 40);

    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";

    // Level name (left)
    ctx.fillStyle = "#f4ece1";
    ctx.textAlign = "left";
    ctx.fillText(level.name, 74, 28);

    // Selected pump, alignment status & objective (center)
    const alignText = selectedPump
      ? selectedPump.aligned
        ? "ALIGNED"
        : "MISALIGNED"
      : "-";
    ctx.fillStyle = selectedPump?.aligned ? "#63c78a" : "#ffcc70";
    ctx.textAlign = "center";
    ctx.fillText(
      `Pump ${selectedPump ? selectedPump.id : "-"} (${alignText})   •   Objective: ${state.deliveredCount}/${level.targetDeliveries}`,
      WORLD.width * 0.5 - 40,
      28
    );

    // Cistern fill percentage(s) (right)
    const cisternText =
      level.id === 3
        ? `L: ${Math.min(100, Math.round((state.cisternCounts[0] / (level.targetDeliveries / 2)) * 100))}% | R: ${Math.min(100, Math.round((state.cisternCounts[1] / (level.targetDeliveries / 2)) * 100))}%`
        : `Cistern: ${pct}%`;
    ctx.fillStyle = pct >= 100 ? "#63c78a" : "#7ee8ff";
    ctx.textAlign = "right";
    ctx.fillText(cisternText, level.pressureEnabled ? WORLD.width - 210 : WORLD.width - 74, 28);

    // Thermal pressure meter (Level 2)
    if (level.pressureEnabled) {
      const barX = WORLD.width - 190;
      const barY = 20;
      const barW = 116;
      const barH = 16;
      const ratio = Math.min(1, state.pressure / 100);

      ctx.fillStyle = "#2b1d17";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = ratio > 0.75 ? "#e05a47" : ratio > 0.45 ? "#e88a44" : "#63c78a";
      ctx.fillRect(barX, barY, barW * ratio, barH);
      ctx.strokeStyle = "rgba(244, 236, 225, 0.45)";
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      ctx.fillStyle = "#f4ece1";
      ctx.font = "600 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`PRESSURE ${Math.round(state.pressure)}%`, barX + barW * 0.5, barY + 8.5);
    }

    // Bottom contextual tutorial hint positioned inside the bottom wall margin
    ctx.fillStyle = "rgba(20, 14, 11, 0.9)";
    ctx.fillRect(WORLD.width * 0.5 - 360, WORLD.height - 46, 720, 34);
    ctx.strokeStyle = "rgba(232, 138, 68, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(WORLD.width * 0.5 - 360, WORLD.height - 46, 720, 34);

    ctx.fillStyle = "#e8d8c8";
    ctx.font = "500 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(getTutorialHint(), WORLD.width * 0.5, WORLD.height - 29);
    ctx.restore();
  }

  function drawSpotlightMask() {
    const level = getActiveLevel();
    if (!level.spotlightEnabled || state.gameState !== GAME_STATES.PLAYING) return;

    const { x, y, angle, spread, range } = state.spotlight;

    ctx.save();
    // Clip to everything OUTSIDE the spotlight cone(s) using evenodd rule
    ctx.beginPath();
    ctx.rect(0, 0, WORLD.width, WORLD.height);

    if (level.id === 3) {
      // Two rotating spotlight cones for Level 3
      const cones = [
        { cx: 420, cy: 360, a: angle, sp: spread * 0.95 },
        { cx: 860, cy: 360, a: -angle + Math.PI, sp: spread * 0.95 },
      ];
      for (const c of cones) {
        ctx.moveTo(c.cx, c.cy);
        ctx.arc(c.cx, c.cy, range, c.a - c.sp * 0.5, c.a + c.sp * 0.5);
        ctx.closePath();
      }
    } else {
      ctx.moveTo(x, y);
      ctx.arc(x, y, range, angle - spread * 0.5, angle + spread * 0.5);
      ctx.closePath();
    }

    ctx.clip("evenodd");

    // Preserve enough ambient lighting for basic navigation
    ctx.fillStyle = "rgba(8, 6, 5, 0.72)";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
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

  function drawOverlayCard(title, subtitle, hint, accentColor, showRestartButton = false) {
    ctx.save();
    ctx.fillStyle = "rgba(16, 12, 10, 0.68)";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    const cardW = 560;
    const cardH = showRestartButton ? 250 : 220;
    const cardX = (WORLD.width - cardW) * 0.5;
    const cardY = (WORLD.height - cardH) * 0.5;

    ctx.fillStyle = "#231a15";
    ctx.fillRect(cardX, cardY, cardW, cardH);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#f4ece1";
    ctx.font = "700 34px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, WORLD.width * 0.5, cardY + 58);

    ctx.fillStyle = "#d1c2b3";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, WORLD.width * 0.5, cardY + 106);

    ctx.fillStyle = accentColor;
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(hint, WORLD.width * 0.5, cardY + 148);

    if (showRestartButton) {
      const btn = OVERLAY_RESTART_BTN;
      ctx.fillStyle = "#33251e";
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);

      ctx.fillStyle = "#f4ece1";
      ctx.font = "600 14px system-ui, -apple-system, sans-serif";
      ctx.fillText("Restart Level [R]", btn.x + btn.width * 0.5, btn.y + btn.height * 0.5);
    }

    ctx.restore();
  }

  function drawStateOverlay() {
    switch (state.gameState) {
      case GAME_STATES.TITLE:
        drawOverlayCard(
          "Kiln-Glaze Archimedes",
          "Master the kiln, copper pipes, and water channels",
          "Press Enter, Space, or Click to Start",
          "#e88a44",
          false
        );
        break;
      case GAME_STATES.PAUSED:
        drawOverlayCard(
          "Paused",
          "The kiln chamber is held steady",
          "Press P or Esc to Resume",
          "#e88a44",
          true
        );
        break;
      case GAME_STATES.VICTORY: {
        const hasNext = state.currentLevelIndex < LEVELS.length - 1;
        const levelNum = state.currentLevelIndex + 1;
        drawOverlayCard(
          hasNext ? `Level ${levelNum} Complete!` : "Game Complete — Kiln Mastered!",
          hasNext
            ? `Level ${levelNum + 1} Unlocked! Completed in ${state.playTime.toFixed(1)}s`
            : `All chambers completed in ${state.playTime.toFixed(1)}s`,
          hasNext
            ? `Press Enter or Click for Level ${levelNum + 1}  •  Esc for Title`
            : "Press Enter or Click to Play Again  •  Esc for Title",
          "#63c78a",
          true
        );
        break;
      }
      case GAME_STATES.DEFEAT:
        drawOverlayCard(
          "Kiln Ruined",
          "Thermal pressure overwhelmed the chamber",
          "Press Enter or Click to Retry  •  Esc for Title",
          "#e05a47",
          true
        );
        break;
      case GAME_STATES.PLAYING:
      default:
        break;
    }
  }

  function render() {
    const { width, height, dpr, scale, offsetX, offsetY, ambientTime } = state;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#120e0c";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawCeramicTiles();
    drawKilnHearth(ambientTime);
    drawWaterChannels(ambientTime);
    drawCopperPipeNetwork();
    drawParcels(ambientTime);
    drawSplashes();
    drawThermalCracks(ambientTime);
    drawPumpNodes();
    drawTerracottaWalls();
    drawChamberVignette();
    drawSpotlightMask();
    drawHUD();
    drawStateOverlay();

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
    resetGameplay();
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("pointerdown", handlePointerDown);

    state.running = true;
    requestAnimationFrame(gameLoop);
  }

  init();
})();
