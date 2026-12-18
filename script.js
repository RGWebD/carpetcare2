(() => {
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Scroll progress bar ("Extraction Pass Bar")
  function updateScroll() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    document.documentElement.style.setProperty('--sp', p.toFixed(4));
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // 2. Once-per-session skippable intro ("The First Pass")
  const intro = document.getElementById('dcc-intro');
  if (intro) {
    if (RM || sessionStorage.getItem('dcc_intro_seen')) {
      intro.remove();
    } else {
      sessionStorage.setItem('dcc_intro_seen', '1');
      intro.hidden = false;
      let done = false;
      const closeIntro = () => {
        if (done) return;
        done = true;
        intro.classList.add('out');
        setTimeout(() => intro.remove(), 460);
      };
      intro.addEventListener('click', closeIntro);
      window.addEventListener('keydown', closeIntro, { once: true });
      setTimeout(closeIntro, 1850);
    }
  }

  // 3. Desktop dropdown & mobile drawer
  const dd = document.querySelector('.has-dd');
  const ddBtn = document.querySelector('.dd-btn');
  if (dd && ddBtn) {
    ddBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dd.classList.toggle('open');
      ddBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!dd.contains(e.target)) {
        dd.classList.remove('open');
        ddBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dd.classList.remove('open');
        ddBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const burger = document.getElementById('dcc-burger');
  const mnav = document.getElementById('dcc-mnav');
  if (burger && mnav) {
    burger.addEventListener('click', () => {
      const open = mnav.hidden;
      mnav.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
    });
    mnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      mnav.hidden = true;
      burger.setAttribute('aria-expanded', 'false');
    }));
  }

  // 4. Signature Prop: Inspection Pass Photo Frame (wand sweep, zero visible captions under photos)
  const prop = document.getElementById('dcc-prop');
  if (prop) {
    const slides = Array.from(prop.querySelectorAll('.prop-slide'));
    const wiper = prop.querySelector('.prop-wiper');
    const countEl = prop.querySelector('.prop-count');
    const liveEl = prop.querySelector('.prop-live');
    const prevBtn = prop.querySelector('[data-prop="prev"]');
    const nextBtn = prop.querySelector('[data-prop="next"]');
    let idx = 0;
    let timer = null;

    setTimeout(() => {
      slides.forEach(s => { s.loading = 'eager'; });
    }, 1000);

    function go(nextIdx, animate = true) {
      idx = (nextIdx + slides.length) % slides.length;
      slides[idx].loading = 'eager';
      if (animate && !RM && wiper) {
        wiper.classList.remove('go');
        void wiper.offsetWidth;
        wiper.classList.add('go');
      }
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      if (countEl) countEl.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      if (liveEl) liveEl.textContent = 'Pass ' + (idx + 1) + ' of ' + slides.length + ': ' + (slides[idx].dataset.label || '');
    }

    prevBtn && prevBtn.addEventListener('click', () => { go(idx - 1); resetTimer(); });
    nextBtn && nextBtn.addEventListener('click', () => { go(idx + 1); resetTimer(); });

    function resetTimer() {
      if (timer) clearInterval(timer);
      if (!RM) timer = setInterval(() => { if (!document.hidden) go(idx + 1); }, 5200);
    }
    prop.addEventListener('mouseenter', () => timer && clearInterval(timer));
    prop.addEventListener('mouseleave', resetTimer);
    prop.addEventListener('focusin', () => timer && clearInterval(timer));
    prop.addEventListener('focusout', resetTimer);
    resetTimer();
  }

  // 5. Real Before / After Tile & Grout Extraction Pass Slider
  document.querySelectorAll('[data-ba]').forEach(shell => {
    const stage = shell.querySelector('.ba-stage');
    const range = shell.querySelector('.ba-range');
    const sweepBtn = shell.querySelector('[data-ba-sweep]');
    const pctEl = shell.querySelector('[data-ba-pct]');
    function setPos(v) {
      const val = Math.min(100, Math.max(0, Number(v)));
      stage.style.setProperty('--pos', val + '%');
      if (range) range.value = String(val);
      if (pctEl) pctEl.textContent = Math.round(val) + '% Extracted';
    }
    if (range) {
      range.addEventListener('input', () => setPos(range.value));
      setPos(range.value);
    }
    if (sweepBtn) {
      sweepBtn.addEventListener('click', () => {
        if (RM) { setPos(95); return; }
        let cur = Number(range ? range.value : 50);
        const target = cur > 80 ? 15 : 95;
        const start = performance.now();
        const dur = 680;
        const step = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const ease = 1 - Math.pow(1 - t, 3);
          setPos(cur + (target - cur) * ease);
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }
  });

  // 6. Scroll Reveals & Scroll-Lit Process Track
  const revEls = Array.from(document.querySelectorAll('[data-r]'));
  if (RM || !('IntersectionObserver' in window)) {
    revEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revEls.forEach(el => io.observe(el));
  }

  const procTrack = document.querySelector('.proc-track');
  if (procTrack) {
    const steps = Array.from(procTrack.querySelectorAll('.proc-step'));
    if (RM) {
      steps.forEach(s => s.classList.add('on'));
      procTrack.style.setProperty('--pp', '1');
    } else {
      const checkProc = () => {
        const r = procTrack.getBoundingClientRect();
        const vh = window.innerHeight;
        const prog = Math.min(1, Math.max(0, (vh * 0.82 - r.top) / Math.max(1, r.height * 0.7)));
        procTrack.style.setProperty('--pp', prog.toFixed(3));
        steps.forEach((s, i) => {
          if (prog >= (i / steps.length) * 0.85) s.classList.add('on');
        });
      };
      window.addEventListener('scroll', checkProc, { passive: true });
      checkProc();
    }
  }

  // 7. Odometer Stat Counters (land exactly on real values)
  const odos = Array.from(document.querySelectorAll('.odo[data-val]'));
  function rollOdo(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    el.querySelectorAll('.odo-strip[data-d]').forEach((strip, i) => {
      const d = Number(strip.dataset.d);
      strip.style.transitionDelay = RM ? '0ms' : (i * 90) + 'ms';
      strip.style.transform = 'translateY(-' + d + 'em)';
    });
  }
  if (RM || !('IntersectionObserver' in window)) {
    odos.forEach(rollOdo);
  } else {
    const odoIO = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          rollOdo(e.target);
          odoIO.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });
    odos.forEach(o => odoIO.observe(o));
  }

  // 8. Facility & Surface Matcher Tabs (accessible tablist)
  document.querySelectorAll('[data-tabs]').forEach(box => {
    const tabs = Array.from(box.querySelectorAll('[role="tab"]'));
    const panels = Array.from(box.querySelectorAll('[role="tabpanel"]'));
    function select(t) {
      tabs.forEach(btn => {
        const on = btn === t;
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
      });
      panels.forEach(p => {
        p.hidden = p.id !== t.getAttribute('aria-controls');
      });
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); const n = tabs[(i + 1) % tabs.length]; select(n); n.focus(); }
        if (e.key === 'ArrowLeft')  { e.preventDefault(); const n = tabs[(i - 1 + tabs.length) % tabs.length]; select(n); n.focus(); }
      });
    });
  });

  // 9. Interactive Free Inspection & Test Patch Mailto Builder
  document.querySelectorAll('[data-insp-form]').forEach(form => {
    const params = new URLSearchParams(window.location.search);
    const pt = params.get('type');
    const sel = form.querySelector('select[name="prop_type"]');
    if (pt && sel) {
      for (const opt of sel.options) {
        if (opt.value.toLowerCase() === pt.toLowerCase()) { sel.value = opt.value; break; }
      }
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = (fd.get('name') || '').toString().trim();
      const phone = (fd.get('phone') || '').toString().trim();
      const propType = (fd.get('prop_type') || 'Commercial Facility').toString();
      const svcs = fd.getAll('services').map(String);
      const notes = (fd.get('notes') || '').toString().trim();
      const subj = "Free On-Site Inspection Request — " + propType;
      const lines = [
        "Hello Stan & Matt,",
        "",
        "I'd like to request a free, no-obligation on-site inspection and test patch.",
        "",
        "Name: " + (name || "(Not provided)"),
        "Phone: " + (phone || "(Not provided)"),
        "Property Type: " + propType,
        "Services Needed: " + (svcs.length ? svcs.join(", ") : "General floor & fabric care"),
      ];
      if (notes) lines.push("Details / Areas of Concern: " + notes);
      const mailto = "mailto:sales@decoratorscarpetcare.com?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(lines.join("\n"));
      const out = form.querySelector('[data-insp-status]');
      if (out) out.textContent = "Opening your email app with your pre-filled inspection request...";
      window.location.href = mailto;
    });
  });

  // 10. Lightbox for Gallery (ZERO captions!)
  const galBtns = Array.from(document.querySelectorAll('[data-lb-src]'));
  const lb = document.getElementById('dcc-lb');
  if (galBtns.length && lb) {
    const lbImg = lb.querySelector('.dcc-lb-img');
    const lbClose = lb.querySelector('.dcc-lb-close');
    const lbPrev = lb.querySelector('.dcc-lb-prev');
    const lbNext = lb.querySelector('.dcc-lb-next');
    let cur = 0;
    function showLb(i) {
      cur = (i + galBtns.length) % galBtns.length;
      lbImg.src = galBtns[cur].dataset.lbSrc;
      lbImg.alt = galBtns[cur].dataset.lbAlt || '';
      lb.hidden = false;
      lbClose && lbClose.focus();
    }
    function closeLb() {
      lb.hidden = true;
      lbImg.removeAttribute('src');
    }
    galBtns.forEach((b, i) => b.addEventListener('click', () => showLb(i)));
    lbClose && lbClose.addEventListener('click', closeLb);
    lbPrev && lbPrev.addEventListener('click', () => showLb(cur - 1));
    lbNext && lbNext.addEventListener('click', () => showLb(cur + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showLb(cur - 1);
      if (e.key === 'ArrowRight') showLb(cur + 1);
    });
  }

  // 11. Subtle Ambient Extraction-Mist Canvas (hero only, paused off-screen, static in reduced motion)
  const cvs = document.getElementById('dcc-hero-cvs');
  if (cvs) {
    const ctx = cvs.getContext('2d');
    let w = 0, h = 0, pts = [], running = false, raf = 0;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cvs.clientWidth; h = cvs.clientHeight;
      cvs.width = Math.max(1, Math.floor(w * dpr));
      cvs.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(85, Math.max(24, Math.floor((w * h) / 16000)));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 1 + Math.random() * 2.2,
        vx: 0.15 + Math.random() * 0.35,
        vy: -0.15 - Math.random() * 0.25,
        a: 0.15 + Math.random() * 0.32
      }));
    }
    function drawFrame() {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(226,184,87,' + p.a.toFixed(2) + ')';
        ctx.fill();
        if (!RM) {
          p.x += p.vx; p.y += p.vy;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
        }
      }
      if (!RM && running) raf = requestAnimationFrame(drawFrame);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (RM) {
      drawFrame();
    } else if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver((entries) => {
        running = entries[0].isIntersecting;
        if (running) drawFrame();
        else cancelAnimationFrame(raf);
      });
      cio.observe(cvs);
    }
  }

  // 12. Dismissible Preview Pill
  const pill = document.getElementById('rg-pill');
  const pillClose = document.getElementById('rg-pill-x');
  if (pill && pillClose) {
    if (sessionStorage.getItem('rg_pill_off')) pill.remove();
    pillClose.addEventListener('click', () => {
      sessionStorage.setItem('rg_pill_off', '1');
      pill.remove();
    });
  }
})();
