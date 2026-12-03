(() => {
  const doc = document.documentElement;
  
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);

  /* ---- Morphing ink drop ---- */
  const blob = $('#blob'), glow = $('#glow'), shine = $('#shine');
  const drip = $('#drip'), ripple = $('#ripple');
  const N = 14;
  const pts = [];
  function shape(t) {
    const R = 62, pts2 = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;           // 0 = top
      const wob = 1 + 0.07 * Math.sin(a * 2 + t * 1.3) + 0.05 * Math.sin(a * 3 - t * 1.9) + 0.03 * Math.sin(a * 5 + t * 2.7);
      const top = Math.pow(Math.max(0, Math.cos(a)), 6);   // pointed tip
      const r = R * wob;
      const x = Math.sin(a) * r * (1 - 0.35 * top);
      const y = -Math.cos(a) * r - top * 58 * (1 + 0.06 * Math.sin(t * 2.1));
      pts2.push([x, y + 40]);
    }
    return pts2;
  }
  function path(p, scale = 1) {
    const n = p.length; let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
      if (i === 0) d += `M${p1[0] * scale},${p1[1] * scale}`;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0] * scale},${c1[1] * scale} ${c2[0] * scale},${c2[1] * scale} ${p2[0] * scale},${p2[1] * scale}`;
    }
    return d + 'Z';
  }
  let dripT = -1, nextDrip = 2.5;
  function drawDrop(t) {
    const p = shape(t);
    blob.setAttribute('d', path(p));
    glow.setAttribute('d', path(p, 1.05));
    shine.setAttribute('d', path(p.map(q => [q[0] * 0.55 - 14, q[1] * 0.5 + 8]), 0.7));
    if (dripT < 0 && t > nextDrip) dripT = t;
    if (dripT >= 0) {
      const k = (t - dripT) / 1.6;
      if (k < 1) {
        const e = k * k;
        const y = 90 + e * 62;
        drip.setAttribute('cy', y);
        drip.setAttribute('r', 7 - 3 * k);
        drip.setAttribute('opacity', k < .1 ? k * 10 : 1 - Math.max(0, k - .85) * 6);
        const rk = Math.max(0, (k - .9) / .1);
        ripple.setAttribute('rx', 4 + rk * 50 + (k > 1 ? 0 : 0));
        ripple.setAttribute('ry', 1 + rk * 8);
        ripple.setAttribute('opacity', rk > 0 ? 0.8 * (1 - rk) : 0);
      } else {
        const rk = (k - 1) / 0.5;
        drip.setAttribute('opacity', 0);
        if (rk < 1) {
          ripple.setAttribute('rx', 54 + rk * 40);
          ripple.setAttribute('ry', 9 + rk * 5);
          ripple.setAttribute('opacity', 0.5 * (1 - rk));
        } else { ripple.setAttribute('opacity', 0); dripT = -1; nextDrip = t + 3 + Math.random() * 3; }
      }
    }
  }

  /* ---- Ink particles + cursor trail ---- */
  const cv = $('#ink'), cx = cv.getContext('2d');
  let W, H, DPR, parts = [], mouse = { x: -999, y: -999 };
  function size() {
    DPR = innerWidth < 700 ? 1 : Math.min(devicePixelRatio || 1, 2);
    W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR;
    const count = Math.round(Math.min(innerWidth < 700 ? 22 : 70, innerWidth / 14));
    parts = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2 + .6) * DPR,
      vx: (Math.random() - .5) * .15 * DPR, vy: (-Math.random() * .3 - .05) * DPR, p: Math.random() * 6
    }));
  }
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => { mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR; }, { passive: true });
  function drawParts(t) {
    cx.clearRect(0, 0, W, H);
    for (const q of parts) {
      q.x += q.vx + Math.sin(t + q.p) * .15 * DPR; q.y += q.vy;
      const dx = q.x - mouse.x, dy = q.y - mouse.y, d2 = dx * dx + dy * dy, R = 140 * DPR;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 1.6; q.x += dx / d * f; q.y += dy / d * f; }
      if (q.y < -10) { q.y = H + 10; q.x = Math.random() * W; }
      if (q.x < -10) q.x = W + 10; if (q.x > W + 10) q.x = -10;
      cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 7);
      cx.fillStyle = `rgba(150,190,255,${.25 + .25 * Math.sin(t * 1.5 + q.p)})`; cx.fill();
    }
  }

  /* ---- Main loop (paused when tab hidden) ---- */
  let start = performance.now(), running = true;
  function frame(now) {
    if (!running) return;
    const t = (now - start) / 1000;
    drawDrop(t); drawParts(t);
    requestAnimationFrame(frame);
  }
  drawDrop(0);
  if (!reduce) {
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden; if (running) requestAnimationFrame(frame);
    });
  }

  /* ---- Scroll reveal + progress ---- */
  const items = document.querySelectorAll('.reveal, .steps li');
  const showAll = () => items.forEach(el => el.classList.add('in'));
  if ('IntersectionObserver' in window && !reduce) {
    doc.classList.add('js-ready');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    items.forEach((el, i) => { if (el.matches('li')) el.style.transitionDelay = (i % 3) * .1 + 's'; io.observe(el); });
    setTimeout(showAll, 4000); // failsafe: never leave content hidden
  } else showAll();
  const bar = $('.progress');
  function prog() {
    const m = doc.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`;
    doc.style.setProperty('--sy', scrollY);
  }
  addEventListener('scroll', prog, { passive: true }); prog();

  /* ---- Magnetic buttons + card tilt/spotlight ---- */
  if (!reduce && matchMedia('(hover:hover)').matches) {
    document.querySelectorAll('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
    document.querySelectorAll('.tilt').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
        c.style.transform = `perspective(700px) rotateX(${(.5 - y) * 8}deg) rotateY(${(x - .5) * 10}deg) translateY(-4px)`;
      });
      c.addEventListener('pointerleave', () => c.style.transform = '');
    });
  }
})();
