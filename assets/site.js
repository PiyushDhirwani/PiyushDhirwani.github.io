{
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // Theme button
  const button = document.getElementById("theme");
  const isLight = () => root.dataset.theme === "light";
  const label = () => { button.textContent = isLight() ? "Dark mode" : "Light mode"; };
  button.addEventListener("click", () => {
    if (isLight()) delete root.dataset.theme; else root.dataset.theme = "light";
    try { localStorage.setItem("theme", isLight() ? "light" : "dark"); } catch {}
    label();
    if (still.matches) draw(9000);
  });
  label();
  button.hidden = false;

  // Background: a bundle of streams with pulses travelling along them
  const canvas = document.getElementById("streams");
  const ctx = canvas.getContext("2d");
  const colours = {
    dark: ["#2fd6ff", "#7a5cff", "#ff3f86", "#ffb834"],
    light: ["#008fd0", "#5a35e8", "#e0186a", "#e08600"],
  };
  const LINES = 34;
  let width = 0, height = 0, pointer = { x: -999, y: -999 };

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  // Height of stream i at x: the bundle pinches together and fans out as it crosses the page
  const streamY = (i, x, t) => {
    const u = x / Math.max(width, 700);
    const offset = i / (LINES - 1) - 0.5;
    const spread = 0.22 + 0.5 * Math.sin(u * 2.6 + t * 0.00012) ** 2;
    const centre = 0.56 + 0.17 * Math.sin(u * 3.4 - t * 0.00016) + 0.05 * Math.sin(u * 7 + t * 0.0002);
    let y = height * (centre + offset * spread + 0.02 * Math.sin(u * 9 + i * 0.5 + t * 0.0004));
    const dx = x - pointer.x, dy = y - pointer.y;
    y += Math.sign(dy || 1) * 46 * Math.exp(-(dx * dx + dy * dy) / 16000);
    return y;
  };

  const draw = (t) => {
    const palette = colours[isLight() ? "light" : "dark"];
    ctx.clearRect(0, 0, width, height);
    const step = Math.max(14, width / 70);
    for (let i = 0; i < LINES; i++) {
      const colour = palette[Math.floor((i / LINES) * palette.length)];
      ctx.strokeStyle = ctx.fillStyle = colour;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = i % 6 === 0 ? 2 : 1;
      ctx.beginPath();
      for (let x = -step; x <= width + step; x += step) ctx.lineTo(x, streamY(i, x, t));
      ctx.stroke();

      const x = ((t * (0.05 + (i % 5) * 0.014) + i * 397) % (width + 240)) - 120;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) ctx.lineTo(x - k * 10, streamY(i, x - k * 10, t));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, streamY(i, x, t), 3, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  let frame = 0;
  const loop = (t) => { draw(t + 9000); frame = requestAnimationFrame(loop); };
  const start = () => {
    cancelAnimationFrame(frame);
    if (still.matches) draw(9000);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  };
  addEventListener("resize", () => { resize(); if (still.matches) draw(9000); });
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  resize();
  start();

  // Pointer effects: streams part, cards glow under the pointer, pictures tilt
  if (matchMedia("(hover: hover)").matches && !still.matches) {
    addEventListener("pointermove", (e) => { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
    for (const card of document.querySelectorAll(".card, [data-tilt]")) {
      card.addEventListener("pointermove", (e) => {
        const box = card.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
        card.style.setProperty("--x", `${x * 100}%`);
        card.style.setProperty("--y", `${y * 100}%`);
        if ("tilt" in card.dataset) card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    }
  }

  // Sections rise into place the first time they are reached
  const targets = document.querySelectorAll(".band > *, .jobs > li, .skills > div");
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add("seen");
      watcher.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  for (const target of targets) watcher.observe(target);
}
