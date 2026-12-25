// The incident route: a report travels along the track and stops at each step.
{
  const track = document.getElementById("track");
  const status = document.getElementById("status");
  const list = document.getElementById("reports");
  const narrow = matchMedia("(max-width: 760px)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // Stop positions as [x, y] on the wide drawing and on the phone drawing
  const stops = {
    report: { name: ["Report"], wide: [40, 170], tall: [30, 30] },
    intent: { name: ["Intent"], wide: [270, 170], tall: [30, 130] },
    past: { name: ["Past incidents", "and runbooks"], wide: [640, 70], tall: [200, 300] },
    answer: { name: ["Answer"], wide: [1130, 70], tall: [200, 540] },
    logs: { name: ["Splunk logs"], wide: [520, 270], tall: [30, 270] },
    history: { name: ["GitLab history"], wide: [730, 270], tall: [30, 360] },
    fix: { name: ["Draft fix"], wide: [940, 270], tall: [30, 450] },
    review: { name: ["Engineer", "review"], wide: [1130, 270], tall: [30, 540] },
  };
  const routes = {
    knowledge: { stops: ["report", "intent", "past", "answer"], wide: "M40 170H340L440 70H1130", tall: "M30 30V150L200 235V540" },
    code: { stops: ["report", "intent", "logs", "history", "fix", "review"], wide: "M40 170H340L440 270H1130", tall: "M30 30V540" },
  };
  const reports = [
    { text: "Reports are failing after last night's release", route: "code", says: [
      "Report received in plain language.",
      "Intent: something changed in the code. Routed to the coding agent.",
      "The agent reads the Splunk logs to see where it fails.",
      "It searches GitLab history for the change at fault.",
      "It drafts a fix.",
      "The draft goes to an engineer, who reviews it before anything ships."] },
    { text: "The morning file is late again. What did we do last time?", route: "knowledge", says: [
      "Report received in plain language.",
      "Intent: this has happened before. Routed to the knowledge base.",
      "A RAG pipeline searches past incidents and runbooks.",
      "The answer comes back, based on how it was solved before."] },
    { text: "The same record is arriving twice downstream", route: "code", says: [
      "Report received in plain language.",
      "Intent: a fault in the code. Routed to the coding agent.",
      "The agent reads the Splunk logs to trace the duplicate record.",
      "It searches GitLab history for the change at fault.",
      "It drafts a fix.",
      "The draft goes to an engineer, who reviews it before anything ships."] },
  ];

  const svg = (tag, attributes, parent) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    parent?.append(element);
    return element;
  };

  let marks = {}, lit, train, frame = 0, current = null;
  const layout = () => narrow.matches ? "tall" : "wide";

  const build = () => {
    const shape = layout();
    const drawing = svg("svg", { viewBox: shape === "wide" ? "0 0 1200 340" : "0 0 340 575" });
    for (const route of Object.values(routes)) svg("path", { class: "rail", d: route[shape] }, drawing);
    lit = svg("path", { class: "lit" }, drawing);
    marks = {};
    for (const [key, stop] of Object.entries(stops)) {
      const [x, y] = stop[shape];
      const mark = marks[key] = svg("g", { class: "stop" }, drawing);
      svg("circle", { cx: x, cy: y, r: 13 }, mark);
      stop.name.forEach((words, i) => {
        const place = shape === "wide"
          ? { x, y: y + 46 + i * 24, "text-anchor": x < 60 ? "start" : "middle", dx: x < 60 ? -14 : 0 }
          : { x: x + 26, y: y + 6 + (i - (stop.name.length - 1) / 2) * 20 };
        svg("text", place, mark).textContent = words;
      });
    }
    train = svg("path", { class: "train" }, drawing);
    track.replaceChildren(drawing);
  };

  // Where each stop falls along its path
  const measure = (path, keys) => {
    const total = path.getTotalLength(), shape = layout(), found = [];
    let from = 0;
    for (const key of keys) {
      const [x, y] = stops[key][shape];
      let best = from, gap = Infinity;
      for (let at = from; at <= total; at += 2) {
        const point = path.getPointAtLength(at), d = Math.hypot(point.x - x, point.y - y);
        if (d < gap) { gap = d; best = at; }
      }
      found.push(from = best);
    }
    return found;
  };

  const run = (report, instant) => {
    cancelAnimationFrame(frame);
    current = report;
    for (const button of list.children) button.setAttribute("aria-pressed", button.textContent === report.text);
    const route = routes[report.route], d = route[layout()];
    lit.setAttribute("d", d);
    train.setAttribute("d", d);
    const total = lit.getTotalLength(), at = measure(lit, route.stops), length = 54;
    for (const mark of Object.values(marks)) mark.classList.remove("done");
    let reached = -1;
    const show = (head) => {
      lit.style.strokeDasharray = `${head} ${total + 9}`;
      const tail = Math.max(0, head - length);
      train.style.strokeDasharray = `0 ${tail} ${head - tail} ${total + 9}`;
    };
    const arrive = (i) => {
      reached = i;
      marks[route.stops[i]].classList.add("done");
      status.textContent = report.says[i];
    };
    if (instant || calm.matches) {
      route.stops.forEach((_, i) => arrive(i));
      show(total);
      return;
    }
    arrive(0);
    show(0);
    const travel = 750, wait = 1150;
    let began;
    const step = (now) => {
      began ??= now;
      const time = Math.max(0, now - began - wait), leg = Math.floor(time / (travel + wait));
      if (leg >= at.length - 1) {
        while (reached < at.length - 1) arrive(reached + 1);
        show(total);
        return;
      }
      const part = Math.min(1, time % (travel + wait) / travel);
      const eased = part * part * (3 - 2 * part);
      while (reached < leg) arrive(reached + 1);
      if (part === 1 && reached < leg + 1) arrive(leg + 1);
      show(at[leg] + (at[leg + 1] - at[leg]) * eased);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  for (const report of reports) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = report.text;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => run(report));
    list.append(button);
  }
  list.hidden = false;
  build();
  narrow.addEventListener("change", () => { build(); if (current) run(current, true); });

  // Runs once by itself, the first time the track is in view
  const watcher = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watcher.disconnect();
    if (!current) run(reports[0]);
  }, { threshold: 0.5 });
  watcher.observe(track);
}
