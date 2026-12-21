/* Dr. Wasim Arif showcase. Every number on the page is computed from data.js. */
(() => {
  'use strict';
  const D = window.WA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const KIND = { journal: 'Journal', conference: 'Conference', chapter: 'Book chapter' };
  const pubs = D.pubs;
  const byKind = (k) => pubs.filter((p) => p.kind === k);
  const isHim = /\b(Wasim Arif|W\. Arif)\b/;
  const inr = (n) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : `₹${(n / 1e5).toFixed(n % 1e5 ? 1 : 0)} lakh`);
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  let lenis = null;
  const scrollY = () => window.scrollY || document.documentElement.scrollTop;

  /* =================================================================== intro */
  function intro(done) {
    const box = $('#intro');
    const cv = $('#introCanvas');
    const ctx = cv.getContext('2d');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      box.classList.add('gone');
      done();
      setTimeout(() => box.remove(), 1000);
    };
    $('#introSkip').addEventListener('click', finish);
    if (/[?&]nointro\b/.test(location.search)) { box.remove(); finished = true; done(); return; } // review captures only
    const onKey = (e) => { if (e.key === 'Escape') { removeEventListener('keydown', onKey); finish(); } };
    addEventListener('keydown', onKey);

    const dpr = Math.min(devicePixelRatio || 1, 2);
    const vw = innerWidth, vh = innerHeight;
    cv.width = vw * dpr; cv.height = vh * dpr;
    ctx.scale(dpr, dpr);
    const S = Math.min(vw, vh) * (vw < 700 ? 0.86 : 0.66);
    const ox = (vw - S) / 2, oy = (vh - S) / 2;

    const img = new Image();
    img.onload = () => {
      const art = reversed(img);
      if (RM || !art) still(art ? art.cv : img); else dust(art);
    };
    img.onerror = finish;
    img.src = window.NITS_LOGO || 'media/nits-emblem-640.png';

    // The emblem's inks are rust (170,68,0), navy (0,34,85) and black lettering. On the black screen it
    // shows as a reversed print does: the lettering turns white, the petals keep their rust, and the
    // navy ring is lifted just enough to read. Works for a transparent or a white-backed file.
    function reversed(im) {
      const n = im.naturalWidth || 640;
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, n, n);
      let d;
      try { d = x.getImageData(0, 0, n, n); } catch { return null; }
      const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        const a = ((255 - Math.min(r, g, b)) / 255) * (p[i + 3] / 255); // ink coverage over the white
        if (a < 0.05) { p[i + 3] = 0; continue; }
        const ir = 255 - (255 - r) / a, ib = 255 - (255 - b) / a; // the ink without the white mixed in
        let col;
        if (ir > ib + 60) col = [178, 72, 4];         // rust petals
        else if (ib > ir + 40) col = [24, 66, 148];   // navy ring
        else col = [242, 239, 232];                   // lettering
        p[i] = col[0]; p[i + 1] = col[1]; p[i + 2] = col[2]; p[i + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
      x.putImageData(d, 0, 0);
      return { cv: c, px: p, n };
    }

    // reduced motion: the emblem shows, holds, and fades
    function still(src) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
      ctx.drawImage(src, ox, oy, S, S);
      setTimeout(finish, 1800);
    }

    function dust(art) {
      const ang = Math.random() * Math.PI * 2; // the direction the dust comes from
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const diag = Math.hypot(vw, vh);
      const small = vw < 700;

      // the emblem, sampled into grains that fly in along the wind
      const pts = [];
      const gap = small ? 2.4 : 2.3;          // screen px between grains
      const stepSrc = (gap * art.n) / S;
      for (let sy = 0; sy < art.n; sy += stepSrc) {
        for (let sx = 0; sx < art.n; sx += stepSrc) {
          const i = ((sy | 0) * art.n + (sx | 0)) * 4;
          if (art.px[i + 3] < 110) continue;
          const tx = ox + (sx / art.n) * S + (Math.random() - 0.5) * gap * 0.6;
          const ty = oy + (sy / art.n) * S + (Math.random() - 0.5) * gap * 0.6;
          const proj = ((tx - vw / 2) * dx + (ty - vh / 2) * dy) / diag + 0.5; // 0 = upstream
          const far = diag * (0.7 + Math.random() * 0.6);
          const perp = (Math.random() - 0.5) * diag * 0.55;
          const r = art.px[i], g = art.px[i + 1], b = art.px[i + 2];
          pts.push({
            tx, ty,
            wp: ((tx - vw / 2) * dx + (ty - vh / 2) * dy) / (S * 1.42) + 0.5,
            land: `rgb(${r},${g},${b})`,
            fly: `rgb(${(r + 255 * 1.4) / 2.4 | 0},${(g + 240 * 1.4) / 2.4 | 0},${(b + 215 * 1.4) / 2.4 | 0})`, // lit while airborne
            sx: tx - dx * far - dy * perp,
            sy: ty - dy * far + dx * perp,
            delay: 200 + proj * 1100 + Math.random() * 500,
            dur: 1250 + Math.random() * 650,
            curl: (Math.random() - 0.5) * 240,
            big: Math.random() < 0.1,
            seed: Math.random() * 1000,
          });
        }
      }

      // loose dust that sweeps the whole screen: near motes are bigger, brighter and faster
      const motes = [];
      const mote = (delayMax, slow) => {
        const z = Math.pow(Math.random(), 1.8);
        const along = -(diag / 2 + 20 + Math.random() * diag * 0.5);
        const perp = (Math.random() - 0.5) * diag * 1.05;
        const tint = Math.random();
        return {
          x0: vw / 2 + dx * along - dy * perp, y0: vh / 2 + dy * along + dx * perp,
          v: diag * (slow ? 0.07 + z * 0.08 : 0.42 + z * 0.95),
          s: (small ? 1 : 1.2) + z * (small ? 2.4 : 3.4),
          a: 0.45 + z * 0.55,
          col: tint < 0.62 ? '255,240,214' : tint < 0.9 ? '242,210,127' : '214,112,52',
          wob: 6 + Math.random() * 22, wf: 1.5 + Math.random() * 3, seed: Math.random() * 7,
          delay: Math.random() * delayMax,
        };
      };
      for (let i = 0; i < (small ? 650 : 1700); i++) motes.push(mote(1500, false));
      const drift = [];
      for (let i = 0; i < (small ? 60 : 140); i++) { const m = mote(0, true); m.x0 += dx * Math.random() * diag; m.y0 += dy * Math.random() * diag; drift.push(m); }

      const settle = Math.max(...pts.map((p) => p.delay + p.dur));
      const HOLD = 3000, FADE = 1300;
      const layer = document.createElement('canvas');
      layer.width = vw; layer.height = vh;
      const lx = layer.getContext('2d');
      const glow = document.createElement('canvas');
      glow.width = Math.ceil(vw / 4); glow.height = Math.ceil(vh / 4);
      const gx = glow.getContext('2d');
      // a soft halo for the finished emblem, made once
      const halo = document.createElement('canvas');
      halo.width = halo.height = 256;
      const hx = halo.getContext('2d');
      hx.filter = 'blur(10px)'; hx.drawImage(art.cv, 24, 24, 208, 208); hx.filter = 'none';
      // the sharp emblem is wiped in along the wind, through a soft edge, as the grains under it clear
      const wipe = document.createElement('canvas');
      wipe.width = wipe.height = Math.ceil(S * dpr);
      const wx = wipe.getContext('2d');
      const REVEAL = 1100;
      const cover = (R, wp) => clamp((R * 1.4 - wp) / 0.4, 0, 1); // how far the print has replaced the dust at wp
      const t0 = performance.now();

      const drawMote = (m, t, life) => {
        const u = (t - m.delay) / 1000;
        if (u < 0) return;
        const k = m.v * u;
        const w = Math.sin(u * m.wf + m.seed) * m.wob;
        const x = m.x0 + dx * k - dy * w, y = m.y0 + dy * k + dx * w;
        if (x < -10 || y < -10 || x > vw + 10 || y > vh + 10) return;
        lx.globalAlpha = m.a * life;
        lx.fillStyle = `rgb(${m.col})`;
        lx.fillRect(x, y, m.s, m.s);
      };

      const frame = (now) => {
        if (!box.isConnected) return;
        const t = now - t0;
        const fadeT = clamp((t - settle - HOLD) / FADE, 0, 1);
        const R = ease(clamp((t - settle + 300) / REVEAL, 0, 1));
        const artVis = 1 - clamp(fadeT * 2.2, 0, 1);

        // short trails: the last frames fade instead of clearing
        lx.globalCompositeOperation = 'destination-out';
        lx.globalAlpha = 1; lx.fillStyle = 'rgba(0,0,0,0.42)';
        lx.fillRect(0, 0, vw, vh);
        lx.globalCompositeOperation = 'source-over';

        for (const m of motes) drawMote(m, t, 1);
        if (t > 1200) for (const m of drift) drawMote(m, t - 1200, clamp((t - 1200) / 800, 0, 1) * (1 - fadeT));

        for (const p of pts) {
          const u = clamp((t - p.delay) / p.dur, 0, 1);
          if (u <= 0) continue;
          const e = ease(u);
          const sw = Math.sin(u * Math.PI) * p.curl * (1 - u);
          let x = p.sx + (p.tx - p.sx) * e - dy * sw;
          let y = p.sy + (p.ty - p.sy) * e + dx * sw;
          let a, size;
          if (u < 1) {
            a = 0.55 + 0.45 * u;
            size = (p.big ? 3.4 : 2.5) - u * 0.8;
            lx.fillStyle = u < 0.85 ? p.fly : p.land;
          } else {
            a = 0.95 * (1 - cover(R, p.wp));            // the print takes over, the grain clears
            if (fadeT > 0) a = Math.max(a, 0.95 * clamp(fadeT * 5, 0, 1)); // the print turns back to dust
            if (a < 0.01) continue;
            size = p.big ? 2 : 1.6;
            lx.fillStyle = p.land;
          }
          if (fadeT > 0) {
            // the grains blow on downwind and come apart
            const f = fadeT * fadeT;
            const go = f * diag * (0.35 + (p.seed % 1) * 0.5);
            const lift = Math.sin(p.seed) * f * 60;
            x += dx * go - dy * lift; y += dy * go + dx * lift;
            a *= 1 - fadeT;
          }
          lx.globalAlpha = a;
          lx.fillRect(x, y, size, size);
        }
        lx.globalAlpha = 1;

        // compose: black, the emblem's halo and print, the dust's bloom, the dust
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
        if (R > 0 && artVis > 0) {
          const W = wipe.width, L = W * 0.71;
          wx.globalCompositeOperation = 'source-over';
          wx.clearRect(0, 0, W, W);
          wx.drawImage(art.cv, 0, 0, W, W);
          wx.globalCompositeOperation = 'destination-in';
          const g = wx.createLinearGradient(W / 2 - dx * L, W / 2 - dy * L, W / 2 + dx * L, W / 2 + dy * L);
          for (const q of [0, clamp(R * 1.4 - 0.4, 0, 1), clamp(R * 1.4, 0, 1), 1]) g.addColorStop(q, `rgba(0,0,0,${cover(R, q)})`);
          wx.fillStyle = g; wx.fillRect(0, 0, W, W);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.28 * R * artVis;
          ctx.drawImage(halo, ox - S * 0.11, oy - S * 0.11, S * 1.22, S * 1.22);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = artVis;
          ctx.drawImage(wipe, ox, oy, S, S);
        }
        gx.clearRect(0, 0, glow.width, glow.height);
        gx.drawImage(layer, 0, 0, glow.width, glow.height);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.75 - 0.6 * R * (1 - fadeT); ctx.filter = 'blur(5px)';
        ctx.drawImage(glow, 0, 0, vw, vh);
        ctx.filter = 'none';
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.drawImage(layer, 0, 0);

        if (t > settle + HOLD + FADE * 0.45) finish();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  }

  /* =================================================================== probe tip: stands in for the mouse arrow */
  function probe() {
    if (!FINE) return;
    const tip = document.createElement('div');
    tip.id = 'probe'; tip.setAttribute('aria-hidden', 'true');
    document.body.append(tip);
    const root = document.documentElement;
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      root.classList.add('probe-on'); // the arrow goes only once the tip has a position
      tip.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }, { passive: true });
    // pointerover also fires when the page scrolls under a still mouse
    addEventListener('pointerover', (e) => {
      tip.classList.toggle('on-link', !!e.target.closest('a, button, select, label, .pad'));
      tip.classList.toggle('on-text', e.target.matches('input'));
    }, { passive: true });
    root.addEventListener('mouseleave', () => root.classList.remove('probe-on'));
  }

  /* =================================================================== ground dust and cursor trace */
  function ground() {
    const cv = $('#dust');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let vw, vh;
    const size = () => { vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const motes = Array.from({ length: vw < 700 ? 40 : 90 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00012 + 0.00003, a: Math.random() * 0.4 + 0.08, w: Math.random() * 6 }));
    const trail = [];
    if (FINE && !RM) addEventListener('pointermove', (e) => { trail.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (trail.length > 40) trail.shift(); });
    let last = 0, sy0 = scrollY();
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = Math.min(50, now - last); last = now;
      const sy = scrollY(), ds = sy - sy0; sy0 = sy;
      ctx.clearRect(0, 0, vw, vh);
      for (const m of motes) {
        if (!RM) { m.y -= m.v * dt + ds * 0.00012 * m.s; m.x += Math.sin(now * 0.0003 + m.w) * 0.00004 * dt; }
        if (m.y < -0.02) m.y = 1.02; if (m.y > 1.02) m.y = -0.02;
        ctx.fillStyle = `rgba(232,200,128,${m.a})`;
        ctx.beginPath(); ctx.arc(m.x * vw, m.y * vh, m.s, 0, 7); ctx.fill();
      }
      // the probe trace: a scope line behind the pointer that decays in 700 ms
      while (trail.length && now - trail[0].t > 700) trail.shift();
      if (trail.length > 2) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const a = 1 - (now - trail[i].t) / 700;
          ctx.strokeStyle = `rgba(242,210,127,${a * 0.55})`;
          ctx.lineWidth = 1.6 * a + 0.2;
          ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
        }
      }
    };
    requestAnimationFrame(loop);
  }

  /* =================================================================== hero spiral (canvas) */
  function heroSpiral() {
    const cv = $('#heroSpiral');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w, h, R;
    const size = () => {
      const r = cv.getBoundingClientRect();
      w = r.width; h = r.height; R = Math.min(w, h) * 0.46;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size(); addEventListener('resize', size);
    let mx = -1e4, my = -1e4;
    addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    const TURNS = 4.25, th0 = Math.PI * 0.9, th1 = th0 + TURNS * 2 * Math.PI;
    const b = () => R / (th1 + Math.PI / 2);
    const rings = [];
    let lastRing = 0;
    const arm = (k, rot) => {
      const B = b();
      ctx.beginPath();
      for (let th = th0; th <= th1; th += 0.04) { const r = B * th, a = th + k * Math.PI + rot; ctx.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); }
      for (let th = th1; th >= th0; th -= 0.04) { const r = B * (th + Math.PI / 2), a = th + k * Math.PI + rot; ctx.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)); }
      ctx.closePath();
    };
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (document.hidden || scrollY() > innerHeight * 1.2) return;
      ctx.clearRect(0, 0, w, h);
      const rot = RM ? 0 : now * 0.00012 + scrollY() * 0.0025;
      const near = clamp(1 - Math.hypot(mx - w / 2, my - h / 2) / (R * 1.3), 0, 1);
      // radiated wavefronts
      if (!RM && now - lastRing > 1500 - near * 900) { rings.push(now); lastRing = now; }
      while (rings.length && now - rings[0] > 3200) rings.shift();
      for (const t of rings) {
        const u = (now - t) / 3200;
        ctx.strokeStyle = `rgba(212,169,79,${(1 - u) * 0.28})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(w / 2, h / 2, R * (0.15 + u * 1.05), 0, 7); ctx.stroke();
      }
      const gGold = ctx.createLinearGradient(w / 2 - R, h / 2 - R, w / 2 + R, h / 2 + R);
      gGold.addColorStop(0, '#f2d27f'); gGold.addColorStop(0.5, '#b88a35'); gGold.addColorStop(1, '#e9c370');
      const gTin = ctx.createLinearGradient(w / 2 + R, h / 2 - R, w / 2 - R, h / 2 + R);
      gTin.addColorStop(0, '#e8ebef'); gTin.addColorStop(0.55, '#7f838a'); gTin.addColorStop(1, '#c9cdd2');
      arm(0, rot); ctx.fillStyle = gGold; ctx.globalAlpha = 0.92; ctx.fill();
      arm(1, rot); ctx.fillStyle = gTin; ctx.globalAlpha = 0.55 + near * 0.3; ctx.fill();
      ctx.globalAlpha = 1;
      // the pointer heats the copper under it
      if (mx > -1000) {
        ctx.save(); ctx.globalCompositeOperation = 'source-atop';
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, R * 0.45);
        g.addColorStop(0, 'rgba(255,120,80,0.75)'); g.addColorStop(1, 'rgba(255,120,80,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
      }
      // feed point
      const pulse = RM ? 0.6 : 0.5 + 0.5 * Math.sin(now * 0.006);
      ctx.fillStyle = '#0b0b0a'; ctx.beginPath(); ctx.arc(w / 2, h / 2, R * 0.07, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,74,46,${0.55 + pulse * 0.45})`; ctx.beginPath(); ctx.arc(w / 2, h / 2, R * 0.025 + pulse * 2, 0, 7); ctx.fill();
    };
    requestAnimationFrame(loop);
  }

  /* =================================================================== small builders */
  function heroFacts() {
    const phd = D.students.phd.length;
    const first = Math.min(...pubs.map((p) => p.year));
    $('#heroFacts').innerHTML = [
      `<b>${pubs.length}</b> papers since ${first}`,
      `<b>${phd}</b> doctoral scholars`,
      `<b>${D.projects.length}</b> funded projects`,
      `h-index <b>${D.profile.citations.h}</b>`,
    ].map((s) => `<li>${s}</li>`).join('');
  }

  function rail() {
    const P = D.profile;
    const items = [
      [P.education[2].year, 'BE, Electronics and Communication', 'Burdwan University, First Class First'],
      [P.education[1].year, 'ME', P.education[1].institution],
      [2010, 'Assistant Professor', 'NIT Silchar, from 10 May'],
      [P.education[0].year, 'PhD', P.education[0].institution],
      [2018, 'Assistant Professor, AGP 8000', 'NIT Silchar, from 31 May'],
      [2022, 'Associate Professor', 'NIT Silchar, from 5 July'],
    ];
    $('#rail').innerHTML = items.map(([y, w, p]) => `<li><span class="yr">${y}</span><span class="what">${esc(w)}</span><span class="where">${esc(p)}</span></li>`).join('');
    $('#talks').textContent = P.talks.map((t) => `${t.where} (${t.what.replace('Invited talk, ', '')})`).join('; ');
  }

  /* =================================================================== waterfall */
  const TOPICS = [
    ['RIS and ISAC', /\bris\b|ris-|isac|reflecting surface/],
    ['Antennas and microwave', /antenna|metasurface|\bamc\b|\bebg\b|microwave|absorb|rectenna/],
    ['Energy harvesting', /energy harvesting|\beh\b|eh-|swipt|wireless powered|energy-borrowing|i2er|ebi2|\bwpc\b/],
    ['Cognitive radio', /cognitive|spectrum handoff|spectrum sensing|secondary user|channel selection|spectrum hole|multitaper|dynamic spectrum|handoff/],
    ['UAV and disaster networks', /\buav|disaster|emergency|drone/],
    ['Networks and optimisation', /network slicing|resource allocation|heterogeneous network|cell planning|routing|datacenter|congestion|noma|metaheuristic|dragonfly|differential evolution|optimization algorithm|manet|ad hoc|v2v|trdma|mimobc|osdma|tor hidden|topology|bbr|fronthaul/],
    ['Imaging and learning', /mammograph|image|mass classification|sign language|accent|cancer|gesture/],
    ['Devices and embedded', /transistor|\badc\b|iot|e-health|robotic|security system|ahrs/],
  ];
  const topicOf = (p) => {
    const s = (p.title + ' ' + p.venue).toLowerCase();
    const i = TOPICS.findIndex(([, re]) => re.test(s));
    return i < 0 ? TOPICS.length - 1 : i;
  };

  function waterfall() {
    const box = $('#wf');
    const years = [...new Set(pubs.map((p) => p.year))].sort((a, b) => b - a);
    const cells = {};
    pubs.forEach((p) => { const k = `${p.year}|${topicOf(p)}`; (cells[k] = cells[k] || []).push(p); });
    const max = Math.max(...Object.values(cells).map((c) => c.length));
    $('#wfMax').textContent = max;
    box.style.setProperty('--cols', TOPICS.length);
    const color = (n) => {
      if (!n) return '#15140f';
      const u = n / max;
      const stops = [[21, 20, 15], [111, 90, 44], [212, 169, 79], [242, 210, 127], [255, 246, 220]];
      const f = u * (stops.length - 1), i = Math.floor(f), r = f - i;
      const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
      return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * r)).join(',')})`;
    };
    let html = '<div></div>' + TOPICS.map(([n]) => `<div class="colhead" role="columnheader">${esc(n)}</div>`).join('');
    years.forEach((y, ri) => {
      html += `<div class="yr" role="rowheader">${y}</div>`;
      TOPICS.forEach(([name], ti) => {
        const list = cells[`${y}|${ti}`] || [];
        const n = list.length;
        const st = `background:${color(n)};transition-delay:${(ri * 0.07).toFixed(2)}s`;
        html += n
          ? `<button class="cell" data-n="${n}" data-k="${y}|${ti}" style="${st}" aria-label="${y}, ${esc(name)}: ${n} paper${n > 1 ? 's' : ''}"></button>`
          : `<div class="cell" data-n="0" style="${st}"></div>`;
      });
    });
    box.innerHTML = html;
    const read = $('#wfReadout');
    const show = (btn) => {
      $$('.cell.on', box).forEach((c) => c.classList.remove('on'));
      btn.classList.add('on');
      const [y, ti] = btn.dataset.k.split('|');
      const list = cells[btn.dataset.k];
      read.innerHTML = `<h3>${y} · ${esc(TOPICS[ti][0])} · ${list.length} paper${list.length > 1 ? 's' : ''}</h3><ul>${list.map((p) => `<li><span>${KIND[p.kind]}</span>${esc(p.title)}</li>`).join('')}</ul>`;
    };
    box.addEventListener('pointerover', (e) => { const b = e.target.closest('button.cell'); if (b) show(b); });
    box.addEventListener('focusin', (e) => { const b = e.target.closest('button.cell'); if (b) show(b); });
    box.addEventListener('click', (e) => { const b = e.target.closest('button.cell'); if (b) show(b); });
    // open on the busiest early cell so the readout is never empty
    const early = Object.entries(cells).filter(([k]) => +k.split('|')[0] <= 2019).sort((a, b) => b[1].length - a[1].length)[0];
    if (early) show(box.querySelector(`[data-k="${early[0]}"]`));
    new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { box.classList.add('swept'); o.disconnect(); } }), { threshold: 0.25 }).observe(box);
  }

  /* =================================================================== spiral of papers (pinned) */
  function spiral() {
    const svg = $('#spiralSvg');
    const Y0 = Math.min(...pubs.map((p) => p.year)), Y1 = Math.max(...pubs.map((p) => p.year)) + 1;
    const th0 = Math.PI, th1 = Math.PI * 7.5;
    const B = 430 / (th1 + Math.PI / 2);
    const thOf = (t) => th0 + ((t - Y0) / (Y1 - Y0)) * (th1 - th0);
    const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    $('#spTotal').textContent = pubs.length;

    const armPath = (k) => {
      let d = '';
      for (let th = th0 - 0.6; th <= th1; th += 0.03) { const [x, y] = pt(B * th, th + k * Math.PI); d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
      for (let th = th1; th >= th0 - 0.6; th -= 0.03) { const [x, y] = pt(B * (th + Math.PI / 2), th + k * Math.PI); d += 'L' + x.toFixed(1) + ' ' + y.toFixed(1); }
      return d + 'Z';
    };

    // the arms carry their items in time order
    const arms = [pubs.filter((p) => p.kind !== 'conference'), byKind('conference')];
    const items = [];
    arms.forEach((list, k) => {
      const years = {};
      list.forEach((p) => (years[p.year] = years[p.year] || []).push(p));
      Object.entries(years).forEach(([y, ps]) => {
        ps.sort((a, b) => (a.kind === 'chapter') - (b.kind === 'chapter'));
        ps.forEach((p, i) => {
          const t = +y + (i + 0.5) / ps.length;
          const th = thOf(t);
          const [x, yy] = pt(B * (th + Math.PI / 4), th + k * Math.PI);
          items.push({ p, t, x, y: yy, k });
        });
      });
    });

    let html = `<defs>
      <linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d27f"/><stop offset="0.45" stop-color="#a67c2e"/><stop offset="0.7" stop-color="#e2bc66"/><stop offset="1" stop-color="#8a6a2c"/></linearGradient>
      <linearGradient id="tMetal" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dce0"/><stop offset="0.5" stop-color="#6f7379"/><stop offset="1" stop-color="#b9bdc3"/></linearGradient>
      <radialGradient id="probeGlow"><stop offset="0" stop-color="#ff4a2e" stop-opacity="0.9"/><stop offset="1" stop-color="#ff4a2e" stop-opacity="0"/></radialGradient>
    </defs><g id="spRot">`;
    html += `<path class="arm" d="${armPath(0)}" opacity="0.32"/><path class="arm tin" d="${armPath(1)}" opacity="0.3"/>`;
    html += `<path id="armLit0" class="arm" d="${armPath(0)}"/><path id="armLit1" class="arm tin" d="${armPath(1)}"/>`;
    // year marks in the gap outside the gold arm
    for (let y = Y0; y < Y1; y++) {
      const th = thOf(y + 0.5);
      const [x, yy] = pt(B * (th + Math.PI * 0.75) + 2, th);
      html += `<text class="yrtick" data-y="${y}" x="${x.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">’${String(y).slice(2)}</text>`;
    }
    items.forEach((it, i) => {
      const sq = it.p.kind === 'chapter';
      const cls = `pad ${it.k ? 'tin' : ''}`;
      const shape = sq ? `<rect class="ring" x="${(it.x - 7).toFixed(1)}" y="${(it.y - 7).toFixed(1)}" width="14" height="14" rx="2"/>` : `<circle class="ring" cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="7.5"/>`;
      const label = `${KIND[it.p.kind]}, ${it.p.year}: ${it.p.title}`;
      html += it.p.link
        ? `<a class="${cls}" data-i="${i}" href="${esc(it.p.link)}" target="_blank" rel="noopener" tabindex="-1" aria-label="${esc(label)}">${shape}</a>`
        : `<g class="${cls}" data-i="${i}" role="img" aria-label="${esc(label)}">${shape}</g>`;
    });
    html += `<g id="probes"><circle r="26" fill="url(#probeGlow)"/><circle r="5" fill="#ff4a2e"/></g><g id="probes2"><circle r="26" fill="url(#probeGlow)"/><circle r="5" fill="#ff4a2e"/></g>`;
    html += `</g><circle r="16" fill="#0b0b0a" stroke="#d4a94f" stroke-width="2"/><circle r="5" fill="#ff4a2e"/>`;
    svg.innerHTML = html;

    // clip the bright arms to the part already wound
    const clip = document.createElementNS(SVGNS, 'clipPath');
    clip.id = 'woundClip';
    const clipPath = document.createElementNS(SVGNS, 'path');
    clip.appendChild(clipPath);
    svg.querySelector('defs').appendChild(clip);
    $('#armLit0').setAttribute('clip-path', 'url(#woundClip)');
    $('#armLit1').setAttribute('clip-path', 'url(#woundClip)');
    const wedge = (thEnd) => {
      // everything inside the spiral front at angle thEnd, as a filled sweep
      let d = 'M0 0';
      for (let th = th0 - 0.6; th <= thEnd; th += 0.05) { const r = B * (th + Math.PI * 1.55); const [x, y] = pt(r, th); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
      return d + 'Z';
    };

    const pads = $$('.pad', svg);
    const ticks = $$('.yrtick', svg);
    const sec = $('#spiral');
    const yearBig = $('#yearBig'), yearSum = $('#yearSum'), yearList = $('#yearList');
    const rotG = $('#spRot'), pr1 = $('#probes'), pr2 = $('#probes2');
    let lastYear = -1, lastT = -1;

    const listYear = (y) => {
      const RANK = { journal: 0, conference: 1, chapter: 2 };
      const ps = pubs.filter((p) => p.year === y).sort((a, b) => RANK[a.kind] - RANK[b.kind]);
      const n = (k) => ps.filter((p) => p.kind === k).length;
      const parts = [['journal', 'journal article'], ['conference', 'conference paper'], ['chapter', 'book chapter']]
        .filter(([k]) => n(k)).map(([k, w]) => `${n(k)} ${w}${n(k) > 1 ? 's' : ''}`);
      yearSum.textContent = parts.join(' · ');
      yearList.innerHTML = ps.map((p) => {
        const k = p.kind === 'conference' ? 'c' : p.kind === 'chapter' ? 'b' : '';
        const inner = `<span class="k ${k}"></span>${esc(p.title)}<small>${esc(p.venue)}</small>`;
        return `<li>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${inner}</a>` : inner}</li>`;
      }).join('');
    };

    const update = () => {
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - innerHeight;
      const p = clamp(-r.top / span, 0, 1);
      const t = Y0 + 0.5 + p * (Y1 - Y0 - 0.51);
      if (Math.abs(t - lastT) < 0.002) return;
      lastT = t;
      const deg = RM ? 0 : -p * 160;
      rotG.setAttribute('transform', `rotate(${deg.toFixed(2)})`);
      // year marks turn back against the spiral so they stay upright
      ticks.forEach((tk) => tk.setAttribute('transform', `rotate(${(-deg).toFixed(2)} ${tk.getAttribute('x')} ${tk.getAttribute('y')})`));
      clipPath.setAttribute('d', wedge(thOf(t)));
      const th = thOf(t);
      const [a1, b1] = pt(B * (th + Math.PI / 4), th), [a2, b2] = pt(B * (th + Math.PI / 4), th + Math.PI);
      pr1.setAttribute('transform', `translate(${a1.toFixed(1)} ${b1.toFixed(1)})`);
      pr2.setAttribute('transform', `translate(${a2.toFixed(1)} ${b2.toFixed(1)})`);
      const y = Math.floor(t);
      items.forEach((it, i) => { pads[i].classList.toggle('lit', it.t <= t); pads[i].classList.toggle('now', it.p.year === y && it.t <= t + 1); });
      ticks.forEach((tk) => tk.classList.toggle('lit', +tk.dataset.y <= y));
      if (y !== lastYear) { lastYear = y; yearBig.textContent = y; listYear(y); }
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();

    // citation on hover
    const tip = $('#tip');
    const showTip = (el) => {
      const it = items[+el.dataset.i]; if (!it) return;
      const p = it.p;
      tip.innerHTML = `<b>${esc(p.title)}</b><span>${esc(p.venue)}, ${p.year}</span><span>${esc(shortAuthors(p.authors))}</span><em>${p.link ? 'Click to open the paper' : KIND[p.kind]}</em>`;
      const b = el.getBoundingClientRect();
      const tw = 360;
      let x = b.right + 14, y = b.top - 10;
      if (x + tw > innerWidth - 12) x = b.left - tw - 14;
      tip.style.left = clamp(x, 12, innerWidth - tw - 12) + 'px';
      tip.style.top = clamp(y, 70, innerHeight - 160) + 'px';
      tip.classList.add('on');
    };
    svg.addEventListener('pointerover', (e) => { const el = e.target.closest('.pad'); if (el) showTip(el); });
    svg.addEventListener('pointerout', (e) => { if (e.target.closest('.pad')) tip.classList.remove('on'); });
    svg.addEventListener('focusin', (e) => { const el = e.target.closest('.pad'); if (el) showTip(el); });
    svg.addEventListener('focusout', () => tip.classList.remove('on'));
  }

  function shortAuthors(a) {
    const list = a.split(/,\s*|;\s*| and /).filter(Boolean);
    return list.length > 4 ? list.slice(0, 3).join(', ') + ` and ${list.length - 3} more` : list.join(', ');
  }

  /* =================================================================== paper index */
  function papers() {
    const state = { kind: 'all', q: '', year: 'all' };
    const seg = $('#kindSeg');
    const kinds = [['all', 'All', pubs.length], ['journal', 'Journals', byKind('journal').length], ['conference', 'Conferences', byKind('conference').length], ['chapter', 'Book chapters', byKind('chapter').length]];
    seg.innerHTML = kinds.map(([k, l, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'all'}">${l}<span>${n}</span></button>`).join('');
    const years = [...new Set(pubs.map((p) => p.year))].sort((a, b) => b - a);
    $('#yearSel').innerHTML = `<option value="all">All years</option>` + years.map((y) => `<option value="${y}">${y}</option>`).join('');
    const box = $('#plist');
    const render = () => {
      const q = state.q.trim().toLowerCase();
      const list = pubs.filter((p) => (state.kind === 'all' || p.kind === state.kind) && (state.year === 'all' || p.year === +state.year) &&
        (!q || (p.title + ' ' + p.authors + ' ' + p.details).toLowerCase().includes(q)));
      $('#count').textContent = `${list.length} of ${pubs.length}`;
      if (!list.length) {
        $('#count').textContent = `0 of ${pubs.length}`;
        box.innerHTML = `<p class="empty">None of my papers matches “${esc(state.q)}” with these filters. <button type="button" id="clearQ">Clear the search and filters</button> and I show all ${pubs.length} again.</p>`;
        $('#clearQ').onclick = () => { state.kind = 'all'; state.q = ''; state.year = 'all'; $('#q').value = ''; $('#yearSel').value = 'all'; $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === 'all')); render(); };
        return;
      }
      // unfiltered, the index opens on the newest papers and keeps the rest one click away
      const filtered = state.kind !== 'all' || state.year !== 'all' || q;
      const shown = filtered || state.all ? list : list.slice(0, FIRST);
      $('#count').textContent = `Showing ${shown.length} of ${pubs.length}`;
      const groups = {};
      shown.forEach((p) => (groups[p.year] = groups[p.year] || []).push(p));
      box.innerHTML = Object.keys(groups).sort((a, b) => b - a).map((y) => `<div class="pyear"><h3>${y}</h3><ol>${groups[y].map(paperRow).join('')}</ol></div>`).join('') +
        (shown.length < list.length ? `<button type="button" class="btn btn-line more-btn" id="allPapers">Show the other ${list.length - shown.length} papers, back to ${Math.min(...list.map((p) => p.year))}</button>` : '');
      const more = $('#allPapers');
      if (more) more.onclick = () => { state.all = true; render(); lenis && lenis.resize && lenis.resize(); };
    };
    const FIRST = 24;
    const paperRow = (p) => {
      const t = p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title);
      const authors = esc(p.authors).replace(isHim, '<mark>$1</mark>');
      const tags = [`<span class="tag k ${p.kind === 'conference' ? 'c' : ''}">${KIND[p.kind]}</span>`];
      if (p.index) tags.push(`<span class="tag">${esc(p.index)}</span>`);
      if (p.impact) tags.push(`<span class="tag">IF ${esc(p.impact)}</span>`);
      if (p.quartile) tags.push(`<span class="tag ${p.quartile === 'Q1' ? 'q1' : ''}">${esc(p.quartile)}</span>`);
      return `<li class="paper"><div class="t">${t}</div><div class="a">${authors}</div><div class="v">${esc(p.details)}</div><div class="tags">${tags.join('')}</div></li>`;
    };
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      state.kind = b.dataset.k;
      $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', x === b));
      render();
    });
    let timer;
    $('#q').addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => { state.q = e.target.value; render(); }, 120); });
    $('#yearSel').addEventListener('change', (e) => { state.year = e.target.value; render(); });
    render();
  }

  /* =================================================================== scope */
  function scope() {
    const C = D.profile.citations;
    $('#citeHead').textContent = C.total.toLocaleString('en-IN');
    const ys = Object.keys(C.perYear).map(Number);
    const vals = ys.map((y) => C.perYear[y]);
    const W = 800, H = 380, L = 40, Rm = 20, T = 20, Bm = 44;
    const top = Math.ceil(Math.max(...vals) / 50) * 50;
    const X = (i) => L + (i / (ys.length - 1)) * (W - L - Rm);
    const Y = (v) => T + (1 - v / top) * (H - T - Bm);
    let g = '<defs><filter id="bloom" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<linearGradient id="scopeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4a94f" stop-opacity="0.28"/><stop offset="1" stop-color="#d4a94f" stop-opacity="0"/></linearGradient></defs><g class="grid">';
    for (let i = 0; i <= 10; i++) { const x = L + (i / 10) * (W - L - Rm); g += `<line x1="${x}" y1="${T}" x2="${x}" y2="${H - Bm}" class="${i === 0 ? 'axis' : ''}"/>`; }
    for (let i = 0; i <= 5; i++) { const y = T + (i / 5) * (H - T - Bm); g += `<line x1="${L}" y1="${y}" x2="${W - Rm}" y2="${y}" class="${i === 5 ? 'axis' : ''}"/>`; g += `<text class="xl" x="${L - 8}" y="${y + 4}" style="text-anchor:end">${Math.round(top * (1 - i / 5))}</text>`; }
    g += '</g>';
    const d = vals.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    g += `<path class="area" d="${d}L${X(ys.length - 1)} ${H - Bm}L${X(0)} ${H - Bm}Z"/><path class="trace" id="trace" d="${d}"/>`;
    g += vals.map((v, i) => `<circle class="pt" cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4.5"/>`).join('');
    g += ys.map((y, i) => `<text class="xl" x="${X(i).toFixed(1)}" y="${H - Bm + 24}">${y}</text>`).join('');
    g += `<g class="cursor" id="cur" style="opacity:0"><line y1="${T}" y2="${H - Bm}"/><text y="${T + 16}"></text></g>`;
    const svg = $('#scope');
    svg.innerHTML = g;
    const trace = $('#trace');
    const len = trace.getTotalLength();
    if (!RM) {
      trace.style.strokeDasharray = len; trace.style.strokeDashoffset = len;
      new IntersectionObserver((es, o) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        trace.style.transition = 'stroke-dashoffset 2.2s cubic-bezier(0.16,1,0.3,1)'; trace.style.strokeDashoffset = 0; o.disconnect();
      }), { threshold: 0.4 }).observe(svg);
    }
    const cur = $('#cur');
    const place = (i, note = '') => {
      cur.style.opacity = 1;
      $('line', cur).setAttribute('x1', X(i)); $('line', cur).setAttribute('x2', X(i));
      const tx = $('text', cur);
      tx.setAttribute('x', X(i) + (i > ys.length - 3 ? -10 : 10)); tx.style.textAnchor = i > ys.length - 3 ? 'end' : 'start';
      tx.textContent = `${ys[i]} · ${vals[i]} citations${note}${ys[i] === new Date().getFullYear() ? ', year so far' : ''}`;
      $('#scopeRead').textContent = tx.textContent;
    };
    const move = (cx) => {
      const r = svg.getBoundingClientRect();
      const x = ((cx - r.left) / r.width) * W;
      place(clamp(Math.round(((x - L) / (W - L - Rm)) * (ys.length - 1)), 0, ys.length - 1));
    };
    const hide = () => (cur.style.opacity = 0);
    svg.addEventListener('pointermove', (e) => move(e.clientX));
    $('#meas').innerHTML = '<thead><tr><td></td><th scope="col">All years</th><th scope="col">Since 2021</th></tr></thead><tbody>' + [
      ['Citations', C.total, C.since2021], ['h-index', C.h, C.h2021], ['i10-index', C.i10, C.i10_2021],
    ].map(([t, a, b]) => `<tr><th scope="row">${t}</th><td>${a.toLocaleString('en-IN')}</td><td>${b.toLocaleString('en-IN')}</td></tr>`).join('') + '</tbody>';
    // the cursor rests on the best year until the pointer moves it
    const peak = vals.indexOf(Math.max(...vals));
    svg.removeEventListener('pointerleave', hide);
    svg.addEventListener('pointerleave', () => place(peak, ' (best year)'));
    place(peak, ' (best year)');
  }

  /* =================================================================== projects on carrier tape (pinned, sideways) */
  function projects() {
    const P = [...D.projects].sort((a, b) => new Date(a.from) - new Date(b.from));
    const total = P.reduce((s, p) => s + p.budget, 0);
    const mine = (p) => (p.pi || []).some((x) => /Wasim Arif/.test(x));
    const asPI = P.filter(mine).length;
    $('#projTotal').textContent = inr(total);
    const nds = P.find((p) => /Disaster Spectrum/.test(p.title));
    const last = P[P.length - 1];
    $('#projLede').textContent = `My projects run from a ${nds.sponsor} prototype of a national disaster spectrum with IIT Kharagpur, started in ${new Date(nds.from).getFullYear()}, to an ${last.sponsor.replace('SERB or ', '')} study of UAV radar for border intrusion detection that began in ${new Date(last.from).toLocaleString('en-GB', { month: 'long', year: 'numeric' })}. I am principal investigator on ${words[asPI]} of the ${words[P.length]}.`;
    const yr = (s) => new Date(s).getFullYear();
    $('#tape').innerHTML = P.map((p) => {
      const others = [...(p.pi || []), ...(p.copi || [])].filter((x) => !/Wasim Arif/.test(x)).map((x) => x.replace(/,\s*NIT Silchar$/, ''));
      const role = mine(p) ? (p.pi.length > 1 ? 'Principal investigator, jointly' : 'Principal investigator') : 'Co-principal investigator';
      return `<article class="pocket">
        <div class="ref"><span>${yr(p.from)} → ${yr(p.to)}</span><span class="status ${p.status === 'Ongoing' ? 'on' : ''}">${esc(p.status)}</span></div>
        <h3>${esc(p.title)}</h3>
        <dl><dt>Sponsor</dt><dd><b>${esc(p.sponsor)}</b></dd><dt>Role</dt><dd>${role}</dd>${others.length ? `<dt>With</dt><dd>${esc(others.join('; '))}</dd>` : ''}</dl>
        <div class="amt">${inr(p.budget).replace(' crore', '<small>crore</small>').replace(' lakh', '<small>lakh</small>')}</div>
      </article>`;
    }).join('');
    const sec = $('#projects'), track = $('#tape');
    const update = () => {
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - innerHeight;
      const p = clamp(-r.top / span, 0, 1);
      const dist = Math.max(0, track.scrollWidth - innerWidth);
      track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* =================================================================== scholars */
  function scholars() {
    const S = D.students;
    const done = S.phd.filter((s) => s.status === 'Completed');
    const live = S.phd.filter((s) => s.status !== 'Completed');
    $('#phdHead').textContent = `${S.phd.length} doctoral scholars`;
    $('#phdSplit').textContent = `${done.length} graduated, ${live.length} at work`;
    const isac = live.filter((s) => /isac|integrated sensing/i.test(s.title)).length;
    $('#isacNote').textContent = `${cap(words[isac])} of the ${words[live.length]} theses I am guiding now are on integrated sensing and communication.`;
    const A0 = 2017.5, A1 = 2027.5;
    const xp = (d) => ((d - A0) / (A1 - A0)) * 100;
    const dec = (s) => { const d = new Date(s); return d.getFullYear() + d.getMonth() / 12 + d.getDate() / 365; };
    let html = `<div class="la-axis"><span class="who label">Scholar and thesis</span><div class="ticks">${Array.from({ length: 10 }, (_, i) => 2018 + i).map((y) => `<span style="left:${xp(y)}%">${y}</span>`).join('')}</div></div>`;
    const rows = [...live, ...done.sort((a, b) => dec(b.date) - dec(a.date))];
    html += rows.map((s) => {
      const co = s.cosupervisor && !/Wasim Arif/.test(s.cosupervisor) ? `, co-supervised with ${s.cosupervisor}` : '';
      const sup = /Wasim Arif/.test(s.supervisor || '') ? '' : `, supervised by ${s.supervisor}; I co-supervise`;
      const who = `<div class="who"><b>${esc(s.names)}</b><span>${esc(s.title)}${esc(sup || co)}</span></div>`;
      let sig;
      if (s.status === 'Completed') {
        const x = xp(dec(s.date));
        sig = `<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-label="Awarded ${esc(s.date)}"><path class="sig" vector-effect="non-scaling-stroke" d="M0 26 L${x} 26 L${x} 8 L100 8"/><circle class="edge" cx="${x}" cy="8" r="2.6" vector-effect="non-scaling-stroke"/></svg>`;
        return `<div class="la-row" title="Awarded ${esc(s.date)}">${who}<div>${sig}<span class="label">${esc(s.date)}</span></div></div>`;
      }
      let d = 'M0 26';
      for (let x = 0; x < 100; x += 4) d += ` L${x} ${(x / 4) % 2 ? 26 : 8} L${x + 4} ${(x / 4) % 2 ? 26 : 8}`;
      sig = `<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-label="In progress"><path class="sig clk" vector-effect="non-scaling-stroke" d="${d}"/></svg>`;
      return `<div class="la-row live">${who}<div>${sig}<span class="label">In progress</span></div></div>`;
    }).join('');
    $('#la').innerHTML = html;

    const list = (el, title, items, fmt) => {
      const SHOW = 8;
      el.innerHTML = `<h3>${title}</h3><ol>${items.map((s, i) => `<li class="${i >= SHOW ? 'more' : ''}">${fmt(s)}</li>`).join('')}</ol>` +
        (items.length > SHOW ? `<button type="button" class="btn btn-line more-btn" aria-expanded="false">Show all ${items.length}</button>` : '');
      const b = $('.more-btn', el);
      if (b) b.onclick = () => { const open = el.classList.toggle('open'); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Show fewer' : `Show all ${items.length}`; };
    };
    const yearOf = (s) => (s.date ? new Date(s.date).getFullYear() : s.year ? s.year.split('-')[1] || s.year : '');
    list($('#pgList'), `${S.pg.length} master's theses`, S.pg, (s) => `<span class="y">${yearOf(s)}</span><div><b>${esc(s.title)}</b><span>${esc(s.names || '')}${s.cosupervisor ? ' · co-supervised' : ''}</span></div>`);
    list($('#ugList'), `${S.ug.length} undergraduate projects`, S.ug, (s) => `<span class="y">${yearOf(s)}</span><div><b>${esc(s.title)}</b><span>${esc(s.names || '')}${s.cosupervisor ? ` · with ${esc(s.cosupervisor)}` : ''}</span></div>`);
  }

  /* =================================================================== patents and record */
  function honours() {
    const icons = [
      // surface vessel
      '<svg viewBox="0 0 64 64" fill="none" stroke="#d4a94f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 40h48l-6 10H14z"/><path d="M22 40V26h16l6 14"/><path d="M30 26V14m0 0 8 5-8 3"/><path d="M6 56c4 0 4-2 8-2s4 2 8 2 4-2 8-2 4 2 8 2 4-2 8-2 4 2 8 2"/></svg>',
      // fingerprint
      '<svg viewBox="0 0 64 64" fill="none" stroke="#d4a94f" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 46c-3-5-4-10-4-14a18 18 0 0 1 36 0"/><path d="M24 50c-3-5-4-11-4-18a12 12 0 0 1 24 0c0 6-1 10-2 14"/><path d="M31 54c-3-6-5-13-5-22a6 6 0 0 1 12 0c0 7-1 13-3 18"/><path d="M32 32c0 8 2 15 5 21"/></svg>',
      // absorber
      '<svg viewBox="0 0 64 64" fill="none" stroke="#d4a94f" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 18c5-6 9-6 14 0s9 6 14 0"/><path d="M6 30c5-6 9-6 14 0s9 6 14 0"/><path d="M34 12v40M40 12v40M46 12v40"/><path d="M52 24v16" opacity="0.5"/><path d="M58 28v8" opacity="0.3"/></svg>',
    ];
    $('#patentList').innerHTML = D.profile.patents.map((p, i) => `<li class="patent"><div class="no" aria-label="Registration ${esc(p.id)}">${esc(p.id)}</div><h3>${esc(p.title)}<span>${esc(p.status)}${p.country ? ', ' + esc(p.country) : ''}</span></h3>${icons[i]}</li>`).join('');
    const rec = [
      ['First Class First', 'BE, Electronics and Communication, Burdwan University, 2003'],
      ...D.profile.talks.map((t) => [t.what, `${t.where}, ${t.when}`]),
      ['Research group', D.profile.group.replace(/\.$/, '')],
      ['Areas of interest', D.profile.interests.join(', ')],
      ['Guided at NIT Silchar', `${D.students.phd.length} PhD, ${D.students.pg.length} master's and ${D.students.ug.length} undergraduate projects`],
    ];
    $('#record').innerHTML = rec.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  }

  /* =================================================================== nav, headings, smooth scroll */
  function chrome() {
    const nav = $('#nav'), btn = $('#menuBtn');
    btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close' : 'Menu'; });
    const go = (hash) => {
      const el = $(hash); if (!el) return;
      nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu';
      if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 }); else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    };
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const h = a.getAttribute('href'); if (h.length > 1 && $(h)) { e.preventDefault(); go(h); history.replaceState(null, '', h); } }));
    const links = $$('#navList a');
    const spy = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.setAttribute('aria-current', l.getAttribute('href') === '#' + e.target.id ? 'true' : 'false'));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((l) => { const s = $(l.getAttribute('href')); if (s) spy.observe(s); });
    spy.observe($('#top')); // no link is current while the hero is on screen
    const solid = () => nav.classList.toggle('scrolled', scrollY() > 40);
    addEventListener('scroll', solid, { passive: true }); solid();
    if (!RM) {
      const hs = $$('.h2');
      hs.forEach((h) => h.classList.add('pending'));
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('shown'); e.target.classList.remove('pending'); io.unobserve(e.target); } }), { threshold: 0.2 });
      hs.forEach((h) => io.observe(h));
    }
  }

  function smooth() {
    if (RM || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* =================================================================== boot */
  function boot() {
    heroFacts(); rail(); waterfall(); spiral(); papers(); scope(); projects(); scholars(); honours(); chrome();
    probe(); ground(); heroSpiral();
    const site = $('#site');
    document.documentElement.style.overflow = 'hidden';
    const reveal = () => {
      document.documentElement.style.overflow = '';
      site.classList.add('rise');
      requestAnimationFrame(() => site.classList.remove('waiting'));
      smooth();
      if (location.hash && $(location.hash)) setTimeout(() => $(location.hash).scrollIntoView(), 50);
    };
    intro(reveal);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
