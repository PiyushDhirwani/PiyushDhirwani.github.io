// Seasonal snowfall over the page. It shows from 1 December to 6 January and visitors
// can turn it off in the header. Delete this file and its script tag to remove it.
{
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  if (inSeason) {
    const page = document.documentElement;
    const layer = document.createElement("canvas");
    layer.id = "snow";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const ctx = layer.getContext("2d");

    // White over coloured sections and at night, blue over the white page.
    // Two shapes per colour, drawn once: a soft round flake and a six-armed crystal
    const shape = (colour, crystal) => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      g.translate(32, 32);
      if (crystal) {
        g.strokeStyle = colour;
        g.lineWidth = 3.4;
        g.lineCap = "round";
        for (let arm = 0; arm < 6; arm++) {
          g.beginPath();
          g.moveTo(0, 0); g.lineTo(0, -27);
          for (const [at, reach] of [[-12, 7], [-19, 6]]) {
            g.moveTo(-reach, at - reach); g.lineTo(0, at); g.lineTo(reach, at - reach);
          }
          g.stroke();
          g.rotate(Math.PI / 3);
        }
      } else {
        const soft = g.createRadialGradient(0, 0, 0, 0, 0, 32);
        soft.addColorStop(0, colour);
        soft.addColorStop(0.45, colour + "d9");
        soft.addColorStop(1, colour + "00");
        g.fillStyle = soft;
        g.fillRect(-32, -32, 64, 64);
      }
      return c;
    };
    const shapes = {
      white: [shape("#ffffff", false), shape("#ffffff", true)],
      blue: [shape("#6f9fd8", false), shape("#4f86c9", true)],
    };

    const coloured = document.querySelectorAll(".board, .resolver, .work, .contact");
    let width = 0, height = 0, flakes = [], frame = 0, gust = 0, target = 0;
    const resize = () => {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      width = innerWidth;
      height = innerHeight;
      layer.width = width * ratio;
      layer.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(170, Math.max(55, width * height / 6500)));
      flakes = Array.from({ length: count }, (_, i) => {
        const depth = Math.random() ** 1.6; // most flakes are far away: small, slow and faint
        const crystal = i % 7 === 0;
        return {
          x: Math.random(), y: Math.random(), depth, crystal,
          size: crystal ? 11 + depth * 15 : 3.5 + depth * 9,
          speed: 0.02 + depth * 0.055 + Math.random() * 0.012,
          sway: 10 + Math.random() * 28, pace: 0.0004 + Math.random() * 0.0007,
          turn: Math.random() * 7, spin: (Math.random() - 0.5) * 0.0012,
          alpha: 0.4 + depth * 0.42,
        };
      });
    };
    const wrap = (n, size) => ((n % size) + size) % size;
    const draw = (time) => {
      const night = page.dataset.theme === "dark";
      const areas = [...coloured].map((section) => section.getBoundingClientRect());
      gust += (target - gust) * 0.03;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const near = 0.3 + f.depth;
        const x = wrap(f.x * width + Math.sin(time * f.pace + f.turn) * f.sway + time * 0.006 * near + gust * 90 * near, width + 60) - 30;
        const y = wrap(f.y * height + time * f.speed - scrollY * 0.35 * near, height + 60) - 30;
        const [round, crystal] = shapes[night || areas.some((area) => y > area.top && y < area.bottom) ? "white" : "blue"];
        ctx.globalAlpha = f.alpha;
        if (f.crystal) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(f.turn + time * f.spin);
          ctx.drawImage(crystal, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else ctx.drawImage(round, x - f.size / 2, y - f.size / 2, f.size, f.size);
      }
    };

    // On unless the visitor turned it off or prefers less motion
    let on = !calm.matches;
    try {
      const saved = localStorage.getItem("snow");
      if (saved) on = saved === "on";
    } catch {}

    const loop = (time) => { draw(time); frame = requestAnimationFrame(loop); };
    const run = () => {
      cancelAnimationFrame(frame);
      layer.hidden = !on;
      page.dataset.snow = on ? "on" : "off";
      if (on && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const toggle = document.createElement("button");
    const knob = document.createElement("i");
    toggle.type = "button";
    toggle.id = "snowfall";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-checked", on);
    toggle.append("Snowfall", knob);
    toggle.addEventListener("click", () => {
      on = !on;
      toggle.setAttribute("aria-checked", on);
      try { localStorage.setItem("snow", on ? "on" : "off"); } catch {}
      run();
    });
    document.getElementById("switches").prepend(toggle);

    addEventListener("resize", resize);
    addEventListener("pointermove", (e) => { target = e.clientX / innerWidth * 2 - 1; }, { passive: true });
    document.addEventListener("visibilitychange", run);
    resize();
    run();
  }
}
