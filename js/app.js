(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  const PRICE = 5900;
  const COLORS = { graphite: "Графит", sand: "Песок", forest: "Хвоя" };
  const rub = (n) => n.toLocaleString("ru-RU").replace(/ |,/g, " ") + " ₴";

  /* ---------- header ---------- */
  const header = $("[data-header]");
  const onScroll = () => header.classList.toggle("is-stuck", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealIO.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$("[data-reveal]").forEach((el, i) => {
    const siblings = $$(":scope > [data-reveal]", el.parentElement);
    el.style.setProperty("--d", `${Math.min(siblings.indexOf(el), 5) * 0.07}s`);
    revealIO.observe(el);
  });

  /* ---------- count-up numbers ---------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const end = +e.target.dataset.count;
      if (reduced) return;
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / 1100, 1);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countIO.observe(el));

  /* ---------- colour ---------- */
  let color = "graphite";
  const setColor = (c) => {
    if (!COLORS[c]) return;
    color = c;
    $$("[data-color]").forEach((b) => {
      const on = b.dataset.color === c;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", on);
    });
    $$("[data-color-name]").forEach((el) => (el.textContent = COLORS[c]));
    $$("[data-hero-img]").forEach((img) => img.classList.toggle("is-on", img.dataset.heroImg === c));
    $$("[data-thumb], [data-dim-img]").forEach((img) => (img.src = `img/hero-${c}.webp`));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-color]");
    if (b) setColor(b.dataset.color);
  });
  // warm the other colourways once the page is idle
  addEventListener("load", () => setTimeout(() => ["sand", "forest"].forEach((c) => { new Image().src = `img/hero-${c}.webp`; }), 600));

  /* ---------- hero hotspots: gentle auto tour until the visitor takes over ---------- */
  const spots = $$(".spot");
  let tour = null, tourIdx = 0, touched = false;
  const stopTour = () => { clearInterval(tour); tour = null; spots.forEach((s) => s.classList.remove("is-open")); };
  const startTour = () => {
    if (tour || touched || reduced || !matchMedia("(min-width: 901px)").matches) return;
    tour = setInterval(() => {
      spots.forEach((s) => s.classList.remove("is-open"));
      spots[tourIdx % spots.length].classList.add("is-open");
      tourIdx++;
    }, 2600);
  };
  spots.forEach((s) => {
    s.addEventListener("pointerenter", () => { touched = true; stopTour(); });
    s.addEventListener("focus", () => { touched = true; stopTour(); });
    s.addEventListener("click", () => {
      touched = true; clearInterval(tour); tour = null;
      const open = s.classList.contains("is-open");
      spots.forEach((x) => x.classList.remove("is-open"));
      s.classList.toggle("is-open", !open);
    });
  });
  const hero = $("[data-hero]");
  new IntersectionObserver(([e]) => (e.isIntersecting ? setTimeout(startTour, 1400) : stopTour()), { threshold: 0.5 }).observe(hero);

  /* ---------- hero parallax ---------- */
  const par = $("[data-parallax]");
  const word = $(".hero__word");
  if (par && !reduced && matchMedia("(min-width: 901px) and (pointer: fine)").matches) {
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    const loop = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      par.style.transform = `translate3d(${cx * -18}px, ${cy * -12}px, 0)`;
      word.style.translate = `${cx * 26}px ${cy * 12}px`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
  }

  /* ---------- scroll story ---------- */
  const story = $("[data-story]");
  if (story) {
    const steps = $$("[data-step]", story);
    const imgs = $$("[data-story-img]", story);
    const n = $("[data-story-n]", story);
    const activate = (i) => {
      steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
      imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
      n.textContent = String(i + 1).padStart(2, "0");
    };
    // the step nearest the viewport's centre wins, wherever the visitor arrives from
    let cur = 0, ticking = false;
    const pick = () => {
      ticking = false;
      const mid = innerHeight / 2;
      let best = 0, bestD = Infinity;
      steps.forEach((s, k) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bestD) { bestD = d; best = k; }
      });
      if (best !== cur) { cur = best; activate(best); }
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });
    pick();
  }

  /* ---------- pack tabs ---------- */
  const pack = $("[data-pack]");
  if (pack) {
    pack.addEventListener("click", (e) => {
      const t = e.target.closest("[data-pack-tab]");
      if (!t) return;
      const k = t.dataset.packTab;
      $$("[data-pack-tab]", pack).forEach((b) => { const on = b === t; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on); });
      $$("[data-pack-img]", pack).forEach((im) => im.classList.toggle("is-on", im.dataset.packImg === k));
      $$("[data-pack-panel]", pack).forEach((p) => p.classList.toggle("is-on", p.dataset.packPanel === k));
    });
  }

  /* ---------- review filters ---------- */
  const filters = $$("[data-filter]");
  filters.forEach((f) => f.addEventListener("click", () => {
    filters.forEach((x) => x.classList.toggle("is-on", x === f));
    const k = f.dataset.filter;
    $$("[data-reviews] .rev").forEach((r) => r.classList.toggle("is-hidden", k !== "all" && !r.dataset.tags.split(" ").includes(k)));
  }));

  /* ---------- focus trap helper ---------- */
  const focusables = (root) => $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', root).filter((el) => el.offsetParent !== null);
  const trap = (root, e) => {
    if (e.key !== "Tab") return;
    const f = focusables(root);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* ---------- lightbox ---------- */
  const lb = $("[data-lb]"), lbImg = $("[data-lb-img]"), lbCap = $("[data-lb-cap]");
  let lbSet = [], lbI = 0, lbOpener = null;
  const lbShow = (i) => {
    lbI = (i + lbSet.length) % lbSet.length;
    const el = lbSet[lbI];
    lbImg.src = el.dataset.zoom;
    lbImg.alt = $("img", el)?.alt || "";
    lbCap.textContent = el.dataset.cap || $("img", el)?.alt || "";
    $$(".lb__nav", lb).forEach((b) => (b.style.display = lbSet.length > 1 ? "" : "none"));
  };
  const lbClose = () => { lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true"); document.body.classList.remove("is-locked"); lbOpener?.focus(); };
  document.addEventListener("click", (e) => {
    const z = e.target.closest("[data-zoom]");
    if (!z) return;
    const group = z.closest("[data-gallery]") || z.closest("[data-reviews]");
    lbSet = group ? $$("[data-zoom]", group).filter((el) => el.offsetParent !== null) : [z];
    lbOpener = z;
    lbShow(lbSet.indexOf(z));
    lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); document.body.classList.add("is-locked");
    $("[data-lb-close]").focus();
  });
  $("[data-lb-close]").addEventListener("click", lbClose);
  $("[data-lb-prev]").addEventListener("click", () => lbShow(lbI - 1));
  $("[data-lb-next]").addEventListener("click", () => lbShow(lbI + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.tagName === "FIGURE") lbClose(); });
  let sx = null;
  lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) lbShow(lbI + (dx < 0 ? 1 : -1));
  });

  /* ---------- order drawer ---------- */
  const drawer = $("[data-drawer]"), form = $("[data-order]"), done = $("[data-done]");
  const panel = $(".drawer__panel", drawer);
  let qty = 1, opener = null;
  const renderSum = () => {
    $("[data-qty-out]").textContent = qty;
    $("[data-sum-goods]").textContent = rub(PRICE * qty);
    $$("[data-sum-total]").forEach((el) => (el.textContent = rub(PRICE * qty)));
  };
  const openDrawer = (from) => {
    opener = from || null;
    form.hidden = false; done.hidden = true;
    drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    setTimeout(() => $(".iconbtn", panel).focus(), 60);
  };
  const closeDrawer = () => {
    drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    opener?.focus?.();
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-buy]");
    if (b) { e.preventDefault(); openDrawer(b); return; }
    if (e.target.closest("[data-drawer-close]")) closeDrawer();
    const q = e.target.closest("[data-qty]");
    if (q) { qty = Math.max(1, Math.min(9, qty + +q.dataset.qty)); renderSum(); }
  });
  form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("is-bad"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let firstBad = null;
    $$(".field input", form).forEach((inp) => {
      const bad = !inp.value.trim() || (inp.name === "phone" && inp.value.replace(/\D/g, "").length < 12);
      inp.closest(".field").classList.toggle("is-bad", bad);
      if (bad && !firstBad) firstBad = inp;
    });
    if (firstBad) { firstBad.focus(); return; }
    const name = form.elements.name.value.trim().split(" ")[0];
    $("[data-done-name]").textContent = name ? `${name}, ` : "";
    $("[data-order-no]").textContent = "ST-" + String(Math.floor(10000 + Math.random() * 89999));
    form.hidden = true; done.hidden = false;
    $("button", done).focus();
  });
  // light phone mask: +380 50 000-00-00
  form.elements.phone.addEventListener("input", (e) => {
    let d = e.target.value.replace(/\D/g, "");
    if (!d) { e.target.value = ""; return; }
    if (d.length < 3 && "380".startsWith(d)) { e.target.value = "+" + d; return; }
    if (d.startsWith("380")) d = d.slice(3);
    else if (d.startsWith("80")) d = d.slice(2);
    else if (d.startsWith("0")) d = d.slice(1);
    d = d.slice(0, 9);
    const p = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)];
    e.target.value = "+380" + (p[0] ? " " + p[0] : "") + (p[1] ? " " + p[1] : "") + (p[2] ? "-" + p[2] : "") + (p[3] ? "-" + p[3] : "");
  });
  renderSum();

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", (e) => {
    if (lb.classList.contains("is-open")) {
      if (e.key === "Escape") lbClose();
      if (e.key === "ArrowLeft") lbShow(lbI - 1);
      if (e.key === "ArrowRight") lbShow(lbI + 1);
      trap(lb, e);
    } else if (drawer.classList.contains("is-open")) {
      if (e.key === "Escape") closeDrawer();
      trap(panel, e);
    }
  });

  /* ---------- sticky buy bar: on while neither the hero CTA nor the final CTA is in view ---------- */
  const bar = $("[data-buybar]");
  const seen = new Set();
  const barIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    const on = seen.size === 0;
    bar.classList.toggle("is-on", on);
    bar.setAttribute("aria-hidden", !on);
    $("button", bar).tabIndex = on ? 0 : -1;
  }, { threshold: 0 });
  [$(".hero__cta"), $(".final__row"), $(".footer")].forEach((el) => barIO.observe(el));
})();
