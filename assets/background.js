(() => {
  const canvas = document.getElementById("ambient-field");
  const context = canvas?.getContext("2d");
  if (!context) return;

  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const fullCircle = 2 * Math.PI;
  const glyphs = "·.:;~+=×o";
  const ripples = [];
  let width = 0;
  let height = 0;
  let clusters = [];
  let motes = [];
  let frame = 0;
  let clock = 0;
  let lastDraw = 0;
  let dark = false;

  function randomSource(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function makeCluster(length, seed) {
    const points = [];
    const random = randomSource(seed);
    const step = 7;
    for (let y = -length * .23; y <= length * .23; y += step) {
      for (let x = -length * .55; x <= length * .49; x += step) {
        const progress = x / length + .55;
        const centroid = length * (.045 * Math.sin(progress * 3.8) - .012);
        const relativeY = (y - centroid) / length;
        const profile = Math.sin(Math.PI * Math.min(1, progress)) ** .55;
        const bodyHeight = .148 * profile * (.11 + .89 * progress);
        const body = Math.abs(relativeY) < bodyHeight;
        const tail =
          Math.hypot((progress - .115 + relativeY * .48) / .125, (relativeY + .072) / .063) < 1 ||
          Math.hypot((progress - .129 - relativeY * .55) / .11, (relativeY - .05) / .058) < 1;
        const fin = progress > .41 && progress < .69 && relativeY > 0 &&
          Math.hypot((progress - .54 - (.17 - relativeY) * .7) / .083, (relativeY - .11) / .082) < 1;
        if ((!body && !tail && !fin) || random() < .15) continue;

        const ridge = Math.abs(Math.sin(24 * progress - 16 * relativeY));
        const density = ridge * .36 + (body ? .39 + .22 * progress : .18);
        const character = Math.floor(Math.min(.99, density * .91 + random() * .25) * glyphs.length);
        points.push({
          x: x + (random() - .5) * 1.8,
          y: y + (random() - .5) * 1.8,
          character: glyphs[character],
          alpha: .34 + density * .66,
        });
      }
    }
    return points;
  }

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.textAlign = "center";
    context.textBaseline = "middle";

    const gutter = Math.max(45, (width - 800) / 2);
    const length = Math.min(305, Math.max(144, gutter * 1.14));
    clusters = [makeCluster(length, 3), makeCluster(length * .87, 17)];
    const random = randomSource(305);
    const count = Math.min(115, Math.floor(width * height / 11000));
    motes = Array.from({ length: count }, () => ({
      x: random() * width,
      y: random() * height,
      speed: 2 + random() * 5,
      phase: random() * fullCircle,
    }));
  }

  function edgeStrength(x) {
    const centralRoom = Math.max(0, (width - 820) / 2);
    const edge = Math.min(x, width - x);
    const gutterFade = Math.max(0, Math.min(1, (centralRoom + 40 - edge) / 105));
    return width < 730 ? .07 + gutterFade * .11 : .065 + gutterFade * (dark ? .28 : .26);
  }

  function drawCluster(points, side, index) {
    const gutter = Math.max(39, (width - 800) / 2);
    const phase = clock * .25 + index * 2.4;
    const narrow = width < 730;
    const centerX = side < 0 ? gutter * .49 : width - gutter * .49;
    const centerY = height * (index === 0 ? .69 : .29);
    const xOffset = narrow ? 15 : Math.min(32, gutter * .13);
    const offsetX = centerX + xOffset * Math.sin(phase);
    const offsetY = centerY + height * .065 * Math.cos(phase);
    const tilt = index === 0 ? -.68 + .13 * Math.sin(phase) : -.52 + .16 * Math.sin(phase);
    const cosine = Math.cos(tilt);
    const sine = Math.sin(tilt);

    context.font = "600 9px ui-monospace, monospace";
    for (const point of points) {
      const across = point.x * side;
      const breathing = 1 + .035 * Math.sin(phase + point.x * .027);
      const along = point.y * breathing;
      const x = offsetX + across * cosine - along * sine;
      const y = offsetY + across * sine + along * cosine;
      context.globalAlpha = edgeStrength(x) * point.alpha;
      context.fillText(point.character, x, y);
    }
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    context.fillStyle = dark ? "#8dc5f1" : "#3b7ca5";
    context.font = "11px ui-monospace, monospace";
    for (const mote of motes) {
      const x = mote.x + 6 * Math.sin(clock * .5 + mote.phase);
      const y = (mote.y - clock * mote.speed % height + height) % height;
      context.globalAlpha = edgeStrength(x) * .57;
      context.fillText(mote.phase < 1 ? "°" : "·", x, y);
    }

    drawCluster(clusters[0], -1, 0);
    drawCluster(clusters[1], 1, 1);

    for (let index = ripples.length - 1; index >= 0; index -= 1) {
      const ripple = ripples[index];
      const age = (clock - ripple.start) / 1.35;
      if (age >= 1) {
        ripples.splice(index, 1);
        continue;
      }
      const radius = 10 + 85 * Math.sqrt(age);
      context.globalAlpha = .25 * (1 - age);
      context.beginPath();
      for (let step = 0; step < 32; step += 1) {
        const angle = step * fullCircle / 32;
        const x = ripple.x + radius * Math.cos(angle);
        const y = ripple.y + radius * .62 * Math.sin(angle);
        context.moveTo(x + .8, y);
        context.arc(x, y, .8, 0, fullCircle);
      }
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function animate(now) {
    if (now - lastDraw >= 1000 / 24) {
      if (lastDraw) clock += Math.min(.1, (now - lastDraw) / 1000);
      lastDraw = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    lastDraw = 0;
    dark = root.dataset.theme === "dark";
    if (document.hidden || !width || !height) return;
    draw();
    if (!reducedMotion.matches) frame = requestAnimationFrame(animate);
  }

  window.addEventListener("resize", () => {
    measure();
    refresh();
  }, { passive: true });
  window.addEventListener("pointerdown", (event) => {
    if (reducedMotion.matches || event.button !== 0 ||
        event.target.closest("a,button,dialog,input,textarea,select,summary")) return;
    if (ripples.length >= 4) ripples.shift();
    ripples.push({ x: event.clientX, y: event.clientY, start: clock });
  }, { passive: true });
  document.addEventListener("visibilitychange", refresh);
  reducedMotion.addEventListener("change", refresh);
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  measure();
  refresh();
})();
