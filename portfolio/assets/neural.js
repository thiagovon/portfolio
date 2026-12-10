// Animated neural-network background: drifting nodes, links between close nodes,
// and "signals" that travel along links and hop to neighbouring nodes.
(function () {
  const canvas = document.getElementById('net');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const opts = Object.assign({ density: 1, alpha: 1 }, window.NET_OPTS || {});
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LINK = 140;
  const mouse = { x: -1e4, y: -1e4 };
  let w = 0, h = 0, nodes = [], pulses = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(140, (w * h) / 11000) * opts.density);
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1 + Math.random() * 1.6,
      glow: 0,
    }));
    pulses = [];
    if (reduceMotion) draw();
  }

  function neighbours(node) {
    return nodes.filter(m => m !== node && Math.hypot(m.x - node.x, m.y - node.y) < LINK);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);

    // links
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > LINK * LINK) continue;
        const o = (1 - Math.sqrt(d2) / LINK) * 0.32 * opts.alpha;
        ctx.strokeStyle = `rgba(94,234,212,${o})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (!reduceMotion && pulses.length < 25 && Math.random() < 0.0008) {
          pulses.push({ a, b, t: 0, hops: 0 });
        }
      }
    }

    // signals travelling along links
    for (const p of pulses) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t;
      const y = p.a.y + (p.b.y - p.a.y) * p.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, `rgba(167,243,208,${0.95 * opts.alpha})`);
      g.addColorStop(1, 'rgba(94,234,212,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // nodes
    for (const p of nodes) {
      const r = p.r + p.glow * 2;
      ctx.fillStyle = `rgba(${203 + p.glow * 40},${213 + p.glow * 30},225,${(0.75 + p.glow * 0.25) * opts.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function update() {
    for (const p of nodes) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d < 120 && d > 0) { p.x += (dx / d) * 0.6; p.y += (dy / d) * 0.6; }
      p.glow *= 0.94;
    }
    const next = [];
    for (const p of pulses) {
      p.t += 0.022;
      if (p.t < 1) { next.push(p); continue; }
      p.b.glow = 1;
      if (p.hops < 4 && Math.random() < 0.7) {
        const options = neighbours(p.b).filter(m => m !== p.a);
        if (options.length) {
          next.push({ a: p.b, b: options[(Math.random() * options.length) | 0], t: 0, hops: p.hops + 1 });
        }
      }
    }
    pulses = next;
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  window.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });

  resize();
  if (!reduceMotion) loop();
})();
