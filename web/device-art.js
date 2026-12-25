"use strict";

// Sculptural 3D point-cloud worlds for all four EverOS Voiceprint device scenes:
//   02 cockpit  — Panoramic EV Sanctuary (sweeping wing dash, thermal airflow, route horizon)
//   03 glasses  — Minimalist Titanium AR Optics + floating 3D holographic underground garage
//   04 pc       — Flagship CNC Gaming Laptop + Mouse + EverOS Puck + 3D Holographic Boss Arena & Game HUD
//   05 robot    — Biomorphic 6-DOF Cobot + optical analyzer workcell + parabolic transfer arc
// Uses true 3D surface normals (key + Fresnel rim shading) and animated spatial flow streams
// via the shared WebGL OpticalStage engine, with automatic 2D Canvas fallback.
function deviceArt(canvas, choose, opts = {}) {
  const ctx = canvas.getContext("2d");
  const tau = Math.PI * 2, {sin, cos, hypot, PI} = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const silver = "#e2e5e6", gold = "#ffcf8d";
  const onPick = opts.onPick || null;
  let points, seed, target, yaw, pitch, center, width, floorY = 0, screenStart;
  let name, value, label, sceneMode = "", langEn = false, drag, turn = 0, tilt = 0, frame, start, last;
  let anchors = [], projected = [], metaState = {};
  let ptrYaw = 0, ptrPitch = 0, targetPtrYaw = 0, targetPtrPitch = 0;
  let shiftX = 0, targetShiftX = 0;
  let glCanvas = null, stage = null, activeLoop = 0, lastClock = 0;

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

  function norm3(x, y, z) {
    const l = hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  function dot([x, y, z], light, warm = false, n = null, role = null, u = null, spd = null) {
    const pt = {
      x, y, z, warm,
      light: light * (0.48 + 0.52 * random()),
      size: 0.58 + random() * 0.54,
    };
    if (n) { pt.nx = n[0]; pt.ny = n[1]; pt.nz = n[2]; }
    if (role != null) pt.role = role;
    if (u != null) pt.u = u;
    if (spd != null) pt.spd = spd;
    points.push(pt);
  }

  function curve(fn, n, light = 1, warm = false, role = 1) {
    const steps = Math.ceil(n * 1.32);
    for (let i = 0; i <= steps; ++i) dot(fn(i / steps), light, warm, null, role);
  }

  function line(a, b, light = 1, warm = false, role = 1) {
    const delta = b.map((v, i) => v - a[i]);
    curve(t => delta.map((d, i) => a[i] + t * d), Math.ceil(74 * hypot(...delta)) || 1, light, warm, role);
  }

  function path(vertices, light, warm = false, role = 1) {
    for (let i = 1; i < vertices.length; ++i) line(vertices[i - 1], vertices[i], light, warm, role);
  }

  function circle([x, y, z], r, light, warm = false, upright = false, role = 1) {
    curve(t => [
      x + cos(t * tau) * r,
      y + (upright ? r * sin(t * tau) : 0),
      z + (upright ? 0 : r * sin(t * tau)),
    ], Math.max(32, Math.ceil(400 * r)), light, warm, role);
  }

  // True 3D parametric surface sampler with finite-difference surface normals (role = 0)
  function surface(fn, cols, rows, light, warm = false, flip = false) {
    const cN = Math.ceil(cols * 1.24), rN = Math.ceil(rows * 1.24);
    const eps = 0.004;
    for (let i = 0; i < cN; ++i) {
      for (let j = 0; j < rN; ++j) {
        const u = (i + 0.65 * random()) / cN;
        const v = (j + 0.65 * random()) / rN;
        const p = fn(u, v);
        if (!p) continue;
        const ua = Math.max(0, u - eps), ub = Math.min(1, u + eps);
        const va = Math.max(0, v - eps), vb = Math.min(1, v + eps);
        const pua = fn(ua, v) || p, pub = fn(ub, v) || p;
        const pva = fn(u, va) || p, pvb = fn(u, vb) || p;
        const tux = pub[0] - pua[0], tuy = pub[1] - pua[1], tuz = pub[2] - pua[2];
        const tvx = pvb[0] - pva[0], tvy = pvb[1] - pva[1], tvz = pvb[2] - pva[2];
        let nx = tuy * tvz - tuz * tvy;
        let ny = tuz * tvx - tux * tvz;
        let nz = tux * tvy - tuy * tvx;
        if (flip) { nx = -nx; ny = -ny; nz = -nz; }
        dot(p, light, warm, norm3(nx, ny, nz), 0);
      }
    }
  }

  // Smooth tapered cylindrical loft between arbitrary 3D points with true radial normals
  function tube(a, b, r0, r1, rings, segs, light, warm = false) {
    const rgN = Math.ceil(rings * 1.28), sgN = Math.ceil(segs * 1.28);
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = hypot(dx, dy, dz) || 1;
    const tx = dx / len, ty = dy / len, tz = dz / len;
    const up = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const b1 = norm3(ty * up[2] - tz * up[1], tz * up[0] - tx * up[2], tx * up[1] - ty * up[0]);
    const b2 = norm3(ty * b1[2] - tz * b1[1], tz * b1[0] - tx * b1[2], tx * b1[1] - ty * b1[0]);
    const slope = (r0 - r1) / len;
    for (let i = 0; i < rgN; ++i) {
      for (let j = 0; j < sgN; ++j) {
        const t = (i + 0.65 * random()) / rgN;
        const ang = ((j + 0.65 * random()) / sgN) * tau;
        const ca = cos(ang), sa = sin(ang);
        const rad = r0 + (r1 - r0) * t;
        const rx = b1[0] * ca + b2[0] * sa;
        const ry = b1[1] * ca + b2[1] * sa;
        const rz = b1[2] * ca + b2[2] * sa;
        const px = a[0] + dx * t + rx * rad;
        const py = a[1] + dy * t + ry * rad;
        const pz = a[2] + dz * t + rz * rad;
        dot([px, py, pz], light, warm, norm3(rx + tx * slope, ry + ty * slope, rz + tz * slope), 0);
      }
    }
  }

  // Sculpted normal-lit ellipsoid (joints, crystals, rounded nodes)
  function sphere([cx, cy, cz], rx, ry, rz, rings, segs, light, warm = false) {
    const rgN = Math.ceil(rings * 1.25), sgN = Math.ceil(segs * 1.25);
    for (let i = 0; i < rgN; ++i) {
      for (let j = 0; j < sgN; ++j) {
        const v = (i + 0.5 + (random() - 0.5) * 0.6) / rgN;
        const u = (j + random()) / sgN;
        const phi = v * PI, th = u * tau;
        const sp = sin(phi), cp = cos(phi), ct = cos(th), st = sin(th);
        const nx = sp * ct, ny = cp, nz = sp * st;
        dot([cx + rx * nx, cy + ry * ny, cz + rz * nz], light, warm, norm3(nx / rx, ny / ry, nz / rz), 0);
      }
    }
  }

  // Animated spatial data / airflow / projection light stream (role = 2)
  function stream(fn, count, light = 1.0, warm = true, spd = 0.42) {
    const n = Math.ceil(count * 1.35);
    for (let i = 0; i < n; ++i) {
      const u = (i + random() * 0.6) / n;
      dot(fn(u), light, warm, null, 2, u, spd);
    }
  }

  // Curved floating center display plane for Smart Cockpit
  const display = (x, y) => [0.22 + x, 1.38 + y, -0.44 - 0.24 * y - 0.055 * x * x];

  /* ============================================================================
   * 02 · SMART COCKPIT — Panoramic Autonomous EV Sanctuary
   * Sweeping curved wing dashboard with Fresnel normals, full-width champagne
   * ambient light blade, minimalist sport yoke, EverOS rotary crystal dial,
   * ventilated driver seat bolster with rising thermal airflow streams, and a
   * panoramic windshield navigation horizon adapting to Maya vs Jules.
   * ========================================================================== */
  function cockpit() {
    yaw = -0.22; pitch = 0.23; center = 1.18; width = 6.6; floorY = -0.06;
    target = display(0, 0);
    anchors = [-0.62, 0.62].map(x => display(x, 0));
    const active = value >= 0;
    const preferHighway = value > 0.85; // Maya 21°C (~0.72) avoids highways; Jules 23°C (~1.09) prefers highways
    metaState = {preferHighway};

    const round = n => n * (1.5 - 0.5 * n * n);
    const bezel = (plane, w, h, light, warm = false) =>
      curve(t => plane(w * round(cos(t * tau)), h * round(sin(t * tau))), 220, light, warm);

    // 1. Sweeping Panoramic Wing Dashboard (fluid architectural crescent with real surface normals)
    const wingDash = (u, v) => {
      const x = (u - 0.5) * 6.0;
      const arch = 1 - (x / 3.1) ** 2;
      const cowl = 0.14 * sin(v * PI) + 0.08 * arch;
      const driverBump = 0.10 * Math.exp(-((x + 1.18) ** 2) / 0.55) * sin(v * PI);
      const y = 1.14 + cowl + driverBump - 0.014 * x * x;
      const z = -1.48 + v * (1.02 + 0.045 * x * x) + 0.16 * (1 - arch);
      return [x, y, z];
    };
    surface(wingDash, 150, 34, 0.62, false, true);
    curve(t => wingDash(t, 0.04), 240, 0.85);
    curve(t => wingDash(t, 0.96), 260, 1.15);

    // Sculpted lower dash fascia & continuous champagne ambient light blade
    const lowerFascia = (u, v) => {
      const x = (u - 0.5) * 5.9;
      const arch = 0.045 * x * x;
      return [x, 0.72 + 0.42 * v - 0.012 * x * x, -0.52 + arch - 0.18 * v];
    };
    surface(lowerFascia, 128, 22, 0.50, false, false);
    // Luminous champagne ambient light ribbon sweeping continuously across cabin & doors
    curve(t => {
      const x = (t - 0.5) * 5.88;
      return [x, 1.07 - 0.012 * x * x, -0.50 + 0.048 * x * x];
    }, 260, 1.45, true);
    stream(u => {
      const x = (u - 0.5) * 5.8;
      return [x, 1.08 - 0.012 * x * x, -0.49 + 0.048 * x * x];
    }, 110, 1.15, true, 0.24);

    // 2. Sculpted Panoramic Canopy A-Pillars & Sweeping Glass Roof Arch (true cylindrical tubes)
    for (const s of [-1, 1]) {
      const baseP = [s * 2.92, 1.14, -1.16];
      const topP = [s * 2.18, 2.68, -0.18];
      tube(baseP, topP, 0.085, 0.068, 44, 14, 0.84);
      // Curved side door wing sweeping smoothly back into peripheral optical DoF
      const doorWing = (u, v) => [
        s * (2.94 + 0.14 * sin(u * PI) - 0.09 * v),
        1.14 - 0.20 * u - 0.82 * v,
        -1.14 + 2.55 * u - 0.08 * v,
      ];
      surface(doorWing, 68, 20, 0.44, false, s < 0);
      curve(t => doorWing(t, 0.16), 110, 1.15, true);
      // Overhead panoramic canopy arch
      const roof = (u, v) => [
        s * (1 - u) * 2.18,
        2.68 + 0.16 * sin(u * PI * 0.5) - 0.04 * v,
        -0.18 - 0.12 * v,
      ];
      surface(roof, 52, 8, 0.54, false, false);
    }
    // Floating minimalist frameless mirror
    bezel((x, y) => [x, y + 2.42, -0.24], 0.34, 0.085, 0.95);

    // 3. Sculpted Minimalist Sport Steering Yoke (toroidal loft with true normals)
    const wheel = (x, y, z = 0) => [-1.24 + x, 1.08 + y, 0.68 - 0.29 * y + z];
    const yokeRim = (u, v) => {
      const a = u * tau, b = v * tau;
      const rTube = 0.056;
      const rx = 0.64, ry = 0.52;
      const cx = rx * cos(a);
      const cy = Math.max(-0.41, ry * sin(a));
      const nx = cos(a), ny = sin(a);
      return wheel(cx + nx * rTube * cos(b), cy + ny * rTube * cos(b), rTube * sin(b));
    };
    surface(yokeRim, 150, 18, 0.94, false, false);
    // Sculpted center steering boss & minimalist horizontal titanium spokes
    sphere(wheel(0, -0.02, 0.02), 0.19, 0.15, 0.08, 18, 26, 0.86);
    for (const s of [-1, 1]) {
      tube(wheel(s * 0.17, -0.02, 0.01), wheel(s * 0.59, -0.02, 0), 0.052, 0.036, 18, 12, 0.92);
      line(wheel(s * 0.28, 0.01, 0.045), wheel(s * 0.45, 0.01, 0.045), 1.35, true);
    }
    // Sculpted minimal driver cluster horizon arc (recessed behind yoke)
    curve(t => [-1.24 + 0.62 * cos(PI * (0.88 - 0.76 * t)), 1.38 + 0.28 * sin(PI * (0.88 - 0.76 * t)), -0.64], 90, 1.15, true);

    // 4. Cantilevered Floating Center Console Spine + Luminous EverOS Rotary Acoustic Crystal
    const spine = (u, v) => {
      const x = 0.22 + (u - 0.5) * (0.98 - 0.16 * v);
      const z = -0.06 + 1.72 * v;
      const y = 0.60 - 0.14 * v + 0.06 * sin(u * PI);
      return [x, y, z];
    };
    surface(spine, 52, 68, 0.54, false, true);
    for (const s of [-1, 1]) {
      curve(t => spine(s < 0 ? 0.03 : 0.97, t), 95, 1.05, true);
      // Sculpted side console flank
      surface((u, v) => [0.22 + s * (0.49 - 0.08 * u), 0.12 + v * (0.46 - 0.12 * u), -0.06 + 1.72 * u], 44, 14, 0.36, false, s < 0);
    }
    // Luminous EverOS Core Rotary Crystal Dial on the floating console
    tube([0.22, 0.54, 0.52], [0.22, 0.69, 0.52], 0.19, 0.17, 16, 48, 1.05, false);
    circle([0.22, 0.70, 0.52], 0.165, 1.45, true, false, 3);
    circle([0.22, 0.56, 0.52], 0.24, 0.95, true, false, 3);
    circle([0.22, 0.55, 0.52], 0.33, 0.55, true, false, 3);

    // 5. Foreground Sculpted Driver Seat Bolster Contour + Animated Climate Airflow Ribbons
    const seatBolster = (u, v) => {
      const a = (u - 0.5) * 1.45;
      const y = 0.08 + v * 0.95;
      const x = -1.26 + 0.62 * sin(a) - 0.05 * v;
      const z = 1.62 + 0.24 * cos(a) + 0.18 * v;
      return [x, y, z];
    };
    surface(seatBolster, 42, 30, 0.38, false, false);
    // Ethereal rising climate & seat ventilation airflow streams (role = 2!)
    const flowSpeed = preferHighway ? 0.28 : 0.46; // Ventilated seats = livelier shimmering upward breeze
    for (let k = 0; k < 5; k++) {
      const fx = -0.35 + k * 0.28;
      stream(u => [
        fx + 0.08 * sin(u * PI * 2.2 + k),
        0.84 + u * 0.68,
        -0.38 + 0.18 * u + 0.06 * cos(u * PI * 2),
      ], 34, 0.95, true, flowSpeed + k * 0.03);
    }
    if (!preferHighway) {
      // Extra subtle seat-ventilation rising currents from driver bolster for Maya
      for (let k = 0; k < 3; k++) {
        const sx = -1.45 + k * 0.22;
        stream(u => [sx + 0.05 * sin(u * PI * 2 + k), 0.32 + u * 0.72, 1.44 - 0.16 * u], 28, 0.78, true, 0.36 + k * 0.04);
      }
    }

    // 6. Panoramic Windshield AR-HUD Spatial Navigation Horizon (lifted clearly through glass!)
    for (let lane = -1; lane <= 1; lane += 2) {
      stream(u => {
        const z = -1.62 - u * 4.15;
        const curveX = preferHighway ? 0.04 * u : -0.18 + 1.12 * sin(u * 2.25);
        const halfW = (0.86 - 0.50 * u) * (preferHighway ? 1.08 : 0.78);
        return [curveX + lane * halfW, 1.62 + 0.58 * u, z];
      }, 76, active ? 1.42 : 0.34, true, preferHighway ? 0.62 : 0.36);
    }
    // Luminous center AR-HUD route ribbon + gentle horizon chevron ticks
    stream(u => {
      const z = -1.62 - u * 4.15;
      const curveX = preferHighway ? 0.04 * u : -0.18 + 1.12 * sin(u * 2.25);
      return [curveX, 1.65 + 0.58 * u, z];
    }, 64, active ? 1.66 : 0.25, true, preferHighway ? 0.68 : 0.42);
    if (active) {
      for (let k = 1; k <= 4; k++) {
        const u = k * 0.21;
        const z = -1.62 - u * 4.15;
        const cx = preferHighway ? 0.04 * u : -0.18 + 1.12 * sin(u * 2.25);
        const cy = 1.65 + 0.58 * u;
        const cw = (0.28 - 0.14 * u) * (preferHighway ? 1.15 : 0.9);
        path([[cx - cw, cy, z + 0.08], [cx, cy + 0.03, z - 0.06], [cx + cw, cy, z + 0.08]], 1.05, true);
      }
    }

    // 7. Floating Curved Center Display Bezel
    bezel(display, 0.86, 0.54, 1.45, true);
    bezel(display, 0.81, 0.49, 0.82);
    screenStart = points.length;
    if (choose) {
      for (const x of [-0.62, 0.62]) {
        curve(t => display(x + 0.11 * cos(t * tau), 0.11 * sin(t * tau)), 52, 0.90, true);
      }
    }
  }

  /* ============================================================================
   * 03 · SMART GLASSES — Minimalist Titanium AR Optics + 3D Holographic Garage
   * Ultra-slim sculpted titanium browline glasses (left-center) projecting a
   * converging golden waveguide beam forward onto a floating 4-level 3D
   * underground parking structure (B1–B4) with illuminated parking bay beacon
   * and animated walking route leading straight into the East/West Elevator.
   * ========================================================================== */
  function glasses() {
    yaw = -0.32; pitch = 0.27; center = 1.06; width = 6.3; floorY = -0.06;
    const active = value >= 0;

    // Infer garage level (0..3) and elevator side (east=+1, west=-1) cleanly from readout label
    const txt = String(label || "");
    const flMatch = txt.match(/[A-C]([1-4])/i);
    const activeFloor = flMatch ? Math.min(3, Math.max(0, Number(flMatch[1]) - 1)) : (value === 0 ? 0 : value === 2 ? 2 : 1);
    const eastSide = /B1|B2|A1|18|04/i.test(txt) ? 1 : (/B3|B4|C3|26/i.test(txt) ? -1 : 1);
    metaState = {activeFloor, eastSide};

    // Place sleek titanium glasses elegantly on left-center, angled cleanly toward right hologram
    const gYaw = 0.34, cg = cos(gYaw), sg = sin(gYaw);
    const gx0 = -1.44, gy0 = 1.24, gz0 = 0.42, gs = 0.76;
    const G = ([x, y, z]) => [
      gx0 + (x * cg + z * sg) * gs,
      gy0 + y * gs,
      gz0 + (-x * sg + z * cg) * gs,
    ];
    const Gnorm = ([nx, ny, nz]) => norm3(nx * cg + nz * sg, ny, -nx * sg + nz * cg);

    const round = n => n * (1.42 - 0.42 * n * n);

    // 1. Sculpted Slim Titanium Panto Frames (true 3D tubular cross-section with surface normals!)
    for (const s of [-1, 1]) {
      const lensCenter = a => {
        const u = round(cos(a)), v = round(sin(a));
        // Contemporary architectural panto shape (gracefully rounded bottom, crisp subtly winged brow)
        const browLift = v > 0 ? 0.05 * u * s : 0;
        const x = s * (0.76 + (0.64 + 0.04 * v) * u);
        const y = 0.46 * v + browLift - 0.03 * u * u;
        const z = 0.88 - 0.14 * (x * x) * 0.22; // sleek anatomical base wrap curve
        return [x, y, z];
      };
      // Delicate slim tubular titanium rim (r = 0.034 — refined Leica/Gentle Monster silhouette!)
      surface((u, v) => {
        const a = u * tau, b = v * tau;
        const c = lensCenter(a);
        const c2 = lensCenter(a + 0.02);
        const tx = c2[0] - c[0], ty = c2[1] - c[1];
        const l = hypot(tx, ty) || 1;
        const ox = -ty / l, oy = tx / l;
        const r = 0.036;
        return G([c[0] + ox * r * cos(b), c[1] + oy * r * cos(b), c[2] + r * sin(b)]);
      }, 140, 12, 1.14, false, false);

      // Subtle optical glass sheen inside lens (right waveguide lens catches warm champagne tint!)
      surface((u, v) => {
        const a = u * tau, rad = Math.sqrt(v) * 0.92;
        const c = lensCenter(a);
        const cx = s * 0.76, cy = 0.0, cz = 0.86;
        return G([cx + (c[0] - cx) * rad, cy + (c[1] - cy) * rad, cz + (c[2] - cz) * rad]);
      }, 54, 14, s === 1 && active ? 0.42 : 0.18, s === 1 && active, false);

      // Sleek tapered titanium temples with delicate acoustic pod & ergonomic ear bend
      const templePath = t => {
        const x = s * (1.42 + 0.04 * sin(t * PI) - 0.14 * t * t);
        const y = 0.16 - 0.03 * t - 0.42 * (t ** 5);
        const z = 0.78 - 2.35 * t;
        return [x, y, z];
      };
      surface((u, v) => {
        const c = templePath(u);
        const ang = v * tau;
        const ry = 0.056 * (1 - 0.48 * u) + 0.025 * Math.exp(-((u - 0.16) ** 2) / 0.014); // micro acoustic pod
        const rx = 0.022 * (1 - 0.28 * u);
        return G([c[0] + rx * cos(ang), c[1] + ry * sin(ang), c[2]]);
      }, 90, 12, 0.98, false, s < 0);

      // Precision titanium endpiece hinge pin
      tube(G([s * 1.32, 0.16, 0.78]), G([s * 1.44, 0.16, 0.78]), 0.032, 0.030, 10, 10, 1.15, s === 1 && active);
    }

    // Sculpted arched titanium bridge & delicate nose pads
    surface((u, v) => {
      const t = u * 2 - 1, ang = v * tau;
      const bx = 0.18 * t;
      const by = 0.13 + 0.075 * cos(t * PI * 0.5);
      const bz = 0.89 + 0.02 * cos(t * PI * 0.5);
      return G([bx, by + 0.022 * cos(ang), bz + 0.022 * sin(ang)]);
    }, 36, 10, 1.15, false, false);

    // Sleek minimal micro-LED waveguide projector jewel tucked at right outer temple hinge (role = 3)
    const emitterPt = G([1.36, 0.16, 0.80]);
    sphere(emitterPt, 0.036, 0.036, 0.036, 8, 12, 1.35, active);
    circle(emitterPt, 0.058, 1.15, active, true, 3);
    const lensOrigin = G([0.82, 0.02, 0.90]);

    // 2. FLOATING 3D VOLUMETRIC HOLOGRAPHIC UNDERGROUND GARAGE (Right-Center Focal World!)
    const hx = 1.38, hz = 0.34;
    const fw = 2.02, fd = 1.54;
    const floorYs = [1.58, 1.22, 0.86, 0.50]; // B1 (top) -> B4 (bottom)
    const bayX = hx + (eastSide > 0 ? -0.34 : 0.34);
    const bayZ = hz + 0.28;
    const actY = floorYs[activeFloor];
    const elevX = hx + eastSide * (fw * 0.44);
    const elevZ = hz - fd * 0.30;

    // 4 Converging optical projection rays from right AR lens to the floating 3D hologram!
    const corners = [
      [hx - fw * 0.5, floorYs[0], hz - fd * 0.5],
      [hx + fw * 0.5, floorYs[0], hz + fd * 0.5],
      [hx - fw * 0.5, floorYs[3], hz + fd * 0.5],
      [hx + fw * 0.5, floorYs[3], hz - fd * 0.5],
    ];
    for (let c = 0; c < corners.length; c++) {
      const dst = corners[c];
      line(lensOrigin, dst, active ? 0.46 : 0.16, active);
      stream(u => [
        lensOrigin[0] + (dst[0] - lensOrigin[0]) * u,
        lensOrigin[1] + (dst[1] - lensOrigin[1]) * u,
        lensOrigin[2] + (dst[2] - lensOrigin[2]) * u,
      ], 62, active ? 1.48 : 0.34, active, 0.36 + c * 0.03);
    }
    if (active) {
      // Focal waveguide beam directly linking AR lens to the illuminated parked bay beacon
      stream(u => [
        lensOrigin[0] + (bayX - lensOrigin[0]) * u,
        lensOrigin[1] + (actY + 0.12 - lensOrigin[1]) * u,
        lensOrigin[2] + (bayZ - lensOrigin[2]) * u,
      ], 54, 1.58, true, 0.48);
    }

    // Stacked architectural underground levels (B1..B4)
    for (let fl = 0; fl < 4; fl++) {
      const y = floorYs[fl];
      const isHit = active && fl === activeFloor;
      const p0 = [hx - fw / 2, y, hz - fd / 2];
      const p1 = [hx + fw / 2, y, hz - fd / 2];
      const p2 = [hx + fw / 2, y, hz + fd / 2];
      const p3 = [hx - fw / 2, y, hz + fd / 2];
      path([p0, p1, p2, p3, p0], isHit ? 1.45 : 0.42, isHit);

      // Subtle architectural floor grid & parking stall partitions
      const rows = isHit ? 16 : 7, cols = isHit ? 22 : 9;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          dot([hx + ((i + 0.5) / cols - 0.5) * fw, y, hz + ((j + 0.5) / rows - 0.5) * fd], isHit ? 0.38 : 0.14, isHit, [0, 1, 0], 0);
        }
      }
      if (isHit) {
        // Crisp parking bay stall dividers along front & rear rows
        for (let s = -2; s <= 2; s++) {
          const sx = hx + s * 0.36;
          line([sx, y + 0.01, hz + fd * 0.12], [sx, y + 0.01, hz + fd * 0.48], 0.92, true);
          line([sx, y + 0.01, hz - fd * 0.48], [sx, y + 0.01, hz - fd * 0.16], 0.55, true);
        }
      }
    }

    // Vertical structural corner columns linking B1..B4 softly
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      line([hx + sx * fw * 0.5, floorYs[3], hz + sz * fd * 0.5], [hx + sx * fw * 0.5, floorYs[0], hz + sz * fd * 0.5], 0.34, false);
    }

    // Illuminated Elevator Core Shaft rising cleanly through all 4 floors on East/West side!
    const ew = 0.24, ed = 0.24;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      line([elevX + sx * ew * 0.5, floorYs[3] - 0.04, elevZ + sz * ed * 0.5],
        [elevX + sx * ew * 0.5, floorYs[0] + 0.08, elevZ + sz * ed * 0.5], active ? 1.05 : 0.35, active);
    }
    if (active) {
      // Glowing elevator beacon rising along shaft
      stream(u => [elevX, floorYs[3] + u * (floorYs[0] - floorYs[3] + 0.08), elevZ], 34, 1.35, true, 0.38);
      circle([elevX, actY + 0.02, elevZ], 0.18, 1.35, true, false, 3);

      // Highlighted Parking Bay + Sculpted Mini Holographic Car Silhouette inside recalled bay!
      const bw = 0.34, bd = 0.52;
      path([
        [bayX - bw / 2, actY + 0.02, bayZ - bd / 2],
        [bayX + bw / 2, actY + 0.02, bayZ - bd / 2],
        [bayX + bw / 2, actY + 0.02, bayZ + bd / 2],
        [bayX - bw / 2, actY + 0.02, bayZ + bd / 2],
        [bayX - bw / 2, actY + 0.02, bayZ - bd / 2],
      ], 1.75, true);
      // Sleek sculpted mini holographic car silhouette (normal-lit aerodynamic dome!)
      surface((u, v) => {
        const px = (u - 0.5) * 0.22;
        const pz = (v - 0.5) * 0.42;
        const profile = Math.max(0, sin(v * PI)) * (0.075 + 0.055 * Math.exp(-((v - 0.48) ** 2) / 0.055));
        const crown = profile * Math.sqrt(Math.max(0.05, 1 - (px / 0.12) ** 2));
        return [bayX + px, actY + 0.03 + crown, bayZ + pz];
      }, 24, 32, 1.35, true, true);
      // Vertical holographic bay beacon pulse
      line([bayX, actY + 0.14, bayZ], [bayX, actY + 0.58, bayZ], 1.15, true, 3);
      circle([bayX, actY + 0.025, bayZ], 0.24, 1.05, true, false, 3);

      // Animated Golden Guidance Route: Parked Bay -> Garage Aisle -> Illuminated Elevator Core!
      const aisleZ = hz - 0.04;
      stream(u => {
        if (u < 0.28) {
          const k = u / 0.28;
          return [bayX, actY + 0.04, bayZ - k * (bayZ - aisleZ)];
        }
        if (u < 0.78) {
          const k = (u - 0.28) / 0.50;
          return [bayX + k * (elevX - bayX), actY + 0.04, aisleZ];
        }
        const k = (u - 0.78) / 0.22;
        return [elevX, actY + 0.04, aisleZ + k * (elevZ - aisleZ)];
      }, 72, 1.55, true, 0.48);
    }

    target = [bayX, actY + 0.22, bayZ];
    metaState.beaconTop = [bayX, actY + 0.62, bayZ];
    metaState.elevTop = [elevX, floorYs[0] + 0.14, elevZ];
    metaState.floorAnchors = floorYs.map(y => [hx - fw * 0.54, y, hz + fd * 0.48]);
  }

  /* ============================================================================
   * 04 · GAMING PC — Flagship CNC Gaming Rig + 3D Holographic Boss Arena & HUD
   * Intricate multi-tier gaming laptop chassis (stepped chamfered deck, rear
   * thermal overhang with 20 CNC heatsink fins, dual visible turbo cooling fans,
   * side cooling louvers, dual torque-hinge barrels, backlit mechanical keycap
   * matrix with glowing champagne-gold WASD cluster, glass trackpad, ergonomic
   * wireless gaming mouse, and EverOS desktop telemetry puck) projecting a live
   * 3D holographic Boss Battle Arena, curved Loadout & Radar HUD wings, Boss HP
   * bar, and [Q][E][R][SHIFT] ability hotbar directly out of the screen.
   * ========================================================================== */
  function pc() {
    yaw = -0.28; pitch = 0.34; center = 1.14; width = 6.9; floorY = -0.02;
    const active = value >= 0;
    const activeIdx = active ? Math.min(2, Math.max(0, value)) : 0;
    const isWrite = sceneMode === "write";

    const panel = (x, y, lift = 0) => [x, 0.26 + y, -1.08 - 0.22 * y + lift];
    const rect = (p, x, y, w, h, light, warm = false) =>
      path([p(x, y), p(x + w, y), p(x + w, y + h), p(x, y + h), p(x, y)], light, warm);

    // ------------------------------------------------------------------------
    // 1. MULTI-TIER SCULPTED FLAGSHIP CNC GAMING CHASSIS (Intricate Hardware)
    // ------------------------------------------------------------------------
    const bw = 4.02, bd = 2.56;
    const zBack = -1.12, zFront = zBack + bd; // -1.12 .. +1.44
    // Lower tapered CNC belly + brushed upper palmrest deck
    surface((u, v) => [(u - 0.5) * (bw - 0.18), 0.085, zBack + 0.06 + v * (bd - 0.10)], 68, 42, 0.34, false, false);
    surface((u, v) => [(u - 0.5) * bw, 0.225, zBack + v * bd], 132, 82, 0.68, false, true);

    // Double-tier chamfered perimeter rim tubes + front corner architectural bevels
    const upperRim = [
      [-bw / 2, 0.225, zBack], [bw / 2, 0.225, zBack],
      [bw / 2, 0.225, zFront - 0.08], [bw / 2 - 0.08, 0.225, zFront],
      [-bw / 2 + 0.08, 0.225, zFront], [-bw / 2, 0.225, zFront - 0.08],
    ];
    const lowerRim = [
      [-bw / 2 + 0.09, 0.092, zBack + 0.06], [bw / 2 - 0.09, 0.092, zBack + 0.06],
      [bw / 2 - 0.09, 0.092, zFront - 0.06], [-bw / 2 + 0.09, 0.092, zFront - 0.06],
    ];
    for (let i = 0; i < upperRim.length; i++) {
      tube(upperRim[i], upperRim[(i + 1) % upperRim.length], 0.044, 0.044, 34, 10, 1.24);
    }
    for (let i = 0; i < 4; i++) {
      tube(lowerRim[i], lowerRim[(i + 1) % 4], 0.028, 0.028, 34, 8, 0.68);
    }
    // Corner vertical CNC chamfer struts linking upper & lower rails
    for (const [cx, cz] of [[-bw / 2, zBack], [bw / 2, zBack], [bw / 2, zFront - 0.08], [-bw / 2, zFront - 0.08]]) {
      line([cx, 0.225, cz], [cx * 0.96, 0.092, cz + (cz > 0 ? -0.02 : 0.05)], 1.05);
    }
    // Signature champagne-gold front chassis underglow blade + center thumb-lift notch
    stream(u => [-1.52 + u * 3.04, 0.112, zFront + 0.01], 68, 1.48, true, 0.28);
    path([[-0.30, 0.228, zFront], [-0.22, 0.195, zFront + 0.02], [0.22, 0.195, zFront + 0.02], [0.30, 0.228, zFront]], 1.25, true);

    // Protruding Wide Rear Thermal Exhaust Wing + Twin Flared Corner Exhaust Pods
    const rw = 4.30, rz0 = zBack, rz1 = -1.62;
    surface((u, v) => [(u - 0.5) * (rw - 0.22), 0.238, rz0 + v * (rz1 - rz0)], 96, 24, 0.62, false, true);
    const rearWing = [
      [-bw / 2, 0.23, rz0], [-rw / 2, 0.23, rz0 - 0.14], [-rw / 2 + 0.18, 0.23, rz1],
      [rw / 2 - 0.18, 0.23, rz1], [rw / 2, 0.23, rz0 - 0.14], [bw / 2, 0.23, rz0],
    ];
    path(rearWing, 1.24);
    for (let i = 0; i < rearWing.length - 1; i++) {
      tube(rearWing[i], rearWing[i + 1], 0.036, 0.036, 26, 9, 1.12);
    }
    // 24 Rear Heatsink Fins + Flared Corner Golden Exhaust Louvers (visibly sticking out past lid!)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 12; k++) {
        const fx = side * (0.34 + k * 0.145);
        const warmFin = k % 3 === 0 || k >= 9;
        line([fx, 0.11, rz1 + 0.02], [fx, 0.235, rz1 + 0.02], warmFin ? 1.18 : 0.82, warmFin);
        line([fx, 0.242, rz0 - 0.04], [fx, 0.242, rz1 + 0.03], warmFin ? 0.88 : 0.56, warmFin);
      }
      // Sculpted stepped side chassis intake vents + illuminated Thunderbolt / USB-C / HDMI ports
      for (let k = 0; k < 6; k++) {
        const lz = -0.96 + k * 0.18;
        line([side * (bw / 2 + 0.015), 0.115, lz], [side * (bw / 2 + 0.015), 0.205, lz + 0.10], 1.12, k < 2);
      }
      // Side precision I/O port slots with champagne-gold micro-bevels
      for (let p = 0; p < 3; p++) {
        const pz = 0.22 + p * 0.22;
        path([
          [side * (bw / 2 + 0.012), 0.14, pz], [side * (bw / 2 + 0.012), 0.18, pz],
          [side * (bw / 2 + 0.012), 0.18, pz + 0.12], [side * (bw / 2 + 0.012), 0.14, pz + 0.12],
          [side * (bw / 2 + 0.012), 0.14, pz],
        ], 1.15, p === 0);
      }
    }

    // VISIBLE FRONT-DECK DUAL TURBO COOLING FANS (mounted inside perforated CNC bridge right ahead of hinge!)
    rect((x, z) => [x, 0.236, z], -1.86, -1.07, 3.72, 0.34, 0.92);
    for (const sx of [-1.18, 1.18]) {
      const fz = -0.90;
      curve(t => [sx + 0.24 * cos(t * tau), 0.244, fz + 0.145 * sin(t * tau)], 48, 1.38, true);
      curve(t => [sx + 0.15 * cos(t * tau), 0.245, fz + 0.09 * sin(t * tau)], 32, 0.78);
      curve(t => [sx + 0.055 * cos(t * tau), 0.248, fz + 0.036 * sin(t * tau)], 20, 1.55, true);
      for (let b = 0; b < 9; b++) {
        const a = (b / 9) * tau;
        line(
          [sx + 0.055 * cos(a), 0.246, fz + 0.036 * sin(a)],
          [sx + 0.23 * cos(a + 0.42), 0.246, fz + 0.14 * sin(a + 0.42)],
          0.95, b % 3 === 0
        );
      }
    }
    // Dual copper/gold heatpipe rails & center status LED telemetry bar linking both fans
    stream(u => [-0.88 + u * 1.76, 0.246, -0.94], 36, 1.28, true, 0.40);
    stream(u => [-0.88 + u * 1.76, 0.246, -0.86], 36, 0.96, true, -0.32);
    // Machined knurled macro/volume roller wheel on top-right thermal bridge + power halo
    tube([1.56, 0.252, -0.90], [1.80, 0.252, -0.90], 0.042, 0.042, 16, 14, 1.48, true);
    curve(t => [-1.68 + 0.062 * cos(t * tau), 0.246, -0.90 + 0.062 * sin(t * tau)], 28, 1.58, true);

    // Dual Heavy CNC Torque-Hinge Barrels bridging thermal shelf & lid
    for (const hx of [-1.24, 1.24]) {
      tube([hx - 0.30, 0.268, zBack + 0.02], [hx + 0.30, 0.268, zBack + 0.02], 0.052, 0.052, 24, 14, 1.38);
    }

    // Recessed Precision Mechanical Keyboard Deck + Glowing WASD, ESC & Arrow Clusters
    rect((x, z) => [x, 0.232, z], -1.68, -0.68, 3.36, 1.18, 0.94);
    for (let r = 0; r < 5; r++) {
      const cols = r === 4 ? 11 : 14;
      for (let c = 0; c < cols; c++) {
        const isSpace = r === 4 && c === 3;
        const kx = r === 4
          ? (-1.60 + (c <= 3 ? c * 0.228 : 0.684 + 0.96 + (c - 4) * 0.222))
          : (-1.60 + c * 0.232);
        const kw = isSpace ? 0.90 : 0.176;
        const kz = -0.62 + r * 0.212;
        const isWASD = (r === 1 && c === 2) || (r === 2 && (c === 1 || c === 2 || c === 3));
        const isEsc = r === 0 && c === 0;
        const isArrow = (r === 3 && c === 12) || (r === 4 && c >= 8);
        if (isWASD || isEsc) {
          surface((u, v) => [kx + u * kw, 0.244, kz + v * 0.152], 7, 6, 1.48, true, false);
          rect((x, z) => [x, 0.248, z], kx, kz, kw, 0.152, 1.92, true);
        } else if (isArrow || isSpace) {
          rect((x, z) => [x, 0.240, z], kx, kz, kw, 0.148, isSpace ? 1.12 : 1.05, isArrow);
        } else {
          rect((x, z) => [x, 0.236, z], kx, kz, kw, 0.145, 0.64);
        }
      }
    }
    // Left & Right CNC Acoustic Speaker Micro-Grilles
    for (const sx of [-1.84, 1.84]) {
      for (let k = 0; k < 12; k++) {
        line([sx - 0.075, 0.234, -0.60 + k * 0.095], [sx + 0.075, 0.234, -0.60 + k * 0.095], 0.64);
      }
    }
    // Sculpted Chamfered Glass Haptic Trackpad + Subtle Center Palm Rest Seam
    rect((x, z) => [x, 0.238, z], -0.68, 0.60, 1.36, 0.72, 1.18);
    rect((x, z) => [x, 0.240, z], -0.64, 0.64, 1.28, 0.64, 0.56, true);
    line([-0.26, 0.242, 1.29], [0.26, 0.242, 1.29], 1.15, true);

    // ------------------------------------------------------------------------
    // 2. DESK PERIPHERALS: Sculpted Wireless Gaming Mouse + EverOS DAC Puck
    // ------------------------------------------------------------------------
    // Right: Sculpted Ergonomic Wireless Gaming Mouse (arched shell + thumb buttons + gold wheel)
    const mx = 2.66, mz = 0.26;
    surface((u, v) => {
      const lx = (u - 0.5) * 0.60;
      const lz = (v - 0.5) * 0.98;
      const dome = Math.max(0, 1 - (lx / 0.32) ** 2 - (lz / 0.52) ** 2);
      const arch = 0.075 + 0.26 * Math.sqrt(dome) * (0.86 + 0.24 * (1 - v));
      return [mx + lx, arch, mz + lz];
    }, 38, 52, 0.92, false, true);
    curve(t => [mx + 0.30 * cos(t * tau), 0.085, mz + 0.49 * sin(t * tau)], 52, 1.12);
    // Split trigger seams + glowing notched scroll wheel + twin left-flank thumb macro buttons
    line([mx, 0.26, mz - 0.44], [mx, 0.31, mz - 0.04], 1.05);
    line([mx - 0.26, 0.24, mz - 0.04], [mx + 0.26, 0.24, mz - 0.04], 0.76);
    curve(t => [mx, 0.275 + 0.06 * sin(t * tau), mz - 0.22 + 0.095 * cos(t * tau)], 32, 1.85, true);
    line([mx - 0.28, 0.16, mz - 0.16], [mx - 0.29, 0.16, mz + 0.02], 1.45, true);
    line([mx - 0.28, 0.16, mz + 0.06], [mx - 0.29, 0.16, mz + 0.22], 1.45, true);
    // Precision mousemat calibration corner brackets
    path([[2.16, 0.02, -0.56], [3.14, 0.02, -0.56], [3.14, 0.02, 1.12], [2.16, 0.02, 1.12]], 0.44);

    // Left: Machined EverOS Desktop Acoustic/Telemetry Puck (tiered knurled cylinder + optical tether)
    const px = -2.58, pz = -0.10;
    surface((u, v) => {
      const a = u * tau, r = 0.29 - v * 0.02;
      return [px + r * cos(a), 0.06 + v * 0.18, pz + r * sin(a)];
    }, 44, 14, 0.88, false, true);
    curve(t => [px + 0.27 * cos(t * tau), 0.24, pz + 0.27 * sin(t * tau)], 48, 1.65, true);
    curve(t => [px + 0.15 * cos(t * tau), 0.252, pz + 0.15 * sin(t * tau)], 32, 1.28, true);
    curve(t => [px + 0.29 * cos(t * tau), 0.075, pz + 0.29 * sin(t * tau)], 44, 0.85);
    // Animated optical telemetry beam linking EverOS puck directly into laptop left I/O port
    stream(u => [px + 0.27 + u * 0.30, 0.17 + 0.05 * sin(u * PI), pz + u * (0.22 - pz)], 28, 1.55, true, 0.48);

    // ------------------------------------------------------------------------
    // 3. SCULPTED FLAGSHIP GAMING DISPLAY LID (Chamfered Top Corners + Spine)
    // ------------------------------------------------------------------------
    const lidH = 2.38;
    const lidW = bw;
    surface((u, v) => panel((u - 0.5) * lidW, v * lidH, 0), 120, 74, 0.38, false, false);
    const ch = 0.18; // Top-corner CNC chamfer cuts
    const lidPoly = [
      panel(-lidW / 2, 0), panel(lidW / 2, 0),
      panel(lidW / 2, lidH - ch), panel(lidW / 2 - ch, lidH),
      panel(-lidW / 2 + ch, lidH), panel(-lidW / 2, lidH - ch),
    ];
    for (let i = 0; i < lidPoly.length; i++) {
      tube(lidPoly[i], lidPoly[(i + 1) % lidPoly.length], 0.038, 0.038, 36, 10, 1.28);
    }
    // Ultra-slim active screen viewport frame + top sensor bar + subtle diagonal corner reticles
    rect(panel, -1.84, 0.12, 3.68, 2.14, 0.96);
    line(panel(-0.28, 2.26, 0.01), panel(0.28, 2.26, 0.01), 1.35, true);

    // Top-Screen Boss Health Gauge 3D anchor rail (crisp bar graphics also rendered in 2D overlay)
    const hpFill = activeIdx === 2 ? 0.62 : 0.38;
    rect(panel, -1.12, 2.02, 2.24, 0.085, 0.92);
    surface((u, v) => panel(-1.11 + u * (2.22 * hpFill), 2.026 + v * 0.072, 0.02), 38, 5, 1.72, true, false);
    line(panel(-1.11 + 2.22 * 0.40, 1.98, 0.03), panel(-1.11 + 2.22 * 0.40, 2.14, 0.03), 1.85, true);

    // Bottom-Screen 5-Slot Ability Hotbar lifted cleanly above hinge (y = 0.24 .. 0.46)
    const hotSlots = [-0.72, -0.36, 0.00, 0.36, 0.72];
    const litHot = activeIdx === 2 ? 2 : 1;
    hotSlots.forEach((hx, idx) => {
      const lit = idx === litHot;
      rect(panel, hx - 0.12, 0.25, 0.24, 0.21, lit ? 1.85 : 0.76, lit);
      if (lit) surface((u, v) => panel(hx - 0.10 + u * 0.20, 0.27 + v * 0.17, 0.02), 10, 8, 1.05, true, false);
    });

    // ------------------------------------------------------------------------
    // 4. FLOATING 3D AAA BOSS BATTLE ARENA (Armored Colossus + Molten Greatsword)
    // ------------------------------------------------------------------------
    const arenaLift = isWrite ? 0.54 : 0.88;
    const arenaC = panel(0, 1.04, arenaLift);
    const aR = isWrite ? 0.76 : 0.88;
    const arenaPt = (rx, ry, rz) => [arenaC[0] + rx, arenaC[1] + ry, arenaC[2] + rz];

    // Circular 3D Holographic Battle Arena Floor (concentric distance rings + compass ticks)
    curve(t => arenaPt(aR * cos(t * tau), -0.34, aR * 0.56 * sin(t * tau)), 92, 1.56, true);
    curve(t => arenaPt(aR * 0.66 * cos(t * tau), -0.34, aR * 0.66 * 0.56 * sin(t * tau)), 64, 0.92, true);
    curve(t => arenaPt(aR * 0.32 * cos(t * tau), -0.34, aR * 0.32 * 0.56 * sin(t * tau)), 40, 0.72);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * tau;
      line(arenaPt(0.16 * cos(a), -0.34, 0.16 * 0.56 * sin(a)), arenaPt(aR * cos(a), -0.34, aR * 0.56 * sin(a)), 0.44);
    }
    // Volumetric projection beams rising out of the gaming screen
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * tau + PI * 0.25;
      const dst = arenaPt(aR * cos(a), -0.34, aR * 0.56 * sin(a));
      const src = panel(0.82 * cos(a), 1.08 + 0.44 * sin(a), 0.02);
      stream(u => [src[0] + (dst[0] - src[0]) * u, src[1] + (dst[1] - src[1]) * u, src[2] + (dst[2] - src[2]) * u], 22, 0.80, true, 0.36);
    }

    // 3D Sculpted Towering Armored Boss Silhouette (Horned Crown + Armor Torso + Raised Greatsword!)
    const bossY = 0.16;
    // Lower armored greaves & stance base
    for (const sx of [-1, 1]) {
      tube(arenaPt(sx * 0.16, -0.34, 0.02), arenaPt(sx * 0.12, bossY - 0.18, 0), 0.068, 0.082, 16, 10, 1.12);
    }
    // Sculpted layered chestplate & angular armored torso
    tube(arenaPt(0, bossY - 0.20, 0), arenaPt(0, bossY + 0.36, 0), 0.15, 0.27, 26, 20, 1.16);
    for (let r = 0; r < 3; r++) {
      const ry = bossY - 0.06 + r * 0.15;
      const rr = 0.18 + r * 0.05;
      curve(t => arenaPt(rr * cos(t * tau), ry, rr * 0.68 * sin(t * tau)), 32, 1.24);
    }
    // Horned Crowned Boss Helm + Glowing Visor Slit
    sphere(arenaPt(0, bossY + 0.50, 0.02), 0.11, 0.13, 0.11, 16, 18, 1.38);
    line(arenaPt(-0.075, bossY + 0.50, 0.13), arenaPt(0.075, bossY + 0.50, 0.13), 1.95, true);
    for (const sx of [-1, 1]) {
      // Swept curved obsidian crown horns
      curve(t => arenaPt(sx * (0.08 + 0.22 * t), bossY + 0.56 + 0.24 * Math.pow(t, 1.3), -0.02 - 0.08 * t), 22, 1.62, true);
      // Massive angular floating shoulder pauldrons with tiered edge plates
      path([
        arenaPt(sx * 0.22, bossY + 0.32, 0.02),
        arenaPt(sx * 0.52, bossY + 0.44, -0.05),
        arenaPt(sx * 0.56, bossY + 0.16, 0.06),
        arenaPt(sx * 0.26, bossY + 0.10, 0.08),
        arenaPt(sx * 0.22, bossY + 0.32, 0.02),
      ], 1.42);
      path([
        arenaPt(sx * 0.32, bossY + 0.42, -0.02),
        arenaPt(sx * 0.58, bossY + 0.54, -0.08),
        arenaPt(sx * 0.52, bossY + 0.32, 0.02),
      ], 1.18, true);
    }
    // Left armored gauntlet guarding forward
    tube(arenaPt(-0.38, bossY + 0.18, 0.04), arenaPt(-0.46, bossY - 0.06, 0.22), 0.072, 0.058, 16, 10, 1.18);
    // Right armored arm RAISED HIGH wielding a huge luminous Molten Greatsword in mid-swing wind-up!
    const rHand = arenaPt(0.46, bossY + 0.48, 0.12);
    tube(arenaPt(0.36, bossY + 0.24, 0.02), rHand, 0.072, 0.058, 16, 10, 1.24);
    const bladeTip = arenaPt(0.76, bossY + 0.86, 0.28);
    const bladeGuardA = arenaPt(0.36, bossY + 0.56, 0.08);
    const bladeGuardB = arenaPt(0.56, bossY + 0.40, 0.16);
    line(bladeGuardA, bladeGuardB, 1.75, true);
    tube(rHand, bladeTip, 0.044, 0.012, 26, 8, 1.85, true);
    stream(u => [
      rHand[0] + (bladeTip[0] - rHand[0]) * u,
      rHand[1] + (bladeTip[1] - rHand[1]) * u,
      rHand[2] + (bladeTip[2] - rHand[2]) * u,
    ], 28, 1.95, true, 0.62);

    // Blazing Champagne-Gold Chest Weak-Point Core + Precision Rotating 3D Target Lock Reticle!
    const coreP = arenaPt(0, bossY + 0.18, 0.16);
    surface((u, v) => {
      const th = u * tau, ph = (v - 0.5) * PI;
      const r = 0.092;
      return [coreP[0] + r * cos(ph) * cos(th), coreP[1] + r * sin(ph), coreP[2] + r * cos(ph) * sin(th)];
    }, 24, 14, 2.0, true, false);
    curve(t => [coreP[0] + 0.22 * cos(t * tau), coreP[1] + 0.22 * sin(t * tau), coreP[2] + 0.05], 44, 1.95, true);
    curve(t => [coreP[0] + 0.30 * cos(t * tau), coreP[1] + 0.30 * sin(t * tau), coreP[2] + 0.05], 32, 0.96, true);
    line([coreP[0] - 0.37, coreP[1], coreP[2] + 0.05], [coreP[0] - 0.23, coreP[1], coreP[2] + 0.05], 1.85, true);
    line([coreP[0] + 0.23, coreP[1], coreP[2] + 0.05], [coreP[0] + 0.37, coreP[1], coreP[2] + 0.05], 1.85, true);
    line([coreP[0], coreP[1] - 0.37, coreP[2] + 0.05], [coreP[0], coreP[1] - 0.23, coreP[2] + 0.05], 1.85, true);
    line([coreP[0], coreP[1] + 0.23, coreP[2] + 0.05], [coreP[0], coreP[1] + 0.37, coreP[2] + 0.05], 1.85, true);

    // Tactic-Specific 3D Combat Geometry inside the Boss Arena!
    if (activeIdx === 2) {
      // Raid B (Frostwolf Sanctum): Twin stone cover pillars + hexagonal Ice Shield + soaring Ember Longbow arc!
      for (const [pxp, pzp] of [[-0.66, 0.24], [0.66, 0.20]]) {
        tube(arenaPt(pxp, -0.34, pzp), arenaPt(pxp, 0.36, pzp), 0.082, 0.068, 22, 12, 1.38);
      }
      curve(t => arenaPt(0.44 * cos(t * tau), bossY + 0.12 + 0.34 * sin(t * tau), 0.38), 6, 1.65, true);
      stream(u => arenaPt(-0.58 + u * 0.58, 0.10 + 0.48 * sin(u * PI) + u * 0.22, 0.24 - u * 0.16), 58, 2.0, true, 0.58);
    } else if (activeIdx === 1) {
      // Build 2 (Storm Greataxe): Twin poise-break shockwave rings + vertical stagger cleave arc
      curve(t => arenaPt(0.60 * cos(t * tau), -0.14, 0.34 * sin(t * tau)), 58, 1.75, true);
      stream(u => arenaPt(-0.50 * cos(u * PI), 0.56 * sin(u * PI) + 0.02, 0.28 * sin(u * PI)), 52, 1.92, true, 0.52);
    } else {
      // Raid A (Obsidian Colossus P2 — Default Hero!): Sweeping 0.8s golden flank-dodge & rear-strike trajectory!
      stream(u => {
        const ang = PI * 0.74 - u * PI * 0.96;
        const rad = aR * (0.88 - 0.18 * u);
        return arenaPt(rad * cos(ang), -0.26 + 0.18 * sin(u * PI), rad * 0.56 * sin(ang));
      }, 68, 2.0, true, 0.56);
      // Boss sweeping magma AoE hazard ring along arena perimeter
      stream(u => arenaPt(aR * 0.94 * cos(u * tau), -0.31, aR * 0.94 * 0.56 * sin(u * tau)), 68, 1.18, true, 0.24);
    }
    if (isWrite) {
      for (let k = -1; k <= 1; k++) {
        stream(u => arenaPt(k * 0.26, bossY + 0.54 + u * 0.48, -0.02), 24, 1.55, true, 0.60);
      }
    }

    // ------------------------------------------------------------------------
    // 5. FLOATING CURVED SIDE GAME HUD WINGS (Left: Loadout | Right: Tactical Radar)
    // ------------------------------------------------------------------------
    const wingSpecs = [
      {idx: 0, side: -1, cx: -1.48, cy: 1.24, yawOff: 0.26},
      {idx: 2, side:  1, cx:  1.48, cy: 1.24, yawOff: -0.26},
    ];
    anchors = [null, arenaC, null];
    metaState = {
      gameHud: {
        topCenter: panel(0, 2.18, 0.04),
        hpLeft: panel(-1.12, 2.06, 0.04),
        hpRight: panel(1.12, 2.06, 0.04),
        coreTop: arenaPt(0, bossY + 0.84, 0.06),
        hotbarSlots: hotSlots.map(hx => panel(hx, 0.355, 0.04)),
        activeIdx,
        litHot,
        hpFill,
        isWrite,
        wings: [],
      },
    };

    for (const wg of wingSpecs) {
      const w = 1.04, h = 0.92;
      const ca = cos(wg.yawOff), sa = sin(wg.yawOff);
      const wPt = (lx, ly) => {
        const base = panel(wg.cx, wg.cy, 0.60);
        return [base[0] + lx * ca, base[1] + ly, base[2] - lx * sa - 0.10 * ly];
      };
      const wCenter = wPt(0, 0);
      anchors[wg.idx] = wCenter;
      metaState.gameHud.wings.push({
        side: wg.side,
        topPt: wPt(0, h * 0.56),
        bottomPt: wPt(0, -h * 0.56),
      });

      // Angled holographic glass HUD frame + bright corner brackets
      const isLitWing = (wg.side === -1 && activeIdx !== 2) || (wg.side === 1 && activeIdx === 2);
      path([
        wPt(-w / 2, -h / 2), wPt(w / 2, -h / 2),
        wPt(w / 2, h / 2), wPt(-w / 2, h / 2), wPt(-w / 2, -h / 2),
      ], isLitWing ? 1.62 : 1.02, isLitWing);
      surface((u, v) => wPt((u - 0.5) * w, (v - 0.5) * h), 32, 24, isLitWing ? 0.24 : 0.15, isLitWing, false);

      if (wg.side === -1) {
        // LEFT WING: Mode-Specific Weapon Vector Silhouette + 3 Labeled Stat Telemetry Bars
        if (activeIdx === 2) {
          // Sculpted Recurve Ember Longbow + Drawn Arrow
          curve(t => wPt(-0.16 + 0.24 * sin(t * PI), -0.02 + 0.38 * t), 26, 1.75, true);
          line(wPt(-0.16, -0.02), wPt(-0.16, 0.36), 0.78);
          line(wPt(-0.24, 0.17), wPt(0.28, 0.17), 1.85, true);
        } else if (activeIdx === 1) {
          // Heavy Double-Headed Storm Greataxe
          line(wPt(-0.02, -0.02), wPt(-0.02, 0.38), 1.65, true);
          curve(t => wPt(-0.02 + 0.26 * sin(t * PI), 0.14 + 0.22 * t), 20, 1.75, true);
          curve(t => wPt(-0.02 - 0.26 * sin(t * PI), 0.14 + 0.22 * t), 20, 1.75, true);
        } else {
          // Crossed Curved Twin Frost Blades
          curve(t => wPt(-0.26 + t * 0.52, 0.02 + t * 0.34 + 0.06 * sin(t * PI)), 22, 1.78, true);
          curve(t => wPt(0.26 - t * 0.52, 0.02 + t * 0.34 + 0.06 * sin(t * PI)), 22, 1.78, true);
          curve(t => wPt(0.21 * cos(t * tau), 0.20 + 0.15 * sin(t * tau)), 32, 0.94, true);
        }
        const stats = activeIdx === 2 ? [0.94, 0.80, 0.86] : activeIdx === 1 ? [0.92, 0.88, 0.76] : [0.96, 0.84, 0.90];
        stats.forEach((sv, k) => {
          const sy = -0.09 - k * 0.125;
          line(wPt(-0.38, sy), wPt(0.38, sy), 0.48);
          line(wPt(-0.38, sy), wPt(-0.38 + sv * 0.76, sy), 1.78, true);
        });
      } else {
        // RIGHT WING: Circular Tactical Mini-Map Radar + Boss Threat Cone + Safe Flank Vector
        curve(t => wPt(0.31 * cos(t * tau), 0.06 + 0.29 * sin(t * tau)), 48, 1.48, true);
        curve(t => wPt(0.16 * cos(t * tau), 0.06 + 0.15 * sin(t * tau)), 30, 0.76);
        line(wPt(-0.34, 0.06), wPt(0.34, 0.06), 0.38);
        line(wPt(0, -0.25), wPt(0, 0.37), 0.38);
        // Boss frontal cleave threat cone wedge
        path([wPt(0, 0.06), wPt(-0.22, -0.17), wPt(0.22, -0.17), wPt(0, 0.06)], 1.45, true);
        // Animated golden flank-dodge vector arc
        stream(u => {
          const a = -0.35 + u * 2.05;
          return wPt(0.24 * cos(a), 0.06 + 0.22 * sin(a));
        }, 28, 1.88, true, 0.50);
        line(wPt(-0.36, -0.34), wPt(0.36, -0.34), 0.82, true);
      }
    }

    target = coreP;
  }

  /* ============================================================================
   * 05 · EMBODIED ROBOT ARM — Sculptural Biomorphic 6-DOF Cobot & Precision Bench
   * Organic tapered cylindrical links with true radial surface normals (inspired
   * by KUKA LBR iiwa / Franka), machined harmonic-drive joint rings with champagne
   * status halos, contextual optical lab instrument silhouette, circular magnetic
   * docking pads, and luminous 3D parabolic transfer trajectory ribbon.
   * Supports both static standalone mug mode (devices.html) and 60fps IK transfer
   * choreography (showcase.html).
   * ========================================================================== */
  function buildWorkcellBase(active, selectedIdx, mugMode) {
    const bw = 4.95, bd = 2.95;
    // Double-beveled floating optical lab workbench
    const deck = y => path([
      [-bw / 2, y, -bd / 2], [bw / 2, y, -bd / 2],
      [bw / 2, y, bd / 2], [-bw / 2, y, bd / 2], [-bw / 2, y, -bd / 2],
    ], y > 0.04 ? 0.92 : 0.48);
    deck(0.0);
    deck(0.075);
    surface((u, v) => [(u - 0.5) * bw, 0.075, (v - 0.5) * bd], 92, 54, 0.26, false, true);

    // Contextual Precision Lab Optical Analyzer / Test Fixture Silhouette at rear-right bench
    // Gives tangible spatial context for Maya ("给右边检测仪留出空间") & Jules ("方便装入测试夹具")
    const ix = 1.72, iz = -0.82;
    tube([ix, 0.08, iz], [ix, 0.54, iz], 0.36, 0.32, 20, 36, 0.84, false);
    tube([ix - 0.12, 0.54, iz], [ix - 0.12, 0.86, iz + 0.18], 0.15, 0.11, 16, 26, 0.90, false);
    circle([ix - 0.12, 0.86, iz + 0.18], 0.118, 1.24, false, true);
    circle([ix, 0.54, iz], 0.325, 0.92, active && selectedIdx === 2, false, 3);
    path([
      [ix - 0.46, 0.09, iz - 0.38], [ix + 0.46, 0.09, iz - 0.38],
      [ix + 0.46, 0.09, iz + 0.44], [ix - 0.46, 0.09, iz + 0.44], [ix - 0.46, 0.09, iz - 0.38],
    ], 0.78);
    metaState = {
      selectedIdx,
      analyzerTop: [ix - 0.12, 1.02, iz + 0.18],
      padLabels: [
        [-1.54, 0.16, 0.18],
        [0, 0.16, 0.18],
        [1.54, 0.16, 0.18],
      ],
    };

    // 3 Circular Precision Magnetic Docking Pads (LEFT, CENTER, RIGHT)
    anchors = [-1.54, 0, 1.54].map(x => [x, 0.085, 0.78]);
    anchors.forEach((pad, idx) => {
      const sel = active && selectedIdx === idx;
      circle(pad, 0.44, sel ? 1.55 : 0.58, sel, false, sel ? 3 : 1);
      circle(pad, 0.34, sel ? 1.10 : 0.34, sel);
      // Radial calibration micro-ticks around pad
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * tau;
        line(
          [pad[0] + 0.46 * cos(a), pad[1], pad[2] + 0.46 * sin(a)],
          [pad[0] + 0.53 * cos(a), pad[1], pad[2] + 0.53 * sin(a)],
          sel ? 1.15 : 0.35, sel
        );
      }
      if (sel) {
        surface((u, v) => {
          const r = Math.sqrt(v) * 0.32, a = u * tau;
          return [pad[0] + r * cos(a), pad[1] + 0.005, pad[2] + r * sin(a)];
        }, 28, 10, 0.44, true, true);
      }
    });

    // Subtle central feed pad indicator (in showcase workstation transfer mode)
    if (!mugMode) {
      circle([0, 0.082, 0.18], 0.25, 0.62, false);
    }
  }

  function buildBiomorphicArm(base, elbow3, wrist3, gripX, gripY, gripZ, gap, active) {
    // 1. Sculpted Tiered Turntable Pedestal + EverOS Core Champagne Collar Halo
    tube([base[0], 0.08, base[2]], [base[0], 0.30, base[2]], 0.52, 0.44, 18, 48, 0.88);
    tube([base[0], 0.30, base[2]], [base[0], 0.60, base[2]], 0.38, 0.32, 20, 44, 0.94);
    circle([base[0], 0.31, base[2]], 0.45, 1.45, active, false, 3);
    circle([base[0], 0.09, base[2]], 0.64, 0.72, active, false, 3);

    // 2. Sculptural Tapered Cylindrical Biomorphic Links (true radial normals + golden fiber seam!)
    tube(base, elbow3, 0.21, 0.165, 44, 24, 0.96);
    tube(elbow3, wrist3, 0.155, 0.115, 42, 22, 0.96);
    // Longitudinal champagne-gold fiber-optic telemetry seam along both arm links
    stream(u => [
      base[0] + (elbow3[0] - base[0]) * u,
      base[1] + (elbow3[1] - base[1]) * u + 0.18 * (1 - 0.2 * u),
      base[2] + (elbow3[2] - base[2]) * u,
    ], 34, active ? 1.25 : 0.35, active, 0.44);
    stream(u => [
      elbow3[0] + (wrist3[0] - elbow3[0]) * u,
      elbow3[1] + (wrist3[1] - elbow3[1]) * u + 0.14 * (1 - 0.2 * u),
      elbow3[2] + (wrist3[2] - elbow3[2]) * u,
    ], 32, active ? 1.25 : 0.35, active, 0.52);

    // 3. Machined Harmonic-Drive Joint Housings (normal-lit ellipsoids + glowing encoder rings)
    const joints = [[base, 0.27], [elbow3, 0.22], [wrist3, 0.165]];
    for (const [jp, jr] of joints) {
      sphere(jp, jr, jr, jr, 18, 28, 1.02);
      circle([jp[0], jp[1], jp[2] + jr * 0.72], jr * 0.76, 1.45, active, true, 3);
    }

    // 4. Articulated Wrist Actuator & Precision Curved Twin-Jaw Gripper
    tube(wrist3, [gripX, gripY, gripZ], 0.11, 0.095, 16, 22, 0.98);
    circle([gripX, gripY + 0.06, gripZ], 0.115, 1.35, active, false, 3);
    for (const s of [-1, 1]) {
      const shoulder = [gripX + s * 0.05, gripY, gripZ];
      const knuckle = [gripX + s * gap, gripY - 0.12, gripZ];
      const tip = [gripX + s * (gap * 0.88), gripY - 0.35, gripZ];
      tube(shoulder, knuckle, 0.028, 0.024, 12, 10, 1.15, active);
      tube(knuckle, tip, 0.024, 0.016, 14, 10, 1.28, active);
      // Glowing fingertip pressure sensor dot
      sphere(tip, 0.028, 0.028, 0.028, 6, 10, 1.65, active);
    }
  }

  function robot() {
    yaw = -0.32; pitch = 0.33; center = 1.18; width = 6.4; floorY = -0.02;
    const active = value >= 0;
    buildWorkcellBase(active, value, true);

    const destX = (active ? value - 1 : 0) * 1.54;
    const destZ = 0.78;
    const base = [-1.18, 0.60, -0.78];
    const run = hypot(destX - base[0], destZ - base[2]);
    const bearing = Math.atan2(destZ - base[2], destX - base[0]);
    const wristY = 1.48;
    const height = wristY - base[1];
    const reach = Math.min(3.38, hypot(run, height));
    const upper = 1.86, lower = 1.78;
    const ang = Math.atan2(height, run) + Math.acos(Math.max(-1, Math.min(1, (upper ** 2 + reach ** 2 - lower ** 2) / (2 * upper * reach))));
    const er = upper * cos(ang), ey = base[1] + upper * sin(ang);
    const elbow3 = [base[0] + er * cos(bearing), ey, base[2] + er * sin(bearing)];
    const wrist3 = [destX, wristY, destZ];

    buildBiomorphicArm(base, elbow3, wrist3, destX, wristY - 0.28, destZ, 0.24, active);

    // Sculpted ceramic mug with graceful curved handle resting on active pad (devices.html mode)
    const mx = destX, mz = destZ;
    tube([mx, 0.09, mz], [mx, 0.54, mz], 0.21, 0.22, 24, 40, 1.25, true);
    circle([mx, 0.54, mz], 0.22, 1.65, true);
    curve(t => [mx + 0.21 + 0.16 * sin(t * PI), 0.32 + 0.14 * cos(t * PI), mz], 48, 1.55, true);
    // Animated trajectory arc guiding mug spot
    if (active) {
      stream(u => [u * destX, 0.22 + 0.62 * sin(u * PI), 0.16 + 0.62 * u], 48, 1.25, true, 0.42);
    }
    target = [mx, 0.46, mz];
  }

  // Public 60fps IK workstation transfer choreography (showcase.html)
  function workstation(t = 1) {
    yaw = -0.30; pitch = 0.33; center = 1.18; width = 6.4; floorY = -0.02;
    const active = value >= 0;
    buildWorkcellBase(active, value, false);

    const ease = (a, b) => {
      const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return f * f * (3 - 2 * f);
    };
    const pick = ease(0.10, 0.20), drop = ease(0.78, 0.87);
    const lift = 0.84 * (ease(0.20, 0.37) - ease(0.62, 0.78));
    const travel = ease(0.34, 0.66);
    const dest = (active ? value - 1 : 0) * 1.54;
    const x = dest * travel, z = 0.18 + 0.60 * travel;
    const gap = 0.285 - 0.088 * (pick - drop);
    const wristY = 1.02 + lift + 0.40 * (1 - ease(0, 0.10) + ease(0.87, 1));
    const base = [-1.18, 0.60, -0.78];
    const run = hypot(x - base[0], z - base[2]);
    const bearing = Math.atan2(z - base[2], x - base[0]);
    const height = wristY - base[1];
    const reach = Math.min(3.45, hypot(run, height));
    const upper = 1.88, lower = 1.80;
    const ang = Math.atan2(height, run) + Math.acos(Math.max(-1, Math.min(1, (upper ** 2 + reach ** 2 - lower ** 2) / (2 * upper * reach))));
    const er = upper * cos(ang), ey = base[1] + upper * sin(ang);
    const elbow3 = [base[0] + er * cos(bearing), ey, base[2] + er * sin(bearing)];
    const wrist3 = [x, wristY, z];

    buildBiomorphicArm(base, elbow3, wrist3, x, wristY - 0.30, z, gap, active);

    if (active) {
      // Sculpted glowing cylindrical specimen vessel with chamfered top cap
      tube([x, 0.10 + lift, z], [x, 0.44 + lift, z], 0.20, 0.19, 22, 42, 1.32, true);
      circle([x, 0.44 + lift, z], 0.19, 1.75, true, false, 3);
      circle([x, 0.45 + lift, z], 0.11, 1.65, true);
      // Twin luminous parabolic 3D transfer trajectory ribbons curving from feeder to target tray!
      for (const zOff of [-0.035, 0.035]) {
        curve(u => [
          u * dest,
          0.16 + 0.72 * sin(u * PI),
          0.18 + 0.60 * u + zOff,
        ], 60, 0.48, true);
        stream(u => [
          u * dest,
          0.16 + 0.72 * sin(u * PI),
          0.18 + 0.60 * u + zOff,
        ], 68, 1.68, true, 0.46);
      }
    }
    target = [x, 0.48 + lift, z];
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

  // Draw razor-sharp 3D-projected architectural HUD readouts over the WebGL optical stage
  function drawWebGLOverlay(cam, scatter) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!cam) return;
    const proj = pt => OpticalStage.projectPoint(cam.vp, pt[0], pt[1], pt[2], w, h);
    const pTarget = proj(target);
    const forward = -cam.fwd[2];
    const screenVisible = name === "cockpit" && forward > 0.16;
    projected = (name === "cockpit" && !screenVisible) ? [] : anchors.map(p => {
      const q = proj(p);
      return q ? [q[0], q[1]] : [-9999, -9999];
    });

    function setPlaneTransform(origin, uPoint, downPoint) {
      const o = proj(origin), u = proj(uPoint), d = proj(downPoint);
      if (!o || !u || !d) return false;
      ctx.setTransform(u[0] - o[0], u[1] - o[1], d[0] - o[0], d[1] - o[1], o[0], o[1]);
      return true;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fade = Math.max(0, 1 - scatter * 1.05);

    if (name === "cockpit" && screenVisible) {
      ctx.save();
      if (setPlaneTransform(display(0, 0), display(1, 0), display(0, -1))) {
        ctx.globalAlpha = 0.88 * fade;
        ctx.fillStyle = "#090b10";
        ctx.beginPath();
        ctx.roundRect(-0.80, -0.49, 1.60, 0.98, 0.16);
        ctx.fill();
        ctx.strokeStyle = label ? "rgba(230,209,171,.54)" : "rgba(195,198,205,.24)";
        ctx.lineWidth = 0.015;
        ctx.stroke();

        // Precision radial climate arc dial framing the temperature readout with generous luxury margin
        const startA = PI * 0.78, endA = PI * 2.22;
        ctx.strokeStyle = "rgba(255,255,255,.12)";
        ctx.lineWidth = 0.016;
        ctx.beginPath();
        ctx.arc(0, 0.01, 0.425, startA, endA);
        ctx.stroke();
        if (label) {
          const frac = Math.max(0.06, Math.min(0.96, value / 2.0));
          ctx.strokeStyle = "rgba(230,209,171,.88)";
          ctx.lineWidth = 0.020;
          ctx.beginPath();
          ctx.arc(0, 0.01, 0.425, startA, startA + (endA - startA) * frac);
          ctx.stroke();
        }
        if (choose) {
          for (const x of [-0.62, 0.62]) {
            ctx.strokeStyle = "rgba(230,209,171,.82)";
            ctx.lineWidth = 0.016;
            ctx.beginPath();
            ctx.arc(x, 0, 0.105, 0, tau);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 0.052, 0);
            ctx.lineTo(x + 0.052, 0);
            if (x > 0) {
              ctx.moveTo(x, -0.052);
              ctx.lineTo(x, 0.052);
            }
            ctx.stroke();
          }
        }
        ctx.globalAlpha = fade;
        ctx.fillStyle = label ? "#faedd6" : "#c5c8cf";
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.font = "540 0.275px system-ui, -apple-system, sans-serif";
        ctx.fillText(label ? label.replace(" ", "") : "– –", 0, -0.005, 0.76);
        if (label) {
          ctx.fillStyle = "rgba(230,209,171,.82)";
          ctx.font = "500 0.066px ui-monospace, SFMono-Regular, system-ui, sans-serif";
          const sub = langEn
            ? (metaState.preferHighway ? "FAN 1 · EXPRESSWAY" : "VENTILATED · SCENIC")
            : (metaState.preferHighway ? "风量一档 · 高速优先" : "座椅通风 · 避开高速");
          ctx.fillText(sub, 0, 0.355, 1.36);
        }
      }
      ctx.restore();
      return;
    }

    if (value < 0 || name === "room") return;

    if (name === "glasses" && label) {
      // Crisp floating AR callout badge anchored by a vertical optical hairline above the glowing car bay
      const topPt = metaState.beaconTop && proj(metaState.beaconTop);
      const elevPt = metaState.elevTop && proj(metaState.elevTop);
      ctx.save();
      ctx.globalAlpha = fade;
      if (topPt) {
        const bw = 128 * dpr, bh = 38 * dpr;
        const bx = topPt[0] - bw / 2, by = topPt[1] - bh - 10 * dpr;
        ctx.strokeStyle = "rgba(230,209,171,.58)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(topPt[0], topPt[1]);
        ctx.lineTo(topPt[0], by + bh);
        ctx.stroke();

        ctx.fillStyle = "rgba(10,12,16,.84)";
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 8 * dpr);
        ctx.fill();
        ctx.strokeStyle = "rgba(230,209,171,.58)";
        ctx.lineWidth = 1 * dpr;
        ctx.stroke();

        ctx.fillStyle = "#faedd6";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `600 ${15.5 * dpr}px ui-monospace, SFMono-Regular, monospace`;
        ctx.fillText(label.replace(" · ", " · "), topPt[0], by + bh * 0.52);
      }
      if (elevPt) {
        ctx.fillStyle = "rgba(230,209,171,.88)";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.font = `500 ${10 * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        const elevLabel = langEn
          ? (metaState.eastSide > 0 ? "EAST ELEVATOR" : "WEST ELEVATOR")
          : (metaState.eastSide > 0 ? "东侧电梯" : "西侧电梯");
        ctx.fillText(elevLabel, elevPt[0], elevPt[1] - 4 * dpr);
      }
      // Subtle floor level tags B1..B4 on the left holographic edge
      if (metaState.floorAnchors) {
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = `500 ${10 * dpr}px ui-monospace, SFMono-Regular, monospace`;
        metaState.floorAnchors.forEach((pt, i) => {
          const q = proj(pt);
          if (!q) return;
          ctx.fillStyle = i === metaState.activeFloor ? "#faedd6" : "rgba(195,198,205,.38)";
          ctx.fillText("B" + (i + 1), q[0] - 6 * dpr, q[1]);
        });
      }
      ctx.restore();
      return;
    }

    if (name === "pc" && forward > 0.16 && metaState.gameHud) {
      const gh = metaState.gameHud;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";

      // Crisp diegetic Boss Health Gauge rendered cleanly along top of laptop display
      const pTop = proj(gh.topCenter);
      const pHpL = proj(gh.hpLeft);
      const pHpR = proj(gh.hpRight);
      if (pHpL && pHpR) {
        const barW = Math.max(80 * dpr, pHpR[0] - pHpL[0]);
        const barH = 7 * dpr;
        const bx = pHpL[0], by = (pHpL[1] + pHpR[1]) * 0.5 - barH * 0.5;
        ctx.fillStyle = "rgba(8,10,14,.78)";
        ctx.strokeStyle = "rgba(230,209,171,.42)";
        ctx.lineWidth = 1 * dpr;
        ctx.fillRect(bx, by, barW, barH);
        ctx.strokeRect(bx, by, barW, barH);
        const grad = ctx.createLinearGradient(bx, by, bx + barW * gh.hpFill, by);
        grad.addColorStop(0, "#d9a959");
        grad.addColorStop(1, "#faedd6");
        ctx.fillStyle = grad;
        ctx.fillRect(bx + 1 * dpr, by + 1 * dpr, (barW - 2 * dpr) * gh.hpFill, barH - 2 * dpr);
        // Phase 2 threshold tick at 40%
        const notchX = bx + barW * 0.40;
        ctx.strokeStyle = "#faedd6";
        ctx.beginPath();
        ctx.moveTo(notchX, by - 3 * dpr);
        ctx.lineTo(notchX, by + barH + 3 * dpr);
        ctx.stroke();
      }

      if (pTop) {
        ctx.font = `600 ${9.5 * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        ctx.fillStyle = "#faedd6";
        const bossTitle = gh.activeIdx === 2
          ? (langEn ? "BOSS · FROSTWOLF GUARDIAN   LV.82   [SHIELD 62%]" : "BOSS · 霜狼守卫   LV.82   [冰盾 62%]")
          : (langEn ? "BOSS · OBSIDIAN COLOSSUS   LV.78   [PHASE 2 · 38%]" : "BOSS · 熔岩巨像   LV.78   [二阶段 · 38%]");
        ctx.fillText(bossTitle, pTop[0], pTop[1] - 5 * dpr);
      }

      const pCore = proj(gh.coreTop);
      if (pCore) {
        ctx.font = `600 ${9.5 * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        ctx.fillStyle = "#ffc53d";
        const lockText = gh.isWrite
          ? (langEn ? "CAPTURE · PHASE 2 WEAKPOINT → EVEROS" : "捕获破绽 · 二阶段弱冰 → 写入 EVEROS")
          : gh.activeIdx === 2
            ? (langEn ? "SHIELD BREAK · PILLAR 02 ARC" : "破盾弹道 · 2 号石柱抛射")
            : gh.activeIdx === 1
              ? (langEn ? "STAGGER WINDOW · POISE BREAK" : "韧性压制 · 蓄力破甲窗口")
              : (langEn ? "WEAKPOINT LOCK · ICE ×2.4" : "弱点锁定 · 冰伤 ×2.4");
        ctx.fillText(lockText, pCore[0], pCore[1] - 4 * dpr);
      }

      for (const wg of gh.wings) {
        const pw = proj(wg.topPt);
        if (pw) {
          ctx.font = `500 ${9 * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
          ctx.fillStyle = "rgba(230,209,171,.92)";
          const label = wg.side === -1
            ? (gh.activeIdx === 2
                ? (langEn ? "LOADOUT · EMBER BOW" : "配装 · 烈焰长弓")
                : gh.activeIdx === 1
                  ? (langEn ? "LOADOUT · STORM AXE" : "配装 · 雷霆战斧")
                  : (langEn ? "LOADOUT · FROST BLADES" : "配装 · 冰霜双刃"))
            : (gh.activeIdx === 2
                ? (langEn ? "RADAR · PILLAR 02 COVER" : "雷达 · 2 号石柱卡位")
                : (langEn ? "RADAR · 0.8s FLANK DODGE" : "雷达 · 0.8s 侧闪破防"));
          ctx.fillText(label, pw[0], pw[1] - 5 * dpr);
        }
        const pb = proj(wg.bottomPt);
        if (pb) {
          ctx.textBaseline = "top";
          ctx.font = `500 ${8 * dpr}px ui-monospace, SFMono-Regular, monospace`;
          ctx.fillStyle = "rgba(195,198,205,.62)";
          const foot = wg.side === -1
            ? (gh.activeIdx === 2 ? "FIRE ×2.6 · COVER +90%" : "ICE ×2.4 · WARD +85%")
            : (gh.activeIdx === 2 ? "ARC 42° · SAFE ZONE" : "WINDOW 0.8s · REAR ×2");
          ctx.fillText(foot, pb[0], pb[1] + 5 * dpr);
          ctx.textBaseline = "bottom";
        }
      }

      // Crisp 5-slot Action Skill Bar cleanly centered inside each 3D hotbar frame above the hinge
      const slotKeys = gh.activeIdx === 2
        ? (langEn ? ["Q", "E", "R·BOW", "F", "SHIFT"] : ["Q·闪避", "E·装填", "R·烈焰矢", "F·药剂", "SHIFT"])
        : (langEn ? ["Q·ICE", "E·FLANK", "R·BURST", "F·WARD", "SHIFT"] : ["Q·冰刃", "E·侧闪", "R·霜爆", "F·抗火", "SHIFT"]);
      ctx.textBaseline = "middle";
      gh.hotbarSlots?.forEach((pt, idx) => {
        const sp = proj(pt);
        if (!sp) return;
        const lit = idx === gh.litHot;
        ctx.font = `${lit ? 650 : 500} ${(lit ? 8.5 : 8) * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        ctx.fillStyle = lit ? "#faedd6" : "rgba(195,198,205,.72)";
        ctx.fillText(slotKeys[idx], sp[0], sp[1]);
      });
      ctx.restore();
    }

    // Refined architectural workbench markers for Embodied Robot Arm showcase
    if (name === "robot" && !choose && metaState.padLabels) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.font = `500 ${9.5 * dpr}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
      const padNames = langEn
        ? ["LEFT TRAY", "CENTER", "RIGHT FIXTURE"]
        : ["左侧交接区", "中区", "右侧夹具侧"];
      metaState.padLabels.forEach((pt, idx) => {
        if (idx === 1 && metaState.selectedIdx !== 1) return;
        const q = proj(pt);
        if (!q) return;
        const sel = metaState.selectedIdx === idx;
        ctx.fillStyle = sel ? "#faedd6" : "rgba(195,198,205,.48)";
        ctx.fillText(padNames[idx], q[0], q[1] - 6 * dpr);
      });
      const anPt = metaState.analyzerTop && proj(metaState.analyzerTop);
      if (anPt) {
        ctx.textBaseline = "bottom";
        ctx.fillStyle = "rgba(195,198,205,.56)";
        ctx.fillText(langEn ? "OPTICAL ANALYZER" : "右侧检测仪", anPt[0], anPt[1] - 4 * dpr);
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
      ctx.fillStyle = "#faedd6";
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
      const fullScreen = canvas.dataset.fullscreen === "1" && window.innerWidth > 860;
      const fov = (fullScreen ? 40 : 38) * (PI / 180);
      const baseDist = fullScreen
        ? (name === "glasses" ? 7.45 : name === "cockpit" ? 7.65 : name === "pc" ? 8.85 : 7.85)
        : (name === "glasses" ? 7.35 : name === "cockpit" ? 7.15 : name === "pc" ? 7.75 : 7.45);
      const dist = baseDist / Math.min(1.18, Math.max(fullScreen ? 0.62 : 0.56, aspect * (fullScreen ? 0.84 : 0.78)));
      const breathe = reduced.matches ? 0 : sin(now * 0.00045) * 0.025;
      const camYaw = -(yaw + turn + 0.11 * scatter) + ptrYaw + breathe;
      const camPitch = Math.max(0.14, Math.min(0.88, pitch + tilt + 0.04 * scatter + ptrPitch));
      const aim = [0, name === "pc" && fullScreen ? 1.12 : center, 0];
      // Lift sculpture cleanly above bottom floating Leica dock & give PC rig balanced rightward breathing room from top-left editorial copy
      const shiftY = fullScreen ? (name === "cockpit" ? -0.15 : name === "pc" ? -0.11 : name === "glasses" ? -0.04 : -0.16) : -0.02;
      const effectiveShiftX = shiftX + (name === "pc" && fullScreen ? -0.11 : 0);
      const cam = stage.render({
        aim,
        dist,
        yaw: camYaw,
        pitch: camPitch,
        fov,
        shiftX: effectiveShiftX,
        shiftY,
        lightTarget: target,
        time: now * 0.001,
        active: value >= 0,
        scatter,
        sweep,
        power,
        calm: reduced.matches ? 0 : 1,
        volScale: name === "glasses" ? 0.94 : 1.02,
      });
      drawWebGLOverlay(cam, scatter);
      return;
    }

    // Fallback 2D orthographic Canvas renderer (when WebGL is unavailable)
    const tall = name === "pc" || name === "robot";
    const scale = Math.min(w / width, h / (name === "robot" && !choose ? 3.87 : tall ? 4.35 : name === "glasses" ? 3.4 : 3.96));
    const a = yaw + turn + 0.11 * scatter, b = pitch + tilt + 0.04 * scatter;
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const mid = h * 0.46;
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
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const depth = p.z * ca - p.x * sa;
      const size = p.size * px * (p.warm && value >= 0 ? 1.12 : 1);
      ctx.globalAlpha = Math.min(1, p.light * (0.85 + 0.14 * depth)) * (1 - scatter * 0.78);
      ctx.fillStyle = value >= 0 && p.warm ? gold : silver;
      ctx.fillRect(w / 2 + (p.x * ca + p.z * sa) * scale, mid - ((p.y - center) * cb - depth * sb) * scale, size, size);
    }
    ctx.globalAlpha = 1;
    if (name === "cockpit" && screenVisible) {
      ctx.fillStyle = label ? gold : silver;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.font = "550 " + scale * 0.34 + "px system-ui, sans-serif";
      ctx.fillText(label.replace(" ", "") || "– –", tx, ty, scale * 0.9);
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
      shiftX += (targetShiftX - shiftX) * Math.min(1, dt * 5.2);
      draw(0, now);
    };
    activeLoop = requestAnimationFrame(tick);
  }

  function animate(now) {
    start ??= now;
    const t = reduced.matches ? 0 : Math.max(0, 1 - (now - start) / duration);
    shiftX += (targetShiftX - shiftX) * 0.2;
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
  function hitIndex(e) {
    if ((!choose && !onPick) || !projected.length) return -1;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return -1;
    const distances = projected.map(([x, y]) =>
      hypot((x * r.width) / canvas.width + r.x - e.clientX, (y * r.height) / canvas.height + r.y - e.clientY));
    const best = Math.min(...distances);
    const limit = name === "cockpit" ? Math.max(17, r.width * 0.055) : Math.max(24, r.width * 0.088);
    return best < limit ? distances.indexOf(best) : -1;
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x: e.clientX, y: e.clientY, turn, tilt, moved: false};
  };
  canvas.onpointermove = e => {
    if (drag && canvas.hasPointerCapture(e.pointerId)) {
      if (!drag.moved && hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) {
        drag.moved = true;
        document.body.classList.add("is-orbiting");
      }
      turn = drag.turn + (e.clientX - drag.x) * 0.009;
      tilt = clamp(drag.tilt + (e.clientY - drag.y) * 0.004, 0.29);
      refresh();
    } else if (onPick && (name === "pc" || name === "robot")) {
      canvas.style.cursor = hitIndex(e) >= 0 ? "pointer" : "";
    }
  };
  canvas.onpointerup = e => {
    const wasDrag = drag;
    drag = null;
    document.body.classList.remove("is-orbiting");
    if (!wasDrag || !e.isPrimary || hypot(e.clientX - wasDrag.x, e.clientY - wasDrag.y) > 5) return;
    const idx = hitIndex(e);
    if (idx < 0) return;
    if (choose) {
      if (name === "cockpit") choose(Math.min(2, Math.max(0, value + (idx ? 1 : -1))));
      else choose(idx);
    } else if (onPick && (name === "pc" || name === "robot")) {
      onPick(name, idx);
    }
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    document.body.classList.remove("is-orbiting");
  };
  canvas.onkeydown = e => {
    if (e.key === "ArrowLeft") turn -= 0.15;
    else if (e.key === "ArrowRight") turn += 0.15;
    else if (e.key === "Home") turn = tilt = 0;
    else return;
    e.preventDefault();
    refresh();
  };
  canvas.ondblclick = () => { turn = tilt = 0; refresh(); };

  function show(device, choice, readout, mode = "") {
    if (name === device && value === choice && label === readout && sceneMode === mode) return;
    const changed = name !== device;
    if (changed) turn = tilt = 0;
    show.stop();
    name = device;
    value = choice;
    label = readout;
    sceneMode = mode || "";
    canvas.style.cursor = "";
    anchors = [];
    metaState = {};
    screenStart = null;
    seed = 76;
    points = [];
    ({room: speakers, cockpit, glasses, pc, robot: choose ? robot : workstation})[name]();
    if (glCanvas) glCanvas.hidden = false;
    if (stage) stage.uploadCloud(points, floorY);
    if ((changed || !choose) && !reduced.matches) {
      duration = changed ? 780 : 420;
      scatterAmount = changed ? 0.88 : 0.28;
      start = last = null;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(animate);
    } else refresh();
  }
  show.setLang = isEn => {
    const next = Boolean(isEn);
    if (langEn === next) return;
    langEn = next;
    if (name && !frame) refresh();
  };
  show.setShift = x => {
    targetShiftX = x || 0;
    if (reduced.matches) shiftX = targetShiftX;
    if (name && !frame) {
      refresh();
      startIdleLoop();
    }
  };
  show.playback = (audio, wave) => {
    cancelAnimationFrame(pulseFrame);
    if (!audio || reduced.matches || !name) {
      if (playback && name && !frame) refresh();
      playback = null;
      return;
    }
    const peak = Math.max(...wave, 1);
    playback = {audio, wave: wave.map(x => Math.sqrt(x / peak))};
    const tick = now => {
      if (!playback || playback.audio.paused) return;
      if (!frame) draw(0, now);
      pulseFrame = requestAnimationFrame(tick);
    };
    pulseFrame = requestAnimationFrame(tick);
  };
  show.move = done => {
    show.stop();
    if (name !== "robot" || choose) return done();
    if (reduced.matches) {
      seed = 76; points = []; workstation(1);
      if (stage) stage.uploadCloud(points, floorY);
      draw(0);
      return done();
    }
    const begun = performance.now();
    const run = now => {
      const progress = Math.min(1, (now - begun) / 2600);
      seed = 76; points = []; workstation(progress);
      if (stage) stage.uploadCloud(points, floorY);
      draw(0, now);
      if (progress < 1) motion = requestAnimationFrame(run);
      else {
        motion = null;
        startIdleLoop();
        done();
      }
    };
    motion = requestAnimationFrame(run);
  };
  show.stop = () => {
    cancelAnimationFrame(motion);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(pulseFrame);
    stopIdleLoop();
    motion = frame = null;
    drag = null;
    document.body.classList.remove("is-orbiting");
    if (glCanvas) glCanvas.hidden = canvas.hidden;
  };
  return show;
}
