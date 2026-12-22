"use strict";

// Sample the outlines and surfaces of each device once, then project the same
// 3D particles through the shared WebGL optical-DoF & volumetric light engine
// (with an automatic 2D Canvas fallback when WebGL is unavailable).
function deviceArt(canvas, choose) {
  const ctx = canvas.getContext("2d");
  const tau = Math.PI * 2, {sin, cos, hypot} = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const silver = "#e2e5e6", gold = "#ffcf8d";
  let points, seed, target, yaw, pitch, center, width, floorY = 0, screenStart;
  let name, value, label, drag, turn = 0, tilt = 0, frame, start, last;
  let anchors = [], projected = [];
  let ptrYaw = 0, ptrPitch = 0, targetPtrYaw = 0, targetPtrPitch = 0;
  let glCanvas = null, stage = null, activeLoop = 0, lastClock = 0;

  // Create a synchronized sibling WebGL canvas behind the 2D HUD canvas so all
  // existing pointer, keyboard, ARIA, and resize bindings stay intact on `canvas`.
  if (typeof OpticalStage === "object" && canvas.parentElement) {
    glCanvas = document.createElement("canvas");
    glCanvas.className = "optical-gl";
    glCanvas.setAttribute("aria-hidden", "true");
    glCanvas.style.cssText = "position:absolute;pointer-events:none;z-index:0;display:block;";
    canvas.style.position = "relative";
    canvas.style.zIndex = "1";
    canvas.style.background = "transparent";
    canvas.parentElement.insertBefore(glCanvas, canvas);
    stage = OpticalStage.createDeviceStage(glCanvas);
    if (!stage) {
      glCanvas.remove();
      glCanvas = null;
    }
  }

  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  function dot([x, y, z], light, warm = false) {
    points.push({x, y, z, warm, light: light * (0.38 + 0.62 * random()), size: 0.72 + random() * 0.86});
  }
  function curve(fn, n, light = 1, warm = false) {
    for (let i = 0; i <= n; ++i) dot(fn(i / n), light, warm);
  }
  function line(a, b, light = 1, warm = false) {
    const delta = b.map((v, i) => v - a[i]);
    curve(t => delta.map((d, i) => a[i] + t * d), Math.ceil(71 * hypot(...delta)) || 1, light, warm);
  }
  function path(vertices, light, warm) {
    for (let i = 1; i < vertices.length; ++i) line(vertices[i - 1], vertices[i], light, warm);
  }
  function field(fn, cols, rows, light, warm = false) {
    for (let i = 0; i < cols; ++i) for (let j = 0; j < rows; ++j) {
      const p = fn((i + 0.65 * random()) / cols, (j + 0.65 * random()) / rows);
      if (p) dot(p, light, warm);
    }
  }
  function circle([x, y, z], r, light, warm = false, upright = false) {
    curve(t => [x + cos(t * tau) * r, y + (upright ? r * sin(t * tau) : 0),
      z + (upright ? 0 : r * sin(t * tau))], Math.ceil(430 * r), light, warm);
  }

  // The display, its temperature readout and the touch targets share a plane.
  const display = (x, y) => [0.24 + x, 1.46 + y, -0.36 - 0.28 * y];

  function cockpit() {
    yaw = -0.33; pitch = 0.29; center = 1.42; width = 6.04; floorY = 0.02;
    target = display(0, 0);
    anchors = [-0.64, 0.64].map(x => display(x, 0));
    const closed = (corners, light, warm) => path([...corners, corners[0]], light, warm);
    const round = n => n * (1.5 - 0.5 * n * n);
    const bezel = (plane, w, h, light, warm = false) =>
      curve(t => plane(w * round(cos(t * tau)), h * round(sin(t * tau))), 280, light, warm);

    // Windshield pillars, roof rail, rear-view mirror and door trim.
    for (const side of [-1, 1]) {
      const pillar = (u, v) => [side * (2.49 - 0.42 * u - 0.11 * v), 1.41 + 1.36 * u - 0.10 * v, -1.32 + 1.05 * u];
      const roof = (u, v) => [side * u * (2.07 - 0.11 * v), 2.92 - 0.15 * u * u - 0.10 * v, -0.19 - 0.08 * u];
      const door = (u, v) => [side * (2.49 + 0.095 * sin(Math.PI * u) - 0.11 * v),
        1.41 - 0.22 * u - v * (0.91 + 0.11 * u), -1.32 + 2.68 * u - 0.15 * v];
      for (const surface of [pillar, roof, door]) {
        for (const v of [0, 1]) curve(t => surface(t, v), 142, v ? 0.74 : 1.16);
        field(surface, 75, surface === door ? 28 : 6, surface === door ? 0.3 : 0.66);
      }
      line(door(1, 0), door(1, 1), 0.86);
      for (const v of [0.22, 0.27, 0.52]) curve(t => door(t, v), 128, 0.8, v === 0.27);
      line(door(0.52, 0.36), door(0.8, 0.36), 1.15);
    }
    line([0, 2.88, -0.22], [0, 2.69, -0.24], 1.25);
    bezel((x, y) => [x, y + 2.59, -0.24], 0.38, 0.105, 1.24);
    field((u, v) => [(u - 0.5) * 0.72, 2.5 + 0.18 * v, -0.24], 30, 8, 0.35);

    // The dash sweeps back from both doors towards the windscreen.
    const dash = (u, v) => {
      const x = 5 * u - 2.5;
      return [x, 1.41 + 0.12 * sin(Math.PI * v) - 0.011 * x * x, -1.34 + v * (0.73 + 0.051 * x * x)];
    };
    field(dash, 166, 33, 0.42);
    for (const v of [0, 1]) curve(t => dash(t, v), 300, 0.98);
    for (const side of [-1, 1]) {
      const trim = (t, h) => {
        const x = 0.24 + side * (0.77 + (1.71 - 0.24 * side) * t);
        return [x, 1.08 + h + 0.14 * t * t, -0.35 + 0.06 * x * x];
      };
      field((u, v) => trim(u, -0.5 + 0.65 * v), 67, 21, 0.41);
      for (const h of [-0.31, 0, 0.063, 0.204]) curve(t => trim(t, h), 118, h === 0 ? 1.25 : 0.81);
      for (let j = 0; j < 4; j++) curve(t => trim(0.72 + 0.27 * t, 0.085 + 0.029 * j), 28, 0.78);
      curve(t => trim(t, 0.022), 104, 0.86, true);
      path([trim(1, 0.204), trim(1, -0.31), trim(1, -0.5), trim(0, -0.5)], 0.82);
    }
    // Instrument cluster recessed behind the steering wheel.
    bezel((x, y) => [x - 1.23, 1.54 + y, -0.545], 0.69, 0.329, 1.1);
    for (const x of [-1.55, -0.91]) {
      const dial = (t, r) => [x + r * cos(t), 1.54 + r * sin(t), -0.52];
      curve(t => dial((0.9 - 1.8 * t) * Math.PI + 0.5 * Math.PI, 0.267), 115, 0.97);
      for (let j = 0; j < 21; j++) {
        const a = (1.34 - (1.68 * j) / 20) * Math.PI;
        line(dial(a, j % 5 ? 0.217 : 0.179), dial(a, 0.24), 1.08);
      }
      line(dial(0, 0), dial(x < -1 ? 0.76 * Math.PI : 0.3 * Math.PI, 0.18), 1.5, true);
    }

    // A tilted three-spoke steering wheel with a slightly flattened lower rim.
    const wheel = (x, y, z = 0) => [-1.18 + x, 1.17 + y, 0.81 - 0.31 * y + z];
    const rim = (a, b) => {
      const r = 0.625 + 0.061 * cos(b);
      return wheel(r * cos(a), Math.max(-0.55, 0.625 * sin(a)) + 0.061 * cos(b) * sin(a), 0.058 * sin(b));
    };
    field((u, v) => rim(u * tau, v * tau), 176, 15, 0.79);
    for (const b of [0, Math.PI]) curve(t => rim(t * tau, b), 275, 1.16);
    bezel((x, y) => wheel(x, y, 0.035), 0.226, 0.178, 1.43);
    field((u, v) => wheel((u - 0.5) * 0.42, (v - 0.5) * 0.28, 0.03), 21, 16, 0.72);
    for (const s of [-1, 1]) {
      path([wheel(s * 0.19, 0.133), wheel(s * 0.575, 0.085), wheel(s * 0.55, -0.075), wheel(s * 0.19, -0.074)], 1.28);
      line(wheel(s * 0.115, -0.162), wheel(s * 0.058, -0.51), 1.17);
      for (let i = 0; i < 3; i++) line(wheel(s * (0.29 + i * 0.071), 0), wheel(s * (0.29 + i * 0.071), 0.05), 1.22);
    }

    // Climate controls on the center display.
    bezel(display, 0.823, 0.533, 1.47, true);
    bezel(display, 0.785, 0.492, 0.85);
    screenStart = points.length;
    for (const x of choose ? [-0.64, 0.64] : []) {
      curve(t => display(x + 0.114 * cos(t * tau), 0.114 * sin(t * tau)), 58, 0.85, true);
      line(display(x - 0.064, 0), display(x + 0.064, 0), 1.85, true);
      if (x > 0) line(display(x, -0.064), display(x, 0.064), 1.85, true);
    }
    for (let i = 0; i < 33; i++) {
      const h = i % 4 ? 0.035 : 0.065;
      line(display((i - 16) * 0.038, -0.363), display((i - 16) * 0.038, -0.363 + h), 0.82);
    }
    if (label) {
      const x = (value - 1) * 0.456;
      line(display(x, -0.385), display(x, -0.262), 2, true);
      curve(t => display(x + 0.043 * cos(t * tau), -0.287 + 0.043 * sin(t * tau)), 29, 1.8, true);
    }
    // Vents, center console, cup holders and a rotary dial.
    for (let i = 0; i < 4; i++) line([-0.41, 0.7 + 0.038 * i, -0.14], [0.87, 0.7 + 0.038 * i, -0.14], 0.91);
    const deck = (x, z) => [0.23 + x, 0.55 - 0.077 * z, z];
    for (const s of [-1, 1]) {
      path([display(s * 0.77, -0.51), deck(0.53 * s, 0.14), deck(0.52 * s, 1.66), [0.23 + 0.5 * s, 0.1, 1.66]], 0.98);
      line(deck(0.46 * s, 0.15), deck(0.46 * s, 1.58), 1.04);
      field((u, v) => [0.23 + 0.52 * s, 0.13 + 0.31 * v, 0.14 + 1.52 * u], 46, 14, 0.34);
    }
    line([-0.27, 0.1, 1.66], [0.73, 0.1, 1.66], 0.78);
    field((u, v) => [u - 0.27, 0.10 + 0.32 * v, 1.66], 32, 11, 0.47);
    field((u, v) => [0.24 + (u - 0.5) * (1.05 + 0.43 * v), 0.54 + 0.4 * v, 0.14 - 0.35 * v], 42, 20, 0.42);
    closed([deck(-0.52, 0.14), deck(0.52, 0.14), deck(0.52, 1.66), deck(-0.52, 1.66)], 0.86);
    field((u, v) => deck(u - 0.5, 0.15 + 1.5 * v), 38, 55, 0.35);
    for (const x of [-0.2, 0.2]) for (const r of [0.151, 0.182]) {
      curve(t => deck(x + r * cos(t * tau), 1.18 + r * sin(t * tau)), 82, 0.91);
    }
    for (const h of [0, 0.13]) circle([0.22, 0.51 + h, 0.5], 0.19, 1.17);
    field((u, v) => [0.22 + 0.19 * cos(u * tau), 0.51 + 0.13 * v, 0.5 + 0.19 * sin(u * tau)], 54, 8, 0.74);
  }

  function glasses() {
    yaw = -0.52; pitch = 0.36; center = 0.98; width = 5.55; floorY = 0.08;
    target = [0.98, 1.04, 1.15];
    const round = n => n * (1.5 - 0.5 * n * n);
    for (const s of [-1, 1]) {
      const lens = (a, scale) => {
        const u = round(cos(a)), v = round(sin(a));
        return [s * (0.93 + (0.78 + 0.08 * v) * scale * u), 1 + 0.56 * scale * v + 0.05 * u,
          1.13 - 0.1 * u - 0.07 * u * u + 0.06 * v];
      };
      for (const k of [1.08, 1.04, 0.94, 0.91]) curve(t => lens(t * tau, k), 350, 1.22);
      field((u, v) => lens(u * tau, 0.94 + 0.13 * v), 215, 11, 0.65);
      field((u, v) => lens(u * tau, Math.sqrt(v) * 0.91), 125, 30, 0.30, s === 1);
      // The temples fold down towards the ends.
      const arm = (u, v) => [s * (1.82 - 0.17 * u ** 2), 1.38 - 0.2 * v - 0.51 * u ** 6, 1.06 - 2.74 * u];
      field(arm, 105, 12, 0.69);
      for (const v of [0, 1]) curve(t => arm(t, v), 210, 1.28);
      for (const z of [0.92, 0.99]) line([s * 1.56, 1.47, z], [s * 1.85, 1.45, z], 1.4);
      line([s * 1.85, 1.45, 1], [s * 1.85, 1.14, 1], 1.4);
      for (const r of [0.095, 0.065, 0.025]) circle([s * 1.74, 1.31, 1.1], r, 1.55, s === 1, true);
    }
    for (const h of [1.13, 1.24]) curve(t => [-0.2 + 0.4 * t, h + 0.08 * sin(Math.PI * t), 1.17], 48, 1.5);
    // A viewfinder on the right lens.
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      path([[0.93 + x * 0.23, 1 + y * 0.27, 1.19], [0.93 + x * 0.44, 1 + y * 0.27, 1.19], [0.93 + x * 0.44, 1 + y * 0.1, 1.19]], 1.8, true);
    }
  }

  function pc() {
    yaw = -0.52; pitch = 0.38; center = 1.34; width = 6.15; floorY = 0.06;
    const panel = (x, y) => [x, 0.21 + y, -1.04 - 0.21 * y];
    const rect = (p, x, y, w, h, light, warm) =>
      path([p(x, y), p(x + w, y), p(x + w, y + h), p(x, y + h), p(x, y)], light, warm);
    const base = (x, z) => [x, 0.18, z];
    for (const h of [0.095, 0.18]) rect((x, z) => [x, h, z], -1.79, -1.06, 3.58, 2.45, 1.4);
    field((u, v) => base(-1.79 + 3.58 * u, -1.06 + 2.45 * v), 125, 86, 0.45);
    for (let i = 0; i < 12; ++i) for (let j = 0; j < 5; ++j) rect(base, i * 0.261 - 1.545, j * 0.224 - 0.84, 0.216, 0.182, 0.72);
    rect(base, -0.62, 0.5, 1.24, 0.746, 1.27);
    rect(panel, -1.79, 0, 3.58, 2.28, 1.55);
    rect(panel, -1.7, 0.11, 3.4, 2.08, 1);
    field((u, v) => panel(3.58 * u - 1.79, 2.28 * v), 125, 82, 0.2);
    for (let i = 0; i < 3; ++i) rect(panel, -1.53, 1.54 - 0.48 * i, 0.57, 0.34, i === value ? 1.85 : 0.8, i === value);
    anchors = [0, 1, 2].map(i => panel(-1.24, 1.71 - 0.48 * i));
    target = panel(0.25, 1.18);
    rect(panel, -0.78, 0.4, 2.28, 1.47, 0.86);
    line(panel(-0.6, 1.65), panel(0.37, 1.65), 1.38);
    line(panel(-0.6, 1.52), panel(0.1, 1.52), 0.76);
    const heights = [[2, 5, 3, 4, 8, 7, 10], [10, 9, 8, 6, 4, 5, 3], [3, 5, 8, 4, 7, 9, 6]][value < 0 ? 1 : value];
    if (value < 0) return;
    heights.forEach((h, i) => {
      const x = -0.55 + i * 0.27;
      field((u, v) => panel(x + u * 0.15, 0.59 + v * h * 0.081), 10, h * 4, 1.05, true);
      rect(panel, x, 0.59, 0.15, h * 0.081, 0.92, true);
    });
  }

  function robot() {
    yaw = -0.46; pitch = 0.34; center = 1.28; width = 5.95; floorY = 0.02;
    const desk = [[-2.14, 0.05, -0.96], [2.14, 0.05, -0.96], [2.14, 0.05, 1.3], [-2.14, 0.05, 1.3]];
    path([...desk, desk[0]], 0.82);
    field((u, v) => [-2.14 + 4.28 * u, 0.05, -0.96 + 2.26 * v], 97, 53, 0.29);
    const cylinder = (x, y, z, r, h, warm = false) => {
      for (const dy of [0, h]) circle([x, y + dy, z], r, 1.35, warm);
      field((u, v) => [x + r * cos(tau * u), y + h * v, z + r * sin(tau * u)], Math.ceil(195 * r), Math.ceil(h * 32), 0.73, warm);
    };
    cylinder(-1.36, 0.06, -0.31, 0.54, 0.21);
    cylinder(-1.36, 0.27, -0.31, 0.39, 0.34);
    const joint = (x, y, r) => {
      for (const z of [-0.55, -0.07]) circle([x, y, z], r, 1.4, false, true);
      circle([x, y, -0.06], r * 0.59, 1.45, true, true);
      field((u, v) => [x + r * cos(u * tau), y + r * sin(u * tau), -0.55 + 0.48 * v], 58, 17, 0.65);
    };
    const arm = (a, b, r) => {
      const [x, y] = a, dx = b[0] - x, dy = b[1] - y, d = hypot(dx, dy);
      const p = (u, v, z) => [x + u * dx + (v * r * dy) / d, y + u * dy - (v * r * dx) / d, z];
      for (const v of [-1, 1]) {
        for (const z of [-0.48, -0.14]) line(p(0, v, z), p(1, v, z), 1.42);
        field((u, w) => p(u, v, -0.48 + 0.34 * w), 56, 12, 0.62);
      }
      field((u, w) => p(u, w * 2 - 1, -0.14), 62, 16, 0.52);
    };
    const joints = [[-1.36, 0.62], [-0.83, 2.67], [0.99, 2.04], [1.1, 1.46]];
    joints.forEach((p, i) => {
      if (i) arm(joints[i - 1], p, 0.226 - 0.035 * i);
      joint(...p, [0.32, 0.29, 0.23, 0.16][i]);
    });
    for (const s of [-1, 1]) {
      path([[1.1, 1.43, -0.31], [1.1 + 0.23 * s, 1.25, -0.31], [1.1 + 0.23 * s, 1.02, -0.31], [1.1 + 0.16 * s, 0.94, -0.31]], 1.7);
    }
    anchors = [-1.37, 0, 1.37].map(x => [x, 0.065, 0.84]);
    anchors.forEach((point, i) => circle(point, 0.36, i === value ? 1.25 : 0.86, i === value));
    const x = (value - 1) * 1.37;
    cylinder(x, 0.075, 0.84, 0.205, 0.44, true);
    curve(t => [x + 0.185 + 0.16 * sin(t * Math.PI), 0.3 + 0.137 * cos(t * Math.PI), 0.84], 55, 1.5, true);
    target = [x, 0.514, 0.84];
  }

  // The public arm transfers a sample from the feed tray to a user-selected
  // station. Both links retain their lengths while the pedestal rotates in yaw.
  function workstation(t = 1) {
    yaw = -0.31; pitch = 0.38; center = 1.22; width = 6.2; floorY = 0.0;
    const active = value >= 0;
    const ease = (a, b) => {
      const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return f * f * (3 - 2 * f);
    };
    const pick = ease(0.10, 0.20), drop = ease(0.78, 0.87);
    const lift = 0.80 * (ease(0.20, 0.37) - ease(0.62, 0.78));
    const travel = ease(0.34, 0.66);
    const dest = (active ? value - 1 : 0) * 1.57;
    const x = dest * travel, z = 0.22 + 0.55 * travel;
    const gap = 0.302 - 0.101 * (pick - drop);
    const wrist = 0.97 + lift + 0.39 * (1 - ease(0, 0.10) + ease(0.87, 1));
    const base = [-0.65, 0.59, -0.77];
    const run = hypot(x - base[0], z - base[2]);
    const bearing = Math.atan2(z - base[2], x - base[0]);
    const orient = (r, h, side = 0) => [base[0] + r * cos(bearing) - side * sin(bearing), h, base[2] + r * sin(bearing) + side * cos(bearing)];
    const height = wrist - base[1], reach = hypot(run, height);
    const upper = 1.81, lower = 1.75;
    const angle = Math.atan2(height, run) + Math.acos(Math.max(-1, Math.min(1, (upper ** 2 + reach ** 2 - lower ** 2) / (2 * upper * reach))));
    const elbow = [upper * cos(angle), base[1] + upper * sin(angle)];
    const deck = (dx, y, dz, w, d, warm = false) => {
      const p = (u, v) => [dx + (u - 0.5) * w, y, dz + (v - 0.5) * d];
      path([p(0, 0), p(1, 0), p(1, 1), p(0, 1), p(0, 0)], 1.12, warm);
    };
    const drum = (cx, y, cz, r, h, warm = false) => {
      for (const dh of [0, h]) circle([cx, y + dh, cz], r, 1.25, warm);
      field((u, v) => [cx + r * cos(u * tau), y + v * h, cz + r * sin(u * tau)], 80, 12, 0.76, warm);
    };
    deck(0, 0, 0, 4.7, 2.84);
    deck(0, 0.07, 0, 4.7, 2.84);
    field((u, v) => [(u - 0.5) * 4.7, 0.07, (v - 0.5) * 2.84], 126, 68, 0.32);
    for (const side of [-1, 0, 1]) {
      const selected = active && value === side + 1;
      for (const a of [0.89, 1.05]) deck(side * 1.57, 0.085, 0.77, a, a * 0.86, selected);
      if (selected) field((u, v) => [dest + (u - 0.5) * 0.88, 0.09, 0.77 + (v - 0.5) * 0.7], 32, 24, 0.48, true);
    }
    drum(base[0], 0.08, base[2], 0.48, 0.19);
    drum(base[0], 0.27, base[2], 0.36, 0.32);
    function hinge([r, h], radius) {
      for (const s of [-1, 1]) {
        for (const k of [0.61, 1]) curve(a => orient(r + cos(a * tau) * radius * k, h + sin(a * tau) * radius * k, s * 0.23), 95, 1.48, k < 1);
      }
      field((a, b) => orient(r + cos(a * tau) * radius, h + sin(a * tau) * radius, (b - 0.5) * 0.46), 68, 17, 0.84);
    }
    function link([r0, y0], [r1, y1], radius) {
      const dr = r1 - r0, dy = y1 - y0, d = hypot(dr, dy);
      const pos = (u, v, w) => orient(r0 + u * dr + (radius * v * dy) / d, y0 + u * dy - (radius * v * dr) / d, 0.17 * w);
      for (const side of [-1, 1]) {
        for (const edge of [-1, 1]) line(pos(0, side, edge), pos(1, side, edge), 1.6);
        field((u, v) => pos(u, side, 2 * v - 1), 70, 12, 0.67);
        field((u, v) => pos(u, 2 * v - 1, side), 70, 12, 0.63);
        line(pos(0.15, 0, side), pos(0.85, 0, side), 1.16, true);
      }
    }
    link([0, base[1]], elbow, 0.2);
    link(elbow, [run, wrist], 0.16);
    hinge([0, base[1]], 0.3);
    hinge(elbow, 0.25);
    hinge([run, wrist], 0.19);
    drum(x, wrist - 0.37, z, 0.136, 0.29);
    for (const s of [-1, 1]) {
      for (const dz of [-0.071, 0.071]) {
        path([[x, wrist - 0.34, z + dz], [x + gap * s, wrist - 0.46, z + dz], [x + gap * s, wrist - 0.68, z + dz]], 1.55, true);
      }
      field((u, v) => [x + gap * s, wrist - 0.46 - 0.22 * u, z + (v - 0.5) * 0.14], 18, 13, 1.16, true);
    }
    if (active) {
      drum(x, 0.10 + lift, z, 0.196, 0.32, true);
      circle([x, 0.431 + lift, z], 0.122, 1.6, true);
      for (let i = 0; i < 48; i++) {
        const u = i / 48;
        dot([u * dest, 0.14 + 0.43 * sin(u * Math.PI), 0.22 + 0.55 * u], 0.85, true);
      }
    }
    target = [x, 0.42 + lift, z];
  }

  let room;
  function speakers() {
    room ??= buildParticles();
    yaw = 0; pitch = 0.34; center = 1.12; width = 5.45; floorY = 0;
    target = [CENTERS[value][0], 0.96, CENTERS[value][2] + 1.4];
    for (const {slot, start: s0, count} of room.layers) {
      if (slot > 2) continue;
      for (let i = s0; i < s0 + count; ++i) {
        const [x, y, z] = room.pos.subarray(i * 3, i * 3 + 3);
        const light = room.meta[4 * i] === 5 ? 0.12 : 0.37 + room.normals[3 * i + 1] * 0.17;
        dot([x, y, z + 1.4], light * (value === slot ? 1.7 : 0.76), value === slot);
      }
    }
  }

  function syncSize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const w = Math.round(cw * ratio), h = Math.round(ch * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (glCanvas) {
      glCanvas.hidden = canvas.hidden;
      glCanvas.style.left = canvas.offsetLeft + "px";
      glCanvas.style.top = canvas.offsetTop + "px";
      glCanvas.style.width = cw + "px";
      glCanvas.style.height = ch + "px";
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = w;
        glCanvas.height = h;
      }
    }
  }

  // Draw crisp 3D-projected HUD readouts on top of the WebGL optical stage.
  function drawWebGLOverlay(cam, scatter) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!cam) return;
    const proj = pt => OpticalStage.projectPoint(cam.vp, pt[0], pt[1], pt[2], w, h);
    const pTarget = proj(target);
    const forward = -cam.fwd[2]; // >0 when looking at the front face
    const screenVisible = name === "cockpit" && forward > 0.18;
    projected = (name === "cockpit" && !screenVisible) ? [] : anchors.map(p => {
      const q = proj(p);
      return q ? [q[0], q[1]] : [-9999, -9999];
    });

    // Helper: set an exact local tangent-plane affine matrix in canvas pixels
    function setPlaneTransform(origin, uPoint, downPoint) {
      const o = proj(origin), u = proj(uPoint), d = proj(downPoint);
      if (!o || !u || !d) return false;
      ctx.setTransform(u[0] - o[0], u[1] - o[1], d[0] - o[0], d[1] - o[1], o[0], o[1]);
      return true;
    }

    if (name === "cockpit" && screenVisible) {
      ctx.save();
      if (setPlaneTransform(display(0, 0), display(1, 0), display(0, -1))) {
        const fade = Math.max(0, 1 - scatter * 1.1);
        ctx.globalAlpha = 0.88 * fade;
        ctx.fillStyle = "#0b0c10";
        ctx.beginPath();
        ctx.roundRect(-0.77, -0.48, 1.54, 0.96, 0.14);
        ctx.fill();
        ctx.strokeStyle = label ? "rgba(230,209,171,.48)" : "rgba(195,198,205,.24)";
        ctx.lineWidth = 0.016;
        ctx.stroke();

        // Interactive - / + touch rings in standalone devices.html mode
        if (choose) {
          for (const x of [-0.60, 0.60]) {
            ctx.strokeStyle = "rgba(230,209,171,.78)";
            ctx.lineWidth = 0.016;
            ctx.beginPath();
            ctx.arc(x, 0, 0.108, 0, tau);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 0.055, 0);
            ctx.lineTo(x + 0.055, 0);
            if (x > 0) {
              ctx.moveTo(x, -0.055);
              ctx.lineTo(x, 0.055);
            }
            ctx.stroke();
          }
        }
        // Subtle ambient golden climate track & indicator
        ctx.strokeStyle = "rgba(255,255,255,.16)";
        ctx.lineWidth = 0.014;
        ctx.beginPath();
        ctx.moveTo(-0.54, 0.31);
        ctx.lineTo(0.54, 0.31);
        ctx.stroke();
        if (label) {
          const x = Math.max(-0.52, Math.min(0.52, (value - 1) * 0.44));
          ctx.strokeStyle = "rgba(230,209,171,.78)";
          ctx.lineWidth = 0.018;
          ctx.beginPath();
          ctx.moveTo(-0.54, 0.31);
          ctx.lineTo(x, 0.31);
          ctx.stroke();
          ctx.fillStyle = "rgba(250,237,214,.96)";
          ctx.beginPath();
          ctx.arc(x, 0.31, 0.036, 0, tau);
          ctx.fill();
        }
        ctx.globalAlpha = fade;
        ctx.fillStyle = label ? "#f7e3bd" : "#c5c8cf";
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.font = "560 0.34px system-ui, -apple-system, sans-serif";
        ctx.fillText(label ? label.replace(" ", "") : "– –", 0, -0.02, 0.96);
      }
      ctx.restore();
      return;
    }

    if (value < 0 || name === "room") return;

    if (name === "glasses" && label && forward > 0.35) {
      ctx.save();
      const o = [0.93, 1.0, 1.19];
      const u = [1.93, 1.0, 1.09];
      const d = [0.93, 0.0, 1.13];
      if (setPlaneTransform(o, u, d)) {
        const fade = Math.max(0, 1 - scatter);
        ctx.globalAlpha = 0.72 * fade;
        ctx.fillStyle = "rgba(10,11,15,.68)";
        ctx.beginPath();
        ctx.roundRect(-0.43, -0.25, 0.86, 0.50, 0.08);
        ctx.fill();
        ctx.globalAlpha = 0.96 * fade;
        ctx.fillStyle = "#f7e3bd";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "600 0.22px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(label.replace(" · ", "–"), 0, 0, 0.76);
      }
      ctx.restore();
      return;
    }

    if (name === "pc" && !choose && forward > 0.2 && label) {
      ctx.save();
      const panel = (x, y) => [x, 0.21 + y, -1.04 - 0.21 * y];
      if (setPlaneTransform(panel(0.95, 1.72), panel(1.95, 1.72), panel(0.95, 0.72))) {
        ctx.globalAlpha = Math.max(0, 1 - scatter);
        ctx.fillStyle = "#f7e3bd";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "650 0.28px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(label.padStart(2, "0"), 0, 0);
      }
      ctx.restore();
    }

    // Subtle focus beacon in standalone interactive selection mode (devices.html)
    if (choose && pTarget) {
      const px = Math.max(1.2, Math.min(w, h) / 360);
      ctx.save();
      ctx.strokeStyle = "rgba(230,209,171,.85)";
      ctx.lineWidth = px;
      ctx.beginPath();
      ctx.arc(pTarget[0], pTarget[1], px * 9.5, 0, tau);
      ctx.stroke();
      ctx.fillStyle = "#f7e3bd";
      ctx.beginPath();
      ctx.arc(pTarget[0], pTarget[1], px * 3.4, 0, tau);
      ctx.fill();
      ctx.restore();
    }
  }

  let playback, pulseFrame;

  // Render via WebGL optical engine (primary) or 2D Canvas (graceful fallback)
  function draw(scatter, now = performance.now()) {
    syncSize();
    const w = canvas.width, h = canvas.height;
    if (!w || !h || !name) return;

    const progress = playback && playback.audio.duration ? playback.audio.currentTime / playback.audio.duration : 0;
    const power = playback ? playback.wave[Math.floor(progress * playback.wave.length)] || 0 : 0;
    const sweep = width * (progress - 0.5);

    if (stage) {
      const aspect = w / Math.max(h, 1);
      const tall = name === "pc" || name === "robot";
      const fov = 38 * (Math.PI / 180);
      const baseDist = name === "glasses" ? 6.1 : tall ? 7.35 : 7.05;
      const dist = baseDist / Math.min(1.12, Math.max(0.62, aspect * 0.86));
      const breathe = reduced.matches ? 0 : Math.sin(now * 0.00045) * 0.025;
      const camYaw = -(yaw + turn + 0.11 * scatter) + ptrYaw + breathe;
      const camPitch = Math.max(0.14, Math.min(0.88, pitch + tilt + 0.04 * scatter + ptrPitch));
      const aim = [0, center, 0];
      const cam = stage.render({
        aim,
        dist,
        yaw: camYaw,
        pitch: camPitch,
        fov,
        shiftY: name === "cockpit" ? -0.02 : -0.03,
        lightTarget: target,
        time: now * 0.001,
        active: value >= 0,
        scatter,
        sweep,
        power,
        calm: reduced.matches ? 0 : 1,
        volScale: name === "glasses" ? 0.90 : 1.0,
      });
      drawWebGLOverlay(cam, scatter);
      return;
    }

    // Fallback 2D orthographic Canvas renderer (when WebGL is unavailable)
    const tall = name === "pc" || name === "robot";
    const scale = Math.min(w / width, h / (name === "robot" && !choose ? 3.87 : tall ? 4.35 : name === "glasses" ? 3.18 : 3.96));
    const a = yaw + turn + 0.11 * scatter, b = pitch + tilt + 0.04 * scatter;
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const mid = h * 0.49;
    ctx.clearRect(0, 0, w, h);
    const projection = (x, y, z) => {
      const depth = z * ca - x * sa;
      return [w / 2 + (x * ca + z * sa) * scale, mid - ((y - center) * cb - depth * sb) * scale];
    };
    const [tx, ty] = projection(...target);
    const screenVisible = name === "cockpit" && ca > 0.18;
    projected = name === "cockpit" && !screenVisible ? [] : anchors.map(p => projection(...p));
    const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, scale * 1.4);
    glow.addColorStop(0, value < 0 ? "#a0a8b511" : "#f6bd6c28");
    glow.addColorStop(1, "#f6bd6c00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    const px = Math.max(scale / 94, 0.9);
    const groundY = mid + (name === "glasses" ? 0.74 : center) * scale * cb;
    for (let j = 1; j < 16; ++j) {
      const r = scale * (0.32 + 0.16 * j);
      ctx.fillStyle = silver;
      for (let k = 0; k < j * 22; ++k) {
        const theta = (k * tau) / (j * 22) + 0.2 * j;
        const y = groundY + r * sb * sin(theta);
        ctx.globalAlpha = (tall ? 0.12 : 0.19) * sin((j * Math.PI) / 16) * Math.min(1, Math.max(0, (h - y) / (0.12 * h)));
        ctx.fillRect(w / 2 + r * cos(theta), y, px, px);
      }
    }
    for (let i = 0; i < points.length; i++) {
      if (i === screenStart && screenVisible) {
        ctx.save();
        ctx.transform(ca, -sa * sb, 0.28 * sa, cb + 0.28 * ca * sb, tx, ty);
        ctx.globalAlpha = 0.98 * (1 - scatter);
        ctx.fillStyle = "#171613";
        ctx.beginPath();
        ctx.roundRect(-0.778 * scale, -0.485 * scale, 1.556 * scale, 0.97 * scale, 0.16 * scale);
        ctx.fill();
        ctx.restore();
      }
      const p = points[i];
      const depth = p.z * ca - p.x * sa;
      const size = p.size * px * (p.warm && value >= 0 ? 1.12 : 1);
      const sc = scale * scatter * scatter * (1 + 0.23 * p.x);
      const intensity = scatter > 0 ? Math.max(0, 1 - Math.abs(p.x + 6 * scatter - 3) / 0.52) : 0;
      const pulse = power && Math.max(0, 1 - Math.abs(p.x * ca + p.z * sa - sweep) / 0.59) * power;
      ctx.globalAlpha = Math.min(1, p.light * (0.87 + 0.146 * depth + 0.52 * intensity + pulse)) * (1 - scatter * 0.78);
      ctx.fillStyle = value >= 0 && (p.warm || intensity > 0.68 || pulse > 0.26) ? gold : silver;
      ctx.fillRect(w / 2 + (p.x * ca + p.z * sa) * scale + sc * (p.size - 1.2),
        mid - ((p.y - center) * cb - depth * sb) * scale + sc * (p.light - 0.52), size, size);
    }
    ctx.globalAlpha = 1;
    if (name === "cockpit") {
      if (screenVisible) {
        ctx.save();
        ctx.transform(ca, -sa * sb, 0.28 * sa, cb + 0.28 * ca * sb, tx, ty);
        ctx.fillStyle = label ? gold : silver;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.font = "550 " + scale * 0.348 + "px system-ui, sans-serif";
        ctx.fillText(label.replace(" ", "") || "– –", 0, 0, scale * 0.89);
        ctx.restore();
      }
      return;
    }
    if (value < 0 || name === "room") return;
    if (name === "pc" && !choose && ca > 0.2 && label) {
      const [x, y] = projection(1.03, 1.94, -1.4);
      ctx.save();
      ctx.transform(ca, -sa * sb, 0.21 * sa, cb + 0.21 * ca * sb, x, y);
      ctx.fillStyle = gold;
      ctx.font = "650 " + scale * 0.28 + "px ui-monospace,monospace";
      ctx.fillText(label.padStart(2, "0"), -0.22 * scale, 0.09 * scale);
      ctx.restore();
    }
    if (name === "robot" && !choose) return;
    ctx.strokeStyle = gold;
    ctx.lineWidth = px;
    ctx.beginPath();
    ctx.arc(tx, ty, px * 9, 0, tau);
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(tx, ty, px * 3.7, 0, tau);
    ctx.fill();
    if (name === "glasses" && label && ca > 0.4) {
      const [x, y] = projection(0.93, 1, 1.19);
      ctx.save();
      ctx.transform(ca - 0.1 * sa, -(sa + 0.1 * ca) * sb - 0.05 * cb, 0, cb, x, y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 " + scale * 0.23 + "px ui-monospace, monospace";
      ctx.fillText(label.replace(" · ", "–"), 0, 0, scale * 0.77);
      ctx.restore();
    }
  }

  let duration, scatterAmount, motion = null;
  function stopIdleLoop() {
    cancelAnimationFrame(activeLoop);
    activeLoop = 0;
  }
  function startIdleLoop() {
    if (!stage || reduced.matches || activeLoop || !name) return;
    const tick = now => {
      if (!name || canvas.hidden) {
        activeLoop = 0;
        return;
      }
      activeLoop = requestAnimationFrame(tick);
      if (document.hidden || frame || motion) return;
      if (!drag && now - lastClock < 30) return;
      const dt = Math.min(0.05, (now - lastClock) / 1000 || 0.016);
      lastClock = now;
      const k = Math.min(1, dt * 4.2);
      ptrYaw += (targetPtrYaw - ptrYaw) * k;
      ptrPitch += (targetPtrPitch - ptrPitch) * k;
      draw(0, now);
    };
    activeLoop = requestAnimationFrame(tick);
  }

  function animate(now) {
    start ??= now;
    const t = reduced.matches ? 0 : Math.max(0, 1 - (now - start) / duration);
    if (!last || now - last > 24 || !t) {
      draw(t * t * scatterAmount, now);
      last = now;
    }
    if (t) frame = requestAnimationFrame(animate);
    else {
      frame = null;
      startIdleLoop();
    }
  }
  function refresh() {
    if (motion) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(now => {
      frame = null;
      draw(0, now);
      startIdleLoop();
    });
  }

  new ResizeObserver(() => {
    syncSize();
    if (name && !frame) refresh();
  }).observe(canvas);

  window.addEventListener("pointermove", e => {
    if (!stage || drag || e.pointerType === "touch" || !name || canvas.hidden) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    targetPtrYaw = -nx * 0.075;
    targetPtrPitch = ny * 0.032;
  });

  const clamp = (n, bound) => Math.max(-bound, Math.min(bound, n));
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x: e.clientX, y: e.clientY, turn, tilt};
  };
  canvas.onpointermove = e => {
    if (drag && canvas.hasPointerCapture(e.pointerId)) {
      turn = drag.turn + (e.clientX - drag.x) * 0.009;
      tilt = clamp(drag.tilt + (e.clientY - drag.y) * 0.004, 0.29);
      refresh();
    }
  };
  canvas.onpointerup = e => {
    if (!choose || !drag || !e.isPrimary || hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) return;
    const r = canvas.getBoundingClientRect();
    const distances = projected.map(([x, y]) =>
      hypot((x * r.width) / canvas.width + r.x - e.clientX, (y * r.height) / canvas.height + r.y - e.clientY));
    const best = Math.min(...distances);
    if (name === "cockpit") {
      const button = distances.indexOf(best);
      if (best < Math.max(17, r.width * 0.055)) choose(Math.min(2, Math.max(0, value + (button ? 1 : -1))));
    } else if (best < Math.max(18, r.width * 0.088)) choose(distances.indexOf(best));
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = e => {
    if (e.key === "ArrowLeft") turn -= 0.15;
    else if (e.key === "ArrowRight") turn += 0.15;
    else if (e.key === "Home") turn = tilt = 0;
    else return;
    e.preventDefault();
    refresh();
  };
  canvas.ondblclick = () => { turn = tilt = 0; refresh(); };

  function show(device, choice, readout) {
    if (name === device && value === choice && label === readout) return;
    const changed = name !== device;
    if (changed) turn = tilt = 0;
    show.stop();
    name = device;
    value = choice;
    label = readout;
    anchors = [];
    screenStart = null;
    seed = 76;
    points = [];
    ({room: speakers, cockpit, glasses, pc, robot: choose ? robot : workstation})[name]();
    if (glCanvas) glCanvas.hidden = false;
    if (stage) stage.uploadCloud(points, floorY);
    if ((changed || !choose) && !reduced.matches) {
      duration = changed ? 780 : 420;
      scatterAmount = changed ? 0.92 : 0.30;
      start = last = null;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(animate);
    } else refresh();
  }
  show.playback = (audio, wave) => {
    cancelAnimationFrame(pulseFrame);
    if (!audio || reduced.matches || !name) {
      if (playback && name && !frame) refresh();
      playback = null;
      return;
    }
    const peak = Math.max(...wave, 1);
    playback = {audio, wave: wave.map(x => Math.sqrt(x / peak))};
    if (stage) {
      startIdleLoop();
      return;
    }
    let lastDraw = 0;
    const sweep = now => {
      if (now - lastDraw > 40 && !frame && !audio.paused) {
        draw(0, now);
        lastDraw = now;
      }
      pulseFrame = requestAnimationFrame(sweep);
    };
    pulseFrame = requestAnimationFrame(sweep);
  };
  show.stop = () => {
    show.playback(null);
    stopIdleLoop();
    cancelAnimationFrame(frame);
    frame = null;
    motion = null;
    name = null;
    if (glCanvas) glCanvas.hidden = true;
  };
  show.move = onComplete => {
    if (name !== "robot" || value < 0 || choose) return;
    cancelAnimationFrame(frame);
    stopIdleLoop();
    motion = {since: performance.now(), last: 0};
    function next(now) {
      if (!motion) return;
      const progress = reduced.matches ? 1 : Math.min(1, (now - motion.since) / 3100);
      if (now - motion.last >= 24 || progress === 1) {
        points.length = 0;
        seed = 76;
        workstation(progress);
        if (stage) stage.uploadCloud(points, floorY);
        draw(0, now);
        motion.last = now;
      }
      if (progress < 1) frame = requestAnimationFrame(next);
      else {
        motion = frame = null;
        startIdleLoop();
        onComplete();
      }
    }
    frame = requestAnimationFrame(next);
  };
  return show;
}
