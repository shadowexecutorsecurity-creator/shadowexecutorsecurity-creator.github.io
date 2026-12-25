/* Shadow Christmas add-on. Delete the script tag in January. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const rand = (a, b) => a + Math.random() * (b - a);

  const style = document.createElement("style");
  style.textContent = `
    .xmas-lights{position:fixed;left:0;top:var(--nav-h);width:100%;height:58px;z-index:29;pointer-events:none;overflow:visible}
    .xmas-snow{position:fixed;inset:0;width:100%;height:100%;z-index:25;pointer-events:none}
    .stage{padding-top:calc(var(--nav-h) + 46px)}
    .bulb{cursor:pointer;pointer-events:auto}
    .bulb .glass,.bulb .glow{transition:opacity .25s}
    .bulb.off .glass{opacity:.22}
    .bulb.off .glow{opacity:0}
    .bulb.loose .glass,.bulb.loose .glow{animation:loose 5s steps(1) infinite}
    @keyframes loose{0%,71%,76%,81%{opacity:1}68%,73%,79%{opacity:.2}}
    @media(prefers-reduced-motion:reduce){.bulb.loose *{animation:none!important}}
  `;
  document.head.appendChild(style);

  /* ---------- lights ---------- */
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "xmas-lights");
  svg.setAttribute("aria-hidden", "true");
  document.body.appendChild(svg);

  const colors = ["#e8483f", "#ffb938", "#35a866", "#3f7fe0", "#ffe6b0"];

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  }

  function hang() {
    svg.textContent = "";
    const defs = el("defs", {}, svg);
    colors.forEach((c, i) => {
      const g = el("radialGradient", { id: "xg" + i }, defs);
      el("stop", { offset: "0", "stop-color": c, "stop-opacity": ".45" }, g);
      el("stop", { offset: "1", "stop-color": c, "stop-opacity": "0" }, g);
    });

    const width = document.documentElement.clientWidth;
    const spans = Math.max(2, Math.round(width / 190));
    const step = width / spans;
    const loose = Math.floor(rand(1, spans * 4));
    let n = 0;

    for (let s = 0; s < spans; s++) {
      const x0 = s * step, x1 = x0 + step, sag = rand(22, 36);
      el("path", { d: `M${x0} 2Q${x0 + step / 2} ${sag} ${x1} 2`, fill: "none", stroke: "#2f4a39", "stroke-width": 2 }, svg);
      el("circle", { cx: x0, cy: 2, r: 2.5, fill: "#777" }, svg);

      const count = width < 560 ? 3 : 4;
      for (let b = 0; b < count; b++, n++) {
        const t = (b + 0.5) / count + rand(-0.04, 0.04);
        const x = x0 + step * t;
        const y = 2 * (1 - t) * (1 - t) + 2 * (1 - t) * t * sag + 2 * t * t;
        const c = n % colors.length;
        const g = el("g", {
          class: "bulb" + (n === loose ? " loose" : ""),
          transform: `translate(${x} ${y}) rotate(${rand(-28, 28)})`
        }, svg);
        el("circle", { class: "glow", cy: 13, r: 20, fill: `url(#xg${c})` }, g);
        el("rect", { x: -3.5, y: -1, width: 7, height: 7, rx: 1, fill: "#24382c" }, g);
        el("path", { class: "glass", d: "M-3.5 6C-8 11-5 18 0 23C5 18 8 11 3.5 6Z", fill: colors[c] }, g);
        el("path", { d: "M-2.5 10Q-3.5 13-2 16", fill: "none", stroke: "#fff", "stroke-opacity": ".55", "stroke-linecap": "round" }, g);
        g.addEventListener("click", () => g.classList.toggle("off"));
      }
    }
  }

  /* ---------- snow that piles up ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "xmas-snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let w, h, flakes = [], pile = [];

  function resize() {
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
    pile = new Array(Math.ceil(w / 6) + 1).fill(0);
    flakes = Array.from({ length: Math.min(90, w / 14 | 0) }, () => ({
      x: rand(0, w), y: rand(0, h), r: rand(0.6, 2.2), p: rand(0, 6)
    }));
    hang();
  }

  function fall() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(235,242,255,.7)";
    for (const f of flakes) {
      f.y += 0.25 + f.r * 0.3;
      f.p += 0.012;
      f.x = (f.x + Math.sin(f.p) * 0.35 + w) % w;
      const i = f.x / 6 | 0;
      if (f.y >= h - pile[i]) {
        for (let k = -2; k <= 2; k++) {
          const j = i + k;
          if (j >= 0 && j < pile.length) pile[j] = Math.min(13, pile[j] + 0.35 / (1 + Math.abs(k)));
        }
        f.y = -4;
        f.x = rand(0, w);
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, h);
    pile.forEach((p, i) => ctx.lineTo(i * 6, h - p));
    ctx.lineTo(w, h);
    ctx.fill();
    requestAnimationFrame(fall);
  }

  /* brush the snow away with a finger or mouse */
  addEventListener("pointermove", e => {
    if (e.clientY < h - 30) return;
    const i = e.clientX / 6 | 0;
    for (let k = -4; k <= 4; k++) if (pile[i + k]) pile[i + k] *= 0.6;
  });

  let lastWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastWidth) { h = canvas.height = innerHeight; return; }
    lastWidth = innerWidth;
    resize();
  });

  resize();
  if (!still) fall();
})();
