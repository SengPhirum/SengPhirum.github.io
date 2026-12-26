/* ==========================================================================
   motion.js — the two pieces of animation that need scripting.
   1. Live grid: packets of light routed along the hero's ruled grid.
   2. Walkthroughs: a system diagram that follows its numbered steps.
   Both stop when off screen, when the tab is hidden, and when motion is
   reduced or paused. Loads after site.js.
   ========================================================================== */
(function () {
  "use strict";

  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const calm = window.PS_SITE.calm;
  const ICONS = window.PS_ICONS;

  /* ----------------------------------------------------------- live grid */
  /* CELL matches the background-size of the ruled grid in site.css, so the
     packets run exactly on the lines the page already draws. */
  const CELL = 48;
  const TAIL = 132;
  const TAIL_PARTS = 11;
  const REACH = 168;

  function liveGrid(canvas) {
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const style = getComputedStyle(host);
    const COLORS = [style.getPropertyValue("--primary").trim(), style.getPropertyValue("--accent").trim()];

    let width = 0, height = 0, cols = 0, rows = 0;
    let ports = [], packets = [], ripples = [], quiet = [];
    let pointer = null, frame = 0, last = 0, onScreen = false;
    let slow = 0, half = false, skip = false;

    const pick = n => Math.floor(Math.random() * n);

    function resize() {
      width = host.clientWidth;
      height = host.clientHeight;
      cols = Math.floor(width / CELL);
      rows = Math.floor(height / CELL);
      const scale = Math.min(window.devicePixelRatio || 1, width < 720 ? 1.5 : 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const box = host.getBoundingClientRect();
      ports = $$("[data-port]", host).map(el => {
        const r = el.getBoundingClientRect();
        const col = Math.min(cols, Math.ceil((r.left - box.left + 6) / CELL));
        return { el: el, x: col * CELL + .5, y: r.top - box.top, busy: false };
      });
      // Packets dim where they pass behind text, so it stays easy to read.
      quiet = $$("h1, .hero-lead, .page-lead", host).map(el => {
        const r = el.getBoundingClientRect();
        return [r.left - box.left - 8, r.top - box.top - 4, r.right - box.left + 8, r.bottom - box.top + 4];
      });
      const count = Math.max(3, Math.min(9, Math.round(width / 170)));
      packets = Array.from({ length: count }, (_, i) => ({ wait: .1 + i * .45 }));
      ripples = [];
    }

    /* A route is three straight legs. Some end at one of the figures under the
       hero, which lights up when its packet arrives; the rest leave the edge. */
    function dispatch(packet) {
      const free = ports.filter(p => !p.busy);
      const port = free.length && Math.random() < .5 ? free[pick(free.length)] : null;
      const x0 = pick(cols + 1) * CELL + .5;
      const bend = (1 + pick(Math.max(1, rows - 2))) * CELL + .5;
      const x1 = port ? port.x : pick(cols + 1) * CELL + .5;
      const y1 = port ? port.y : (Math.random() < .5 ? 0 : height);
      packet.points = [[x0, 0], [x0, bend], [x1, bend], [x1, y1]];
      packet.legs = [];
      packet.length = 0;
      for (let i = 1; i < 4; i += 1) {
        const [ax, ay] = packet.points[i - 1], [bx, by] = packet.points[i];
        const size = Math.abs(bx - ax) + Math.abs(by - ay);
        if (size) packet.legs.push({ from: packet.length, size: size, ax: ax, ay: ay, dx: (bx - ax) / size, dy: (by - ay) / size });
        packet.length += size;
      }
      packet.port = port;
      if (port) port.busy = true;
      packet.color = COLORS[port ? 1 : 0];
      packet.at = 0;
      packet.speed = 170 + Math.random() * 110;
      packet.landed = false;
    }

    function pointAt(packet, distance) {
      const leg = packet.legs.find(l => distance <= l.from + l.size) || packet.legs[packet.legs.length - 1];
      const d = distance - leg.from;
      return [leg.ax + leg.dx * d, leg.ay + leg.dy * d];
    }

    const dim = ([x, y]) => quiet.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3]) ? .28 : 1;

    function drawPacket(packet) {
      ctx.strokeStyle = packet.color;
      ctx.lineWidth = 1.6;
      const part = TAIL / TAIL_PARTS;
      for (let i = 0; i < TAIL_PARTS; i += 1) {
        const a = Math.max(0, packet.at - TAIL + i * part);
        const b = Math.min(packet.length, packet.at - TAIL + (i + 1) * part);
        if (b <= a) continue;
        const start = pointAt(packet, a);
        ctx.globalAlpha = .62 * dim(start) * (i + 1) / TAIL_PARTS;
        ctx.beginPath();
        ctx.moveTo.apply(ctx, start);
        // Turn exactly on the corner instead of cutting across it.
        packet.legs.forEach(l => { if (l.from > a && l.from < b) ctx.lineTo(l.ax, l.ay); });
        ctx.lineTo.apply(ctx, pointAt(packet, b));
        ctx.stroke();
      }
      if (packet.at < packet.length) {
        const [x, y] = pointAt(packet, packet.at);
        const strength = dim([x, y]);
        ctx.fillStyle = packet.color;
        ctx.globalAlpha = .2 * strength;
        ctx.fillRect(x - 6, y - 6, 12, 12);
        ctx.globalAlpha = strength;
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }

    function land(packet) {
      packet.landed = true;
      const port = packet.port;
      if (!port) return;
      port.busy = false;
      ripples.push({ x: port.x, y: port.y, age: 0 });
      port.el.classList.remove("is-hit");
      void port.el.offsetWidth; // restart the CSS animation
      port.el.classList.add("is-hit");
    }

    function drawPointer() {
      if (!pointer) return;
      ctx.strokeStyle = COLORS[1];
      ctx.lineWidth = 1.4;
      const c0 = Math.max(0, Math.ceil((pointer[0] - REACH) / CELL)), c1 = Math.min(cols, Math.floor((pointer[0] + REACH) / CELL));
      const r0 = Math.max(0, Math.ceil((pointer[1] - REACH) / CELL)), r1 = Math.min(rows, Math.floor((pointer[1] + REACH) / CELL));
      for (let c = c0; c <= c1; c += 1) for (let r = r0; r <= r1; r += 1) {
        const x = c * CELL + .5, y = r * CELL + .5;
        const near = 1 - Math.hypot(x - pointer[0], y - pointer[1]) / REACH;
        if (near <= 0) continue;
        const arm = 3 + near * 5;
        ctx.globalAlpha = near * .85;
        ctx.beginPath();
        ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }

    function tick(now) {
      frame = requestAnimationFrame(tick);
      // A device that keeps missing frames gets every second one instead.
      if (half && (skip = !skip)) return;
      const gap = now - last;
      if (!half) {
        slow = gap > 19 ? slow + 1 : Math.max(0, slow - .25);
        if (slow > 24) half = true;
      }
      const dt = Math.min(gap / 1000, .05);
      last = now;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      drawPointer();
      packets.forEach(packet => {
        if (packet.wait > 0) { packet.wait -= dt; if (packet.wait <= 0) dispatch(packet); return; }
        packet.at += packet.speed * dt;
        if (!packet.landed && packet.at >= packet.length) land(packet);
        if (packet.at >= packet.length + TAIL) { packet.wait = .3 + Math.random() * 1.6; return; }
        drawPacket(packet);
      });
      ripples = ripples.filter(r => (r.age += dt) < .7);
      ripples.forEach(r => {
        const t = r.age / .7, size = 5 + t * 22;
        ctx.globalAlpha = (1 - t) * .8;
        ctx.strokeStyle = COLORS[1];
        ctx.lineWidth = 1.4;
        ctx.strokeRect(r.x - size / 2, r.y - size / 2, size, size);
      });
    }

    function sync() {
      const run = onScreen && !document.hidden && !calm();
      if (run && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
      if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (calm()) ctx.clearRect(0, 0, width, height);
    }

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; sync(); }).observe(host);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("motion:change", sync);
    if (window.matchMedia("(hover: hover)").matches) {
      host.addEventListener("pointermove", event => {
        const box = canvas.getBoundingClientRect();
        pointer = [event.clientX - box.left, event.clientY - box.top];
      }, { passive: true });
      host.addEventListener("pointerleave", () => { pointer = null; });
    }
  }
  $$("canvas[data-grid]").forEach(liveGrid);

  /* -------------------------------------------------------- walkthroughs */
  /* Each step names the parts of the diagram it is about in data-on. A part
     prefixed with "-" is a link whose traffic runs the other way.
     Wide screens play through the steps; narrow ones pin the diagram and let
     scrolling choose the step. */
  const STEP_TIME = 5200;

  function walkthrough(walk) {
    const stage = walk.querySelector(".walk-stage");
    const steps = $$(".walk-steps > li", walk);
    const parts = new Map();
    $$("[data-n]", stage).forEach(el => {
      if (!parts.has(el.dataset.n)) parts.set(el.dataset.n, []);
      parts.get(el.dataset.n).push(el);
    });
    const bar = document.createElement("div");
    bar.className = "walk-bar";
    bar.innerHTML = '<span class="walk-count"></span><button type="button" class="walk-play"></button>';
    stage.appendChild(bar);
    const count = bar.firstChild, play = bar.lastChild;
    const narrow = window.matchMedia("(max-width: 1024px)");

    let index = -1, playing = !calm(), onScreen = false, timer = 0;

    function show(next) {
      if (next === index) return;
      index = next;
      const on = new Map(steps[index].dataset.on.split(/\s+/).map(n => n[0] === "-" ? [n.slice(1), true] : [n, false]));
      parts.forEach((els, name) => els.forEach(el => {
        el.classList.toggle("is-on", on.has(name));
        el.classList.toggle("is-rev", on.get(name) === true);
      }));
      steps.forEach((li, i) => {
        li.classList.toggle("is-active", i === index);
        if (i === index) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      count.textContent = "Step " + (index + 1) + " of " + steps.length;
    }

    function sync() {
      clearTimeout(timer);
      const run = playing && onScreen && !document.hidden && !narrow.matches && !calm();
      walk.classList.toggle("is-playing", run);
      play.hidden = narrow.matches || calm();
      play.innerHTML = `<svg aria-hidden="true"><use href="${ICONS}#i-${playing ? "pause" : "play"}"/></svg>${playing ? "Pause" : "Play"}`;
      if (run) timer = setTimeout(() => { show((index + 1) % steps.length); sync(); }, STEP_TIME);
    }

    walk.style.setProperty("--step-time", STEP_TIME + "ms");
    walk.classList.add("is-ready");
    show(0);
    play.addEventListener("click", () => { playing = !playing; sync(); });
    steps.forEach((li, i) => li.querySelector("button").addEventListener("click", () => { playing = false; show(i); sync(); }));

    new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; sync(); }, { threshold: .25 }).observe(stage);
    /* On narrow screens the step crossing the reading line below the pinned
       diagram is the active one. */
    const reading = new IntersectionObserver(entries => {
      if (!narrow.matches) return;
      entries.forEach(entry => { if (entry.isIntersecting) show(steps.indexOf(entry.target)); });
    }, { rootMargin: "-74% 0px -25% 0px" });
    steps.forEach(li => reading.observe(li));

    narrow.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("motion:change", sync);
    sync();
  }
  $$("[data-walk]").forEach(walkthrough);
})();
