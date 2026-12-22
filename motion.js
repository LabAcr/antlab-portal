(() => {
  'use strict';

  const root = document.documentElement;
  const revealSelector = [
    '.hero-copy > *',
    '.about-hero > div:first-child > *',
    '.section-heading',
    '.onboarding li',
    '.product-links > a',
    '.model-criteria > div',
    '.principle-list article',
    '.feedback-box',
    '.faq-list',
    '.about-diagram',
    '.workbench'
  ].join(', ');
  const inViewSelector = '.hero-copy, .about-hero > div:first-child, .workbench, .about-diagram, .hero-ambient, .hero-ambient .motion-orbit';
  const spotlightSelector = '.product-links > a, .onboarding li, .model-criteria > div, .principle-list article';
  const preferenceKey = 'antlab-motion-paused';

  function mediaQuery(query) {
    try {
      return typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;
    } catch {
      return null;
    }
  }

  function listenToMedia(query, listener) {
    if (!query) return;
    if (typeof query.addEventListener === 'function') query.addEventListener('change', listener);
    else if (typeof query.addListener === 'function') query.addListener(listener);
  }

  function initSciFiField(isAnimating, finePointer) {
    try {
      if (!document.body || typeof HTMLCanvasElement === 'undefined') return { sync: () => {} };
      const canvas = document.createElement('canvas');
      canvas.className = 'sci-fi-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      if (!ctx) return { sync: () => {} };
      document.body.prepend(canvas);

      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = null;
      let nodes = [];
      let pulses = [];
      let pointer = null;

      function getPalette() {
        const dark = root.classList.contains('dark');
        return dark
          ? { node: '34, 229, 255', alt: '129, 140, 248', pulse: '16, 245, 160', alpha: 0.42 }
          : { node: '2, 132, 199', alt: '79, 70, 229', pulse: '8, 145, 178', alpha: 0.34 };
      }

      function createNodes() {
        const area = width * height;
        const count = Math.max(22, Math.min(58, Math.round(area / 28000)));
        nodes = Array.from({ length: count }, (_, i) => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: i % 6 === 0 ? 2.4 : 1.3 + Math.random() * 1.1,
          alt: i % 5 === 0
        }));
        pulses = [];
      }

      function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.8);
        width = window.innerWidth || document.documentElement.clientWidth || 1200;
        height = window.innerHeight || document.documentElement.clientHeight || 800;
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        createNodes();
        drawFrame(false);
      }

      function drawFrame(advance) {
        const palette = getPalette();
        const maxDist = width < 650 ? 115 : 155;
        const maxDistSq = maxDist * maxDist;
        ctx.clearRect(0, 0, width, height);

        if (advance) {
          for (const n of nodes) {
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < -12) n.x = width + 12;
            else if (n.x > width + 12) n.x = -12;
            if (n.y < -12) n.y = height + 12;
            else if (n.y > height + 12) n.y = -12;
          }
        }

        // Neural colony edges (inspired by the 3-node ant abdomen emblem)
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > maxDistSq) continue;
            const dist = Math.sqrt(dSq);
            const strength = 1 - dist / maxDist;
            const rgb = a.alt || b.alt ? palette.alt : palette.node;
            ctx.strokeStyle = `rgba(${rgb}, ${(strength * palette.alpha * 0.55).toFixed(3)})`;
            ctx.lineWidth = strength > 0.65 ? 1.15 : 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            if (advance && pulses.length < 10 && Math.random() < 0.00055) {
              pulses.push({ a, b, t: 0, speed: 0.014 + Math.random() * 0.014 });
            }
          }

          if (pointer && finePointer && finePointer.matches) {
            const pdx = pointer.x - a.x;
            const pdy = pointer.y - a.y;
            const pdSq = pdx * pdx + pdy * pdy;
            const pMax = 175;
            if (pdSq < pMax * pMax) {
              const pStrength = 1 - Math.sqrt(pdSq) / pMax;
              ctx.strokeStyle = `rgba(${palette.node}, ${(pStrength * 0.36).toFixed(3)})`;
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }

        // Data signal pulses traveling along active edges
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i];
          if (advance) p.t += p.speed;
          if (p.t >= 1) {
            pulses.splice(i, 1);
            continue;
          }
          const px = p.a.x + (p.b.x - p.a.x) * p.t;
          const py = p.a.y + (p.b.y - p.a.y) * p.t;
          ctx.fillStyle = `rgba(${palette.pulse}, 0.92)`;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Nodes
        for (const n of nodes) {
          const rgb = n.alt ? palette.alt : palette.node;
          ctx.fillStyle = `rgba(${rgb}, ${palette.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
          if (n.r > 2) {
            ctx.strokeStyle = `rgba(${rgb}, ${(palette.alpha * 0.45).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r + 3.2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      function tick() {
        rafId = null;
        if (!isAnimating()) return;
        drawFrame(true);
        rafId = window.requestAnimationFrame(tick);
      }

      function sync() {
        if (isAnimating()) {
          if (rafId === null) rafId = window.requestAnimationFrame(tick);
        } else {
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
          drawFrame(false);
        }
      }

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 160);
      }, { passive: true });
      window.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') {
          pointer = null;
          return;
        }
        pointer = { x: event.clientX, y: event.clientY };
      }, { passive: true });
      document.addEventListener('pointerleave', () => { pointer = null; }, { passive: true });

      const themeObserver = new MutationObserver(() => drawFrame(false));
      themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

      resize();
      sync();
      return { sync };
    } catch {
      return { sync: () => {} };
    }
  }

  function start() {
    const reducedMotion = mediaQuery('(prefers-reduced-motion: reduce)');
    const finePointer = mediaQuery('(hover: hover) and (pointer: fine)');
    const toggle = document.getElementById('motion-toggle');
    const revealElements = Array.from(document.querySelectorAll(revealSelector));
    const inViewElements = Array.from(document.querySelectorAll(inViewSelector));
    const tiltStates = [];
    let revealObserver = null;
    let savedPause = false;
    let paused = false;
    let field = { sync: () => {} };

    try {
      savedPause = window.localStorage.getItem(preferenceKey) === 'true';
    } catch {
      // The control still works for this page when storage is unavailable
    }

    function showAll() {
      revealElements.forEach(element => element.classList.add('is-visible'));
      if (revealObserver) revealObserver.disconnect();
    }

    function resetTilt(state) {
      if (state.frame !== null) window.cancelAnimationFrame(state.frame);
      state.frame = null;
      state.point = null;
      state.element.style.setProperty('--tilt-x', '0deg');
      state.element.style.setProperty('--tilt-y', '0deg');
      state.element.style.setProperty('--spot-x', '50%');
      state.element.style.setProperty('--spot-y', '50%');
    }

    function resetAllTilts() {
      tiltStates.forEach(resetTilt);
    }

    function isEditing() {
      const active = document.activeElement;
      return Boolean(active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)));
    }

    function canTilt(state) {
      return !paused && !document.hidden && !(reducedMotion && reducedMotion.matches) &&
        Boolean(finePointer && finePointer.matches) && !isEditing() &&
        !state.element.contains(document.activeElement);
    }

    function isAnimating() {
      return !paused && !document.hidden && !(reducedMotion && reducedMotion.matches);
    }

    function applyPreference() {
      const followsSystem = Boolean(reducedMotion && reducedMotion.matches);
      paused = savedPause || followsSystem;
      root.classList.toggle('motion-paused', paused);
      if (toggle) {
        const label = followsSystem ? '已跟随系统减少动效' : paused ? '开启动效' : '暂停动效';
        toggle.disabled = followsSystem;
        toggle.dataset.paused = String(paused);
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
      }
      if (paused) {
        showAll();
        resetAllTilts();
      }
      field.sync();
    }

    function updateVisibility() {
      root.classList.toggle('motion-hidden', document.hidden);
      if (document.hidden) resetAllTilts();
      field.sync();
    }

    try {
      revealElements.forEach((element, index) => {
        element.classList.add('motion-enter');
        element.style.setProperty('--reveal-delay', `${(index % 5) * 50}ms`);
      });

      if (typeof window.IntersectionObserver === 'function' && !(reducedMotion && reducedMotion.matches)) {
        try {
          const pending = new Set(revealElements);
          revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
              pending.delete(entry.target);
            });
            if (pending.size === 0) revealObserver.disconnect();
          }, { threshold: 0.08 });
          revealElements.forEach(element => revealObserver.observe(element));
        } catch {
          showAll();
        }
      } else {
        showAll();
      }

      if (typeof window.IntersectionObserver === 'function') {
        try {
          const visibilityObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => entry.target.classList.toggle('is-in-view', entry.isIntersecting));
          }, { threshold: 0 });
          inViewElements.forEach(element => visibilityObserver.observe(element));
        } catch {
          inViewElements.forEach(element => element.classList.add('is-in-view'));
        }
      } else {
        inViewElements.forEach(element => element.classList.add('is-in-view'));
      }

      if (typeof window.requestAnimationFrame === 'function' && typeof window.cancelAnimationFrame === 'function') {
        document.querySelectorAll('[data-tilt]').forEach(element => {
          const state = { element, frame: null, point: null };
          tiltStates.push(state);
          resetTilt(state);

          element.addEventListener('pointermove', event => {
            if (event.pointerType === 'touch' || !canTilt(state)) {
              resetTilt(state);
              return;
            }
            state.point = { x: event.clientX, y: event.clientY };
            if (state.frame !== null) return;
            state.frame = window.requestAnimationFrame(() => {
              state.frame = null;
              if (!state.point || !canTilt(state)) {
                resetTilt(state);
                return;
              }
              const bounds = element.getBoundingClientRect();
              if (!bounds.width || !bounds.height) {
                resetTilt(state);
                return;
              }
              const x = Math.max(0, Math.min(1, (state.point.x - bounds.left) / bounds.width));
              const y = Math.max(0, Math.min(1, (state.point.y - bounds.top) / bounds.height));
              element.style.setProperty('--tilt-x', `${((0.5 - y) * 3.8).toFixed(2)}deg`);
              element.style.setProperty('--tilt-y', `${((x - 0.5) * 3.8).toFixed(2)}deg`);
              element.style.setProperty('--spot-x', `${(x * 100).toFixed(2)}%`);
              element.style.setProperty('--spot-y', `${(y * 100).toFixed(2)}%`);
            });
          }, { passive: true });
          element.addEventListener('pointerleave', () => resetTilt(state));
          element.addEventListener('pointercancel', () => resetTilt(state));
          element.addEventListener('focusin', () => resetTilt(state));
        });

        // Subtle cursor spotlight on interactive cards without tilting them
        document.querySelectorAll(spotlightSelector).forEach(card => {
          let frame = null;
          let point = null;
          card.addEventListener('pointermove', event => {
            if (event.pointerType === 'touch' || !isAnimating() || !(finePointer && finePointer.matches)) return;
            point = { x: event.clientX, y: event.clientY };
            if (frame !== null) return;
            frame = window.requestAnimationFrame(() => {
              frame = null;
              if (!point) return;
              const bounds = card.getBoundingClientRect();
              if (!bounds.width || !bounds.height) return;
              const x = Math.max(0, Math.min(100, ((point.x - bounds.left) / bounds.width) * 100));
              const y = Math.max(0, Math.min(100, ((point.y - bounds.top) / bounds.height) * 100));
              card.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
              card.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
            });
          }, { passive: true });
        });
      }

      if (toggle) {
        toggle.addEventListener('click', () => {
          if (reducedMotion && reducedMotion.matches) return;
          savedPause = !savedPause;
          try {
            window.localStorage.setItem(preferenceKey, String(savedPause));
          } catch {
            // Keep the current choice even if it cannot be saved
          }
          applyPreference();
        });
      }
      listenToMedia(reducedMotion, applyPreference);
      listenToMedia(finePointer, resetAllTilts);
      document.addEventListener('focusin', () => {
        if (isEditing()) resetAllTilts();
      });
      document.addEventListener('visibilitychange', updateVisibility);
      window.addEventListener('blur', resetAllTilts);
      applyPreference();
      updateVisibility();
      field = initSciFiField(isAnimating, finePointer);
      root.classList.add('motion-ready');
      if (toggle) {
        // New API supplies its own navigation, so keep this control outside the hidden header.
        if (root.classList.contains('hosted-in-new-api')) {
          toggle.classList.add('embedded-motion-toggle');
          document.body.append(toggle);
        }
        toggle.hidden = false;
      }
    } catch {
      // Content remains readable if enhancement setup fails
      root.classList.remove('motion-ready');
      root.classList.add('motion-paused');
      showAll();
      resetAllTilts();
      inViewElements.forEach(element => element.classList.add('is-in-view'));
      if (toggle) toggle.hidden = true;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
