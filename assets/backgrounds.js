// Animated backgrounds. Each one has a name, a note for the menu, a draw(view) function, the moment to show
// when motion is off (still) and how visible it stays behind the lower sections (rest).
// view: { ctx, width, height, time, colours, status, ground, ink, light, pointer }
// draw() works from view.time alone, so any moment can be drawn on its own.

const backgrounds = (() => {
  const TAU = Math.PI * 2;

  // Repeatable random numbers, so a scene looks the same on every visit
  const seeded = (seed) => {
    let n = (seed * 7919 + 104729) % 2147483647;
    return () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

  // Soft round glow, drawn once per colour and reused
  const glows = {};
  const glow = (ctx, colour, x, y, radius, alpha) => {
    if (!glows[colour]) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fill.addColorStop(0, colour);
      fill.addColorStop(0.3, colour + "80");
      fill.addColorStop(1, colour + "00");
      g.fillStyle = fill;
      g.fillRect(0, 0, 64, 64);
      glows[colour] = c;
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(glows[colour], x - radius, y - radius, radius * 2, radius * 2);
  };
  const dot = (ctx, colour, x, y, radius, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  };

  /* ---------- Globe: devices around the world reporting to Bengaluru ---------- */

  // Land from Natural Earth (public domain). One row per 2.6 degrees of latitude from 56 S;
  // the numbers are where land starts and stops along the row.
  const LAND = [[],[25,26],[26,28],[27,30],[29,31,94,95],[31,33,92,93,99,100],[31,35,104,105],[33,38,98,100],[34,39,100,104,111,112],[36,42,65,68,97,100,103,109],[37,44,66,71,99,112],[38,45,67,73,101,114],[39,47,69,75,79,80,103,117],[40,50,70,77,80,82,105,118],[40,51,70,78,82,83,109,119],[40,52,71,81,83,85,111,117,118,120],[39,53,72,83,85,86,114,115,116,118,120,121],[39,54,74,84],[39,56,74,84,116,117,125,126],[39,56,74,84,110,111,123,126],[38,55,74,85,109,110,115,117,120,125],[38,52,73,86,108,110,112,114,115,116,120,121],[39,50,73,86,107,109,111,115,118,119],[40,50,73,88,106,107,108,109,113,115],[40,47,65,88,100,101,108,109,114,115,117,118],[37,39,40,46,64,88,98,100,106,107],[36,37,41,42,62,85,87,88,97,99,107,110],[33,37,61,83,84,86,95,97,104,108,112,113],[30,34,61,81,83,87,94,97,102,107,111,112],[9,10,28,31,33,34,40,41,60,80,81,87,92,97,100,104],[27,30,34,35,36,37,59,86,89,105],[24,25,26,29,58,76,77,81,87,105],[23,29,34,35,57,73,74,79,80,103],[23,31,57,101],[21,33,56,64,66,67,70,98,101,102],[19,33,55,60,67,94,98,101],[18,32,53,55,59,60,62,63,64,71,72,93,94,95,98,99],[17,32,51,54,59,68,69,91],[16,31,49,52,56,59,63,65,66,89,91,92],[16,33,49,52,53,57,58,62,63,86],[15,30,32,33,46,83],[14,31,43,44,45,80],[11,23,24,29,40,42,43,75,78,79],[4,5,11,21,23,26,38,39,41,43,44,69,73,75],[5,6,9,18,21,24,38,40,42,66,69,70],[3,16,20,21,25,26,35,37,38,63,64,66],[4,18,19,20,23,24,33,62],[0,2,3,15,17,19,20,23,30,56],[0,1,2,10,12,13,15,16,18,22,28,31,34,50],[7,11,12,13,16,20,31,38,39,41],[6,7,9,10,14,17,25,26,29,31],[9,15,22,23,25,26],[7,8,9,12,14,15,20,21],[5,9]];

  const globe = (() => {
    const place = (lat, lon) => {
      const a = lat * Math.PI / 180, b = lon * Math.PI / 180;
      return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
    };
    const dots = [];
    LAND.forEach((runs, row) => {
      const lat = -56 + row * 2.6;
      const count = Math.round(360 * Math.cos(lat * Math.PI / 180) / 2.6);
      for (let r = 0; r < runs.length; r += 2)
        for (let i = runs[r]; i < runs[r + 1]; i++) dots.push(place(lat, -180 + i * 360 / count));
    });

    const hub = place(12.97, 77.59);
    const random = seeded(11);
    const devices = [];
    while (devices.length < 24) {
      const p = dots[Math.floor(random() * dots.length)];
      if (p[1] < 0.86 && devices.every((d) => d.at[0] * p[0] + d.at[1] * p[1] + d.at[2] * p[2] < 0.94))
        devices.push({ at: p, offset: random() * 9000, alert: random() < 0.3 });
    }
    // Points along a raised great-circle arc
    const arc = (a, b) => {
      const angle = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
      return Array.from({ length: 41 }, (_, i) => {
        const k = i / 40;
        const p = Math.sin((1 - k) * angle) / Math.sin(angle), q = Math.sin(k * angle) / Math.sin(angle);
        const lift = 1 + 0.17 * angle * Math.sin(Math.PI * k);
        return [0, 1, 2].map((n) => (a[n] * p + b[n] * q) * lift);
      });
    };
    for (const d of devices) d.arc = arc(d.at, hub);

    return {
      name: "Global devices", note: "Devices around the world reporting home", still: 11200, rest: 0.55,
      draw({ ctx, width, height, time, colours, status, light, pointer }) {
        const R = Math.min(height * 0.62, Math.max(width * 0.46, height * 0.4));
        const cx = width * (width > 800 ? 0.53 : 0.5), cy = height * 0.56;
        const turn = -1.75 + time * 0.00006 + pointer.dx * 0.25;
        const tilt = 0.34 + pointer.dy * 0.15;
        const cr = Math.cos(turn), sr = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt);
        const project = ([x, y, z]) => {
          const X = x * cr + z * sr, Z = z * cr - x * sr;
          return [cx + X * R, cy - (y * ct - Z * st) * R, y * st + Z * ct];
        };

        // Body and rim
        const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R);
        body.addColorStop(0, colours[0] + "2e");
        body.addColorStop(0.75, colours[1] + "1f");
        body.addColorStop(1, colours[0] + "4d");
        ctx.globalAlpha = 1;
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
        ctx.strokeStyle = colours[0]; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.65; ctx.stroke();

        // Orbits with a satellite on each
        for (let i = 0; i < 2; i++) {
          const rx = R * (1.2 + i * 0.16), ry = R * (0.34 + i * 0.12), lean = i ? 0.5 : -0.42;
          ctx.globalAlpha = 0.3; ctx.strokeStyle = colours[i ? 3 : 2]; ctx.lineWidth = 1;
          ctx.setLineDash([3, 9]);
          ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, lean, 0, TAU); ctx.stroke();
          ctx.setLineDash([]);
          const a = time * (i ? -0.00022 : 0.0003) + i * 2;
          const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
          const x = cx + ex * Math.cos(lean) - ey * Math.sin(lean), y = cy + ex * Math.sin(lean) + ey * Math.cos(lean);
          glow(ctx, colours[i ? 3 : 2], x, y, 16, 0.8);
          dot(ctx, colours[i ? 3 : 2], x, y, 3, 1);
        }

        // Land, far side first
        for (const far of [true, false]) {
          ctx.fillStyle = far ? colours[1] : colours[0];
          for (const p of dots) {
            const Z = (p[2] * cr - p[0] * sr), depth = p[1] * st + Z * ct;
            if (depth < 0 !== far) continue;
            ctx.globalAlpha = far ? 0.13 : 0.42 + depth * 0.58;
            const s = far ? 1.6 : 1.5 + depth * R * 0.0042;
            ctx.fillRect(cx + (p[0] * cr + p[2] * sr) * R - s / 2, cy - (p[1] * ct - Z * st) * R - s / 2, s, s);
          }
        }

        // Health reports travel to the hub; an alert gets a fix sent back
        let landed = 0;
        for (const d of devices) {
          const phase = ((time + d.offset) % 9000) / 9000;
          const path = d.arc.map(project);
          const colour = d.alert ? (phase < 0.45 ? status.bad : colours[3]) : colours[0];
          for (const far of [true, false]) {
            ctx.strokeStyle = colour; ctx.lineWidth = far ? 1 : 1.4; ctx.globalAlpha = far ? 0.12 : 0.6;
            ctx.beginPath();
            for (let i = 1; i < path.length; i++) if (path[i][2] < 0 === far) {
              ctx.moveTo(path[i - 1][0], path[i - 1][1]);
              ctx.lineTo(path[i][0], path[i][1]);
            }
            ctx.stroke();
          }
          const run = phase < 0.45 ? phase / 0.45 : d.alert ? 1 - (phase - 0.45) / 0.4 : 2;
          if (run >= 0 && run <= 1) {
            const at = run * 40, i = Math.min(39, Math.floor(at)), k = at - i;
            const x = path[i][0] + (path[i + 1][0] - path[i][0]) * k, y = path[i][1] + (path[i + 1][1] - path[i][1]) * k;
            const near = path[i][2] >= 0;
            glow(ctx, colour, x, y, 13, near ? 0.9 : 0.2);
            dot(ctx, light ? colour : "#ffffff", x, y, 2.2, near ? 1 : 0.25);
          }
          if (phase > 0.45) landed = Math.max(landed, 1 - (phase - 0.45) / 0.12);
          const [x, y, z] = path[0];
          if (z > 0) {
            const fixed = d.alert && phase > 0.85;
            const c = d.alert ? (fixed ? status.good : status.bad) : colours[0];
            dot(ctx, c, x, y, 3.4, 1);
            const ring = (phase * 4) % 1;
            ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.globalAlpha = (1 - ring) * 0.8;
            ctx.beginPath(); ctx.arc(x, y, 3 + ring * 15, 0, TAU); ctx.stroke();
          }
        }
        const [hx, hy, hz] = project(hub);
        if (hz > -0.05) {
          glow(ctx, colours[3], hx, hy, 30 + landed * 16, 0.85);
          dot(ctx, light ? colours[3] : "#ffffff", hx, hy, 4.5, 1);
        }
      },
    };
  })();

  /* ---------- Neural network: layers of units with a forward pass running through ---------- */

  const network = (() => {
    const LAYERS = 8, ACROSS = 5, DOWN = 6, UNITS = ACROSS * DOWN, PASS = 4200;
    const random = seeded(5);
    const links = Array.from({ length: LAYERS - 1 }, () =>
      Array.from({ length: UNITS }, () => Array.from({ length: 3 }, () => Math.floor(random() * UNITS))));
    // Which units fire on pass n: a few inputs, then whatever they connect to
    const passes = new Map();
    const firing = (n) => {
      if (!passes.has(n)) {
        const pick = seeded(n + 40);
        const layers = [new Set(Array.from({ length: 7 }, () => Math.floor(pick() * UNITS)))];
        for (let l = 0; l < LAYERS - 1; l++) {
          const next = new Set();
          for (const u of layers[l]) for (const v of links[l][u]) if (next.size < 9 && pick() < 0.6) next.add(v);
          if (!next.size) next.add(Math.floor(pick() * UNITS));
          layers.push(next);
        }
        passes.clear();
        passes.set(n, layers);
      }
      return passes.get(n);
    };

    return {
      name: "Neural network", note: "Signals firing through the layers", still: 10900, rest: 0.5,
      draw({ ctx, width, height, time, colours, light, pointer }) {
        const yaw = 0.36 + 0.1 * Math.sin(time * 0.00017) + pointer.dx * 0.22;
        const pitch = 0.2 + 0.05 * Math.sin(time * 0.00013) + pointer.dy * 0.16;
        const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const size = Math.max(Math.min(width * 0.145, height * 0.225), height * 0.16);
        const project = (l, a, d) => {
          const x = (l - (LAYERS - 1) / 2) * 1.05, z = (a - (ACROSS - 1) / 2) * 0.62, y = (d - (DOWN - 1) / 2) * 0.6;
          const X = x * cy1 + z * sy1, Z = z * cy1 - x * sy1;
          const Y = y * cp - Z * sp, depth = Z * cp + y * sp;
          const k = 6.4 / (6.4 + depth);
          return [width * 0.5 + X * size * k, height * 0.53 + Y * size * k, k];
        };
        const at = Array.from({ length: LAYERS }, (_, l) =>
          Array.from({ length: UNITS }, (_, u) => project(l, u % ACROSS, Math.floor(u / ACROSS))));
        const layers = firing(Math.floor(time / PASS));
        const head = (time % PASS) / PASS * (LAYERS + 1.2) - 0.6;
        const tint = (l) => colours[Math.min(3, Math.floor(l / LAYERS * 4))];

        // Layer frames
        for (let l = 0; l < LAYERS; l++) {
          const corners = [[-0.7, -0.7], [ACROSS - 0.3, -0.7], [ACROSS - 0.3, DOWN - 0.3], [-0.7, DOWN - 0.3]];
          const near = Math.exp(-((head - l) ** 2) * 2.5);
          ctx.beginPath();
          for (const [a, d] of corners) { const p = project(l, a, d); ctx.lineTo(p[0], p[1]); }
          ctx.closePath();
          ctx.fillStyle = ctx.strokeStyle = tint(l);
          ctx.globalAlpha = 0.05 + near * 0.12; ctx.fill();
          ctx.globalAlpha = 0.28 + near * 0.6; ctx.lineWidth = 1; ctx.stroke();
        }
        // All connections, faint
        for (let l = 0; l < LAYERS - 1; l++) {
          ctx.strokeStyle = tint(l); ctx.globalAlpha = light ? 0.2 : 0.15; ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (let u = 0; u < UNITS; u++) for (const v of links[l][u]) {
            ctx.moveTo(at[l][u][0], at[l][u][1]);
            ctx.lineTo(at[l + 1][v][0], at[l + 1][v][1]);
          }
          ctx.stroke();
        }
        // Connections in use, with the signal moving along them
        for (let l = 0; l < LAYERS - 1; l++) {
          const run = head - l;
          const strength = run < 0 ? 0 : run < 1 ? 1 : Math.exp(-(run - 1) * 1.9);
          if (strength < 0.03) continue;
          ctx.strokeStyle = tint(l); ctx.lineWidth = 1.7;
          for (const u of layers[l]) for (const v of links[l][u]) {
            if (!layers[l + 1].has(v)) continue;
            const [x1, y1] = at[l][u], [x2, y2] = at[l + 1][v], k = Math.min(run, 1);
            ctx.globalAlpha = strength * 0.9;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); ctx.stroke();
            if (run < 1) {
              glow(ctx, tint(l + 1), x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 12, 0.9);
              dot(ctx, light ? tint(l + 1) : "#ffffff", x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 2.2, 1);
            }
          }
        }
        // Units
        for (let l = 0; l < LAYERS; l++) for (let u = 0; u < UNITS; u++) {
          const [x, y, k] = at[l][u];
          const run = head - l;
          let on = layers[l].has(u) ? (run < 0 ? Math.exp(run * 9) : Math.exp(-run * 0.95)) : 0;
          const gap = Math.hypot(x - pointer.x, y - pointer.y);
          on = Math.max(on, clamp(1 - gap / 130));
          if (on > 0.04) glow(ctx, tint(l), x, y, 24 * k, on * 0.95);
          dot(ctx, tint(l), x, y, (2.8 + on * 2.4) * k, 0.6 + on * 0.4);
          if (on > 0.35 && !light) dot(ctx, "#ffffff", x, y, 2.3 * k, on);
        }
      },
    };
  })();

  /* ---------- Self-healing system: a service fails and the agent repairs it ---------- */

  const system = (() => {
    const NAMES = ["API", "Kafka", "Redis", "RAG", "Oracle DB", "LLM", "Splunk", "GitLab", "Docker", "MongoDB", "Orders", "Auth", "Search", "Alerts", "Files", "Reports"];
    const CYCLE = 9000, CW = 104, CH = 44;
    let plan = null;

    const build = (width, height) => {
      const random = seeded(23);
      const cols = Math.max(2, Math.round(width / 215)), rows = Math.max(4, Math.round(height / 150));
      const chips = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) chips.push({
        x: Math.round((c + 0.5) * width / cols + (random() - 0.5) * 44),
        y: Math.round(106 + r * (height - 212) / (rows - 1) + (r % (rows - 1) ? (random() - 0.5) * 34 : 0)),
        name: "", wires: [],
      });
      const agent = Math.floor(cols / 2); // top row, where the page leaves it in view
      let next = 0;
      chips.forEach((chip, i) => { chip.name = i === agent ? "AI agent" : NAMES[next++ % NAMES.length]; });

      const wires = [];
      const join = (a, b, across) => {
        const A = chips[a], B = chips[b];
        const [x1, y1, x2, y2] = across ? [A.x + CW / 2, A.y, B.x - CW / 2, B.y] : [A.x, A.y + CH / 2, B.x, B.y - CH / 2];
        // Straight runs joined by a 45 degree bend, like a circuit board
        const dx = x2 - x1, dy = y2 - y1, points = [[x1, y1]];
        if (across) {
          const bend = Math.min(Math.abs(dy), Math.abs(dx)), lead = (dx - bend) / 2;
          points.push([x1 + lead, y1], [x1 + lead + bend, y2]);
        } else {
          const bend = Math.min(Math.abs(dx), Math.abs(dy)), lead = (dy - bend) / 2;
          points.push([x1, y1 + lead], [x2, y1 + lead + bend]);
        }
        points.push([x2, y2]);
        const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
        const wire = { a, b, points, lengths, total: lengths.reduce((s, n) => s + n, 0), speed: 0.05 + random() * 0.05, offset: random() * 900, back: random() < 0.4, colour: Math.floor(random() * 2), across };
        A.wires.push(wires.length); B.wires.push(wires.length);
        wires.push(wire);
      };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (c < cols - 1) join(i, i + 1, true);
        if (r < rows - 1 && (c === Math.floor(cols / 2) || random() < 0.7)) join(i, i + cols, false);
      }
      return { width, height, cols, chips, wires, agent };
    };

    const along = (wire, distance) => {
      let left = Math.max(0, Math.min(wire.total, distance)), i = 0;
      while (i < wire.lengths.length - 1 && left > wire.lengths[i]) left -= wire.lengths[i++];
      const k = wire.lengths[i] ? left / wire.lengths[i] : 0, [p, q] = [wire.points[i], wire.points[i + 1]];
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    // Shortest way from the agent to a chip, as points
    const route = ({ chips, wires, agent }, goal) => {
      const from = new Map([[agent, null]]), queue = [agent];
      while (queue.length) {
        const i = queue.shift();
        if (i === goal) break;
        for (const w of chips[i].wires) {
          const j = wires[w].a === i ? wires[w].b : wires[w].a;
          if (!from.has(j)) { from.set(j, [i, w]); queue.push(j); }
        }
      }
      const steps = [];
      for (let i = goal; from.get(i); i = from.get(i)[0]) {
        const w = wires[from.get(i)[1]];
        steps.unshift(...(w.b === i ? w.points : [...w.points].reverse()));
      }
      return steps;
    };

    return {
      name: "Self-healing system", note: "An AI agent repairs what breaks", still: 13400, rest: 0.34,
      draw({ ctx, width, height, time, colours, status, ground, ink, light, pointer }) {
        if (!plan || plan.width !== width || plan.height !== height) plan = build(width, height);
        const { cols, chips, wires, agent } = plan;
        const cycle = Math.floor(time / CYCLE), phase = (time % CYCLE) / CYCLE;
        const pick = seeded(cycle + 3);
        // Failures happen in the top and bottom rows, clear of the main text
        const row = Math.floor(pick() * cols);
        const broken = pick() < 0.5 && row !== agent ? row : chips.length - cols + row;
        const failing = phase > 0.12 && phase < 0.66, fixed = phase >= 0.66 && phase < 0.95;

        // Copper: each connection is a small bus of three traces
        ctx.lineJoin = "round";
        for (const w of wires) {
          const hurt = failing && (w.a === broken || w.b === broken);
          ctx.strokeStyle = hurt ? status.bad : colours[w.colour];
          for (const shift of [-6, 0, 6]) {
            ctx.globalAlpha = (shift ? 0.2 : 0.5) + (hurt ? 0.2 : 0);
            ctx.lineWidth = shift ? 1 : 1.5;
            ctx.beginPath();
            for (const [x, y] of w.points) ctx.lineTo(x + (w.across ? 0 : shift), y + (w.across ? shift : 0));
            ctx.stroke();
          }
          if (hurt) continue;
          for (let n = 0; n < 2; n++) {
            const d = (time * w.speed + w.offset + n * w.total / 2) % w.total;
            const [x, y] = along(w, w.back ? w.total - d : d);
            glow(ctx, colours[w.colour], x, y, 11, 0.85);
            dot(ctx, light ? colours[w.colour] : "#ffffff", x, y, 2.4, 1);
          }
        }

        // The repair signal
        const path = route(plan, broken);
        const reach = ease((phase - 0.26) / 0.26);
        if (reach > 0 && phase < 0.9) {
          const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
          let left = lengths.reduce((s, n) => s + n, 0) * reach, end = path[0];
          ctx.strokeStyle = colours[3]; ctx.lineWidth = 3; ctx.globalAlpha = phase > 0.75 ? (0.9 - phase) / 0.15 : 1;
          ctx.beginPath(); ctx.moveTo(...path[0]);
          for (let i = 0; i < lengths.length && left > 0; i++) {
            const k = lengths[i] ? Math.min(1, left / lengths[i]) : 1;
            end = [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
            ctx.lineTo(...end);
            left -= lengths[i];
          }
          ctx.stroke();
          if (reach < 1) { glow(ctx, colours[3], ...end, 26, 1); dot(ctx, "#ffffff", ...end, 4, 1); }
        }

        // Chips
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        chips.forEach((chip, i) => {
          const isAgent = i === agent, isBroken = i === broken;
          const colour = isAgent ? colours[3] : isBroken && failing ? status.bad : isBroken && fixed ? status.good : colours[0];
          const loud = isAgent || (isBroken && (failing || fixed));
          const near = clamp(1 - Math.hypot(chip.x - pointer.x, chip.y - pointer.y) / 170);
          if (loud || near > 0) glow(ctx, colour, chip.x, chip.y, 92, loud ? 0.5 : near * 0.6);
          if (isBroken && (failing || fixed)) {
            const ring = (time % 1400) / 1400;
            ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.globalAlpha = 1 - ring;
            ctx.beginPath(); ctx.roundRect(chip.x - CW / 2 - ring * 24, chip.y - CH / 2 - ring * 24, CW + ring * 48, CH + ring * 48, 8 + ring * 20); ctx.stroke();
          }
          ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
          ctx.beginPath();
          for (let n = 0; n < 6; n++) {
            const x = chip.x - 40 + n * 16;
            ctx.moveTo(x, chip.y - CH / 2 - 5); ctx.lineTo(x, chip.y - CH / 2);
            ctx.moveTo(x, chip.y + CH / 2); ctx.lineTo(x, chip.y + CH / 2 + 5);
          }
          ctx.stroke();
          ctx.beginPath(); ctx.roundRect(chip.x - CW / 2, chip.y - CH / 2, CW, CH, 7);
          ctx.globalAlpha = 0.92; ctx.fillStyle = ground; ctx.fill();
          ctx.globalAlpha = loud ? 1 : 0.75; ctx.lineWidth = loud ? 2 : 1.3; ctx.stroke();
          ctx.globalAlpha = loud ? 1 : 0.85; ctx.fillStyle = loud ? colour : ink;
          ctx.font = `600 14px "Hanken Grotesk", sans-serif`;
          const note = isBroken && failing ? (reach >= 1 ? "patching" : "error") : isBroken && fixed ? "healthy" : isAgent && failing && phase > 0.2 ? "fixing" : "";
          ctx.fillText(chip.name, chip.x, chip.y + (note ? -8 : 1));
          if (note) { ctx.font = `600 12px "Hanken Grotesk", sans-serif`; ctx.fillText(note, chip.x, chip.y + 10); }
        });
      },
    };
  })();

  /* ---------- Gradient descent: points rolling down a loss surface ---------- */

  const descent = (() => {
    const N = 42, RUN = 6500, BALLS = 9;
    const loss = (x, y) =>
      0.5 * Math.sin(2.6 * x + 0.5) * Math.cos(2.9 * y - 0.4) + 0.27 * Math.sin(5.1 * x - 1.7 * y) +
      0.2 * Math.cos(4.4 * y + 2.1 * x) + 0.3 * (x * x + y * y) - 0.1;
    const grid = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = i / N * 2.4 - 1.2, y = j / N * 2.4 - 1.2;
      grid.push([x, y, loss(x, y)]);
    }
    const low = Math.min(...grid.map((p) => p[2])), high = Math.max(...grid.map((p) => p[2]));
    // One ball's path: gradient descent with momentum
    const cache = new Map();
    const roll = (key) => {
      if (!cache.has(key)) {
        const random = seeded(key + 9);
        let x = random() * 2 - 1, y = random() * 2 - 1, vx = 0, vy = 0;
        for (let n = 0; n < 12 && loss(x, y) < 0.35; n++) { x = random() * 2 - 1; y = random() * 2 - 1; }
        const path = [];
        for (let n = 0; n < 170; n++) {
          path.push([x, y, loss(x, y)]);
          const e = 0.001;
          vx = vx * 0.9 - (loss(x + e, y) - loss(x - e, y)) / (2 * e) * 0.0016;
          vy = vy * 0.9 - (loss(x, y + e) - loss(x, y - e)) / (2 * e) * 0.0016;
          x = Math.max(-1.18, Math.min(1.18, x + vx)); y = Math.max(-1.18, Math.min(1.18, y + vy));
        }
        if (cache.size > 60) cache.clear();
        cache.set(key, path);
      }
      return cache.get(key);
    };
    const mix = (stops, k) => {
      const at = clamp(k) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(at)), f = at - i;
      const rgb = (hex) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));
      const a = rgb(stops[i]), b = rgb(stops[i + 1]);
      return "#" + a.map((v, n) => Math.round(v + (b[n] - v) * f).toString(16).padStart(2, "0")).join("");
    };
    const ramps = {};

    return {
      name: "Gradient descent", note: "How a model finds its answer", still: 14600, rest: 0.5,
      draw({ ctx, width, height, time, colours, ground, light, pointer }) {
        const stops = [colours[0], colours[1], colours[2], colours[3]];
        const ramp = ramps[stops] ||= Array.from({ length: 33 }, (_, i) => mix(stops, i / 32));
        const turn = 0.5 + time * 0.00005 + pointer.dx * 0.3, c = Math.cos(turn), s = Math.sin(turn);
        const pitch = 0.5 + pointer.dy * 0.12;
        const size = Math.max(width * 0.5, height * 0.62), cx = width * 0.5, cy = height * 0.66;
        const project = ([x, y, z]) => {
          const X = x * c - y * s, Y = x * s + y * c, k = 3 / (3 - Y);
          return [cx + X * size * k, cy + (Y * pitch - z * 0.44) * size * k, Y];
        };
        const at = grid.map(project);
        const cells = [];
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const a = j * (N + 1) + i;
          cells.push([a, at[a][2] + at[a + N + 2][2]]);
        }
        cells.sort((p, q) => p[1] - q[1]);
        ctx.lineWidth = 1; ctx.lineJoin = "round";
        for (const [a] of cells) {
          const p = at[a], q = at[a + 1], r = at[a + N + 2], t = at[a + N + 1];
          const level = (grid[a][2] - low) / (high - low), colour = ramp[Math.round(clamp(level * 1.15) * 32)];
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(t[0], t[1]); ctx.closePath();
          ctx.globalAlpha = 0.86; ctx.fillStyle = ground; ctx.fill();
          ctx.globalAlpha = 0.1 + level * 0.2; ctx.fillStyle = colour; ctx.fill();
          ctx.globalAlpha = light ? 0.75 : 0.7; ctx.strokeStyle = colour; ctx.stroke();
        }
        for (let b = 0; b < BALLS; b++) {
          const clock = time + b * RUN / BALLS, run = Math.floor(clock / RUN), phase = (clock % RUN) / RUN;
          const path = roll(run * BALLS + b), n = Math.min(169, Math.floor(clamp(phase / 0.8) * 169));
          const fade = phase > 0.88 ? (1 - phase) / 0.12 : Math.min(1, phase * 12);
          ctx.strokeStyle = light ? colours[2] : "#ffffff"; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.85 * fade;
          ctx.beginPath();
          for (let k = Math.max(0, n - 70); k <= n; k++) { const [x, y] = project(path[k]); ctx.lineTo(x, y - 4); }
          ctx.stroke();
          const [x, y] = project(path[n]);
          glow(ctx, colours[3], x, y - 5, 24, fade);
          dot(ctx, light ? colours[2] : "#ffffff", x, y - 5, 4.6, fade);
          if (phase > 0.72) {
            const ring = clamp((phase - 0.72) / 0.25);
            ctx.strokeStyle = colours[3]; ctx.lineWidth = 2; ctx.globalAlpha = (1 - ring) * 0.9;
            ctx.beginPath(); ctx.ellipse(x, y, 6 + ring * 38, 3 + ring * 19, 0, 0, TAU); ctx.stroke();
          }
        }
      },
    };
  })();

  /* ---------- Light streams ---------- */

  const streams = (() => {
    const LINES = 34;
    return {
      name: "Light streams", note: "Calm, flowing colour", still: 9000, rest: 0.6,
      draw({ ctx, width, height, time: t, colours, pointer }) {
        // The bundle pinches together and fans out as it crosses the page
        const streamY = (i, x) => {
          const u = x / Math.max(width, 700);
          const offset = i / (LINES - 1) - 0.5;
          const spread = 0.22 + 0.5 * Math.sin(u * 2.6 + t * 0.00012) ** 2;
          const centre = 0.56 + 0.17 * Math.sin(u * 3.4 - t * 0.00016) + 0.05 * Math.sin(u * 7 + t * 0.0002);
          const y = height * (centre + offset * spread + 0.02 * Math.sin(u * 9 + i * 0.5 + t * 0.0004));
          const dx = x - pointer.x, dy = y - pointer.y;
          return y + Math.sign(dy || 1) * 46 * Math.exp(-(dx * dx + dy * dy) / 16000);
        };
        const step = Math.max(14, width / 70);
        for (let i = 0; i < LINES; i++) {
          ctx.strokeStyle = colours[Math.floor((i / LINES) * colours.length)];
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = i % 6 === 0 ? 2 : 1;
          ctx.beginPath();
          for (let x = -step; x <= width + step; x += step) ctx.lineTo(x, streamY(i, x));
          ctx.stroke();
          const x = ((t * (0.05 + (i % 5) * 0.014) + i * 397) % (width + 240)) - 120;
          ctx.globalAlpha = 0.85;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let k = 0; k <= 6; k++) ctx.lineTo(x - k * 10, streamY(i, x - k * 10));
          ctx.stroke();
          dot(ctx, ctx.strokeStyle, x, streamY(i, x), 3, 0.85);
        }
      },
    };
  })();

  return { globe, network, system, descent, streams };
})();
