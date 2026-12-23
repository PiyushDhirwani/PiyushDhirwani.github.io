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
    start();
  });
  label();
  button.hidden = false;

  // Animated background. The scenes are in backgrounds.js.
  const canvas = document.getElementById("streams");
  const ctx = canvas.getContext("2d");
  const themes = {
    dark: { colours: ["#2fd6ff", "#7a5cff", "#ff3f86", "#ffb834"], status: { good: "#3df0a8", bad: "#ff4d5e" }, ground: "#0b0726", ink: "#ffffff" },
    light: { colours: ["#008fd0", "#5a35e8", "#e0186a", "#d97a00"], status: { good: "#00895a", bad: "#d3152b" }, ground: "#fff6fb", ink: "#160c3d" },
  };
  const pointer = { x: -999, y: -999, dx: 0, dy: 0, tx: 0, ty: 0 };
  let width = 0, height = 0, scene = "globe";
  try {
    const saved = localStorage.getItem("background");
    if (Object.hasOwn(backgrounds, saved)) scene = saved;
  } catch {}

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const draw = (time) => {
    const light = isLight();
    pointer.dx += (pointer.tx - pointer.dx) * 0.05;
    pointer.dy += (pointer.ty - pointer.dy) * 0.05;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    backgrounds[scene].draw({ ctx, width, height, time, light, pointer, ...themes[light ? "light" : "dark"] });
  };

  let frame = 0;
  const loop = (time) => { draw(time + 9000); frame = requestAnimationFrame(loop); };
  const start = () => {
    cancelAnimationFrame(frame);
    if (still.matches) draw(backgrounds[scene].still);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  };
  // Quieter once the reader is past the first screen
  const dim = () => canvas.style.setProperty("--dim", 1 - (1 - backgrounds[scene].rest) * Math.min(1, scrollY / (innerHeight * 0.8)));
  addEventListener("scroll", dim, { passive: true });
  addEventListener("resize", () => { resize(); start(); });
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  root.dataset.scene = scene;
  resize();
  dim();
  start();

  // Background switcher
  const picker = document.createElement("div");
  picker.className = "picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Background");
  for (const [key, { name }] of Object.entries(backgrounds)) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = name;
    choice.setAttribute("aria-pressed", key === scene);
    choice.addEventListener("click", () => {
      scene = root.dataset.scene = key;
      for (const other of picker.children) other.setAttribute("aria-pressed", other === choice);
      try { localStorage.setItem("background", key); } catch {}
      choice.scrollIntoView({ block: "nearest", inline: "center", behavior: still.matches ? "auto" : "smooth" });
      dim();
      start();
    });
    picker.append(choice);
  }
  document.body.append(picker);

  // Pointer effects: the background reacts, cards glow under the pointer, pictures tilt
  if (matchMedia("(hover: hover)").matches && !still.matches) {
    addEventListener("pointermove", (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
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
