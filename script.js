// ============================================================
// SITE SCRIPT (shared by every page)
// ============================================================
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, "0");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const G = window.GALLERY || { photos: [], art: [] };
  const IMG = (f) => "images/gallery/" + encodeURI(f);

  // ---------- Smooth scrolling (Lenis) + one shared animation loop ----------
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.25, smoothWheel: true });
  }
  const ticks = [];
  const loop = (t) => {
    if (lenis) lenis.raf(t);
    ticks.forEach((fn) => fn(t));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // in-page anchors glide
  $$('a[href*="#"]').forEach((a) => {
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const target = $(url.hash);
    if (!target) return;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -20 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  // ---------- Scroll reveal: fade in + pop up ----------
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  const watch = (root = document) => $$(".reveal, .curtain", root).forEach((el) => io.observe(el));

  // ---------- Headline letters rise on load ----------
  let idx = 0;
  $$(".split .line").forEach((line) => {
    const txt = line.textContent;
    line.setAttribute("aria-label", txt);
    line.textContent = "";
    [...txt].forEach((ch) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", idx++);
      s.textContent = ch === " " ? "\u00a0" : ch;
      line.appendChild(s);
    });
  });

  // ---------- Lightbox ----------
  const lb = document.createElement("div");
  lb.className = "lb";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.innerHTML =
    '<button class="lb-btn lb-close" type="button">close</button>' +
    '<button class="lb-btn lb-prev" type="button" aria-label="Previous">prev</button>' +
    '<button class="lb-btn lb-next" type="button" aria-label="Next">next</button>' +
    '<img alt=""><div class="lb-cap"></div>';
  document.body.appendChild(lb);
  const lbImg = $("img", lb);
  const lbCap = $(".lb-cap", lb);
  let lbList = [];
  let lbIndex = 0;

  const describe = (item, i, n) =>
    [pad(i + 1) + " / " + pad(n), item.title, item.place, item.medium, item.year]
      .filter(Boolean)
      .join("   ");

  const lbShow = (i) => {
    lbIndex = (i + lbList.length) % lbList.length;
    const item = lbList[lbIndex];
    lbImg.classList.add("swap");
    setTimeout(() => {
      lbImg.src = IMG(item.f);
      lbImg.alt = item.title || "Image " + (lbIndex + 1);
      lbCap.textContent = describe(item, lbIndex, lbList.length);
      lbImg.classList.remove("swap");
    }, 180);
  };
  const lbOpen = (list, i) => {
    lbList = list;
    lbIndex = i;
    const item = list[i];
    lbImg.src = IMG(item.f);
    lbImg.alt = item.title || "Image " + (i + 1);
    lbCap.textContent = describe(item, i, list.length);
    lb.classList.add("open");
    document.body.classList.add("lb-open");
    if (lenis) lenis.stop();
  };
  const lbClose = () => {
    lb.classList.remove("open");
    document.body.classList.remove("lb-open");
    if (lenis) lenis.start();
  };
  $(".lb-close", lb).addEventListener("click", lbClose);
  $(".lb-prev", lb).addEventListener("click", () => lbShow(lbIndex - 1));
  $(".lb-next", lb).addEventListener("click", () => lbShow(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lbClose(); });
  window.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") lbClose();
    if (e.key === "ArrowLeft") lbShow(lbIndex - 1);
    if (e.key === "ArrowRight") lbShow(lbIndex + 1);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  // ============================================================
  // HOME: hero drift + tabs
  // ============================================================
  const hero = $(".hero");
  if (hero) {
    const line2 = $(".line:nth-child(2)", hero);
    const heroImg = $(".hero-img", hero);
    const heroPic = heroImg && $("img", heroImg);
    ticks.push(() => {
      const y = Math.min(scrollY, innerHeight);
      // the name drifts left while the photo drifts up and zooms slowly,
      // so the overlap between them keeps changing as you scroll
      if (line2) line2.style.transform = `translate3d(${-y * 0.14}px,0,0)`;
      if (heroImg) heroImg.style.transform = `translate3d(0,${-y * 0.1}px,0)`;
      if (heroPic) heroPic.style.transform = `scale(${1.12 - y * 0.00012})`;
    });
  }

  const tabs = $$(".tabs button");
  if (tabs.length) {
    const panelsBox = $(".panels");
    const panels = $$(".panel");
    const count = $("#count");

    const FEATURED = [
      "DSCF0817 (1).jpg", "DSCF0331 (1).jpg", "DSCF0589 (1).jpg",
      "DSCF0974 (1).jpg", "DSCF2028 (1).jpg",
    ];
    const strip = $("#photoStrip");
    if (strip) {
      const have = FEATURED.filter((f) => G.photos.some((p) => p.f === f));
      const list = have.length ? have : G.photos.slice(0, 5).map((p) => p.f);
      strip.innerHTML = list
        .map((f, i) => `<img class="reveal" style="--d:${i * 0.09}s" src="${IMG(f)}" alt="Photograph" loading="lazy">`)
        .join("");
    }
    const artStrip = $("#artStrip");
    if (artStrip) {
      artStrip.innerHTML = G.art
        .map((a, i) => `<img class="reveal" style="--d:${i * 0.1}s;flex:${(a.w / a.h).toFixed(3)}" src="${IMG(a.f)}" alt="${a.title || "Painting " + (i + 1)}" loading="lazy">`)
        .join("");
    }

    const label = {
      architecture: () => {
        const n = $$('[data-panel="architecture"] .card').length;
        return pad(n) + (n === 1 ? " project" : " projects");
      },
      photography: () => G.photos.length + " frames",
      art: () => G.art.length + " paintings",
    };
    const setCount = (name) => { if (count) count.textContent = label[name](); };
    setCount("architecture");
    watch();

    let current = "architecture";
    const show = (name) => {
      panels.forEach((p) => {
        const on = p.dataset.panel === name;
        p.hidden = !on;
        $$(".reveal, .curtain", p).forEach((el) => el.classList.remove("in"));
      });
      void panelsBox.offsetWidth;
      requestAnimationFrame(() => {
        panelsBox.classList.remove("switching");
        const active = $(`.panel[data-panel="${name}"]`);
        $$(".reveal", active).forEach((el, i) => {
          el.style.setProperty("--d", i * 0.08 + "s");
          el.classList.add("in");
        });
        $$(".curtain", active).forEach((el) => el.classList.add("in"));
      });
      setCount(name);
    };

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.tab;
        if (name === current) return;
        current = name;
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        panelsBox.classList.add("switching");
        setTimeout(() => show(name), 350);
      });
    });
  } else {
    watch();
  }

  // ============================================================
  // PHOTOGRAPHY PAGE
  // ============================================================
  const hs = $("#hs");
  if (hs) {
    document.body.classList.add("dark");
    const photos = G.photos;
    const track = $(".hs-track", hs);
    const bg = $(".hs-bg", hs);
    const curEl = $("#hsCur");
    const bar = $("#hsBar i");

    $("#photoCount") && ($("#photoCount").textContent = photos.length + " frames");

    track.innerHTML = photos
      .map((p, i) => {
        const meta = [p.title, p.place, p.year].filter(Boolean).join("   ");
        return `<figure class="fr" style="--ar:${p.w}/${p.h}" tabindex="0" role="button" aria-label="Open photograph ${i + 1}">
          <div class="fr-img"><img src="${IMG(p.f)}" alt="${p.title || "Photograph " + (i + 1)}" ${i > 5 ? 'loading="lazy"' : ""} decoding="async"></div>
          <figcaption><span>${pad(i + 1)}</span><span>${meta}</span></figcaption>
        </figure>`;
      })
      .join("");

    const frames = $$(".fr", hs);
    frames.forEach((f, i) => {
      f.addEventListener("click", () => lbOpen(photos, i));
      f.addEventListener("keydown", (e) => { if (e.key === "Enter") lbOpen(photos, i); });
    });

    const desk = matchMedia("(min-width: 820px)");
    const size = () => {
      if (!desk.matches) { hs.style.height = ""; track.style.transform = ""; return; }
      hs.style.height = track.offsetWidth - innerWidth + innerHeight + "px";
    };
    size();
    addEventListener("resize", size);
    addEventListener("load", size);
    desk.addEventListener("change", size);

    let tx = 0;
    ticks.push(() => {
      if (!desk.matches) return;
      const r = hs.getBoundingClientRect();
      const dist = hs.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / dist));
      const max = Math.max(0, track.offsetWidth - innerWidth);
      tx += (p * max - tx) * 0.1;
      track.style.transform = `translate3d(${-tx}px,0,0)`;
      bg.style.transform = `translate3d(${-tx * 0.4}px,-50%,0)`;
      bar.style.transform = `scaleX(${p})`;

      let best = 0, bestD = Infinity;
      frames.forEach((f, i) => {
        const b = f.getBoundingClientRect();
        const c = b.left + b.width / 2;
        const d = Math.abs(c - innerWidth / 2);
        if (d < bestD) { bestD = d; best = i; }
        if (b.right > -200 && b.left < innerWidth + 200) {
          f.firstElementChild.firstElementChild.style.transform =
            `translate3d(${((c - innerWidth / 2) / innerWidth) * -9}%,0,0) scale(1.15)`;
        }
      });
      curEl.textContent = pad(best + 1) + " / " + pad(photos.length);
    });

    // giant title slides sideways as you scroll
    const title = $(".p-hero h1");
    ticks.push(() => {
      const y = Math.min(scrollY, innerHeight * 1.2);
      title.style.transform = `translate3d(${-y * 0.45}px,0,0)`;
    });

    // contact sheet
    const sheet = $("#sheet");
    sheet.innerHTML = photos
      .map((p, i) => `<button type="button" class="reveal" style="--d:${(i % 8) * 0.04}s" aria-label="Open photograph ${i + 1}"><img src="${IMG(p.f)}" alt="" loading="lazy"></button>`)
      .join("");
    $$("button", sheet).forEach((b, i) => b.addEventListener("click", () => lbOpen(photos, i)));
    watch(sheet);
  }

  // ============================================================
  // ART PAGE
  // ============================================================
  const pieces = $("#pieces");
  if (pieces) {
    const art = G.art;
    $("#artCount") && ($("#artCount").textContent = art.length + " paintings");
    pieces.innerHTML = art
      .map((a, i) => {
        const meta = [a.title && `<b>${a.title}</b>`, a.medium, a.year].filter(Boolean).join("</span><span>");
        return `<section class="piece" data-tint="${a.tint}">
          <figure>
            <div class="mat"><img src="${IMG(a.f)}" alt="${a.title || "Painting " + (i + 1)}" width="${a.w}" height="${a.h}"></div>
            <figcaption class="reveal"><span>${i + 1} / ${art.length}</span>${meta ? "<span>" + meta + "</span>" : ""}</figcaption>
          </figure>
        </section>`;
      })
      .join("");

    const heroA = $(".a-hero");
    const tintIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const t = e.target.dataset.tint;
          if (t) document.body.style.setProperty("--bg", t);
          else document.body.style.removeProperty("--bg");
          if (e.target.classList.contains("piece")) e.target.classList.add("in");
        });
      },
      { threshold: 0.5 }
    );
    $$(".piece", pieces).forEach((p, i) => {
      tintIO.observe(p);
      $("img", p).addEventListener("click", () => lbOpen(art, i));
    });
    if (heroA) tintIO.observe(heroA);
    watch(pieces);

    const word = $(".a-hero h1");
    ticks.push(() => {
      const y = Math.min(scrollY, innerHeight);
      word.style.transform = `translate3d(${-y * 0.3}px,0,0)`;
    });
  }

  // ---------- Always-visible exit buttons (photography and art pages) ----------
  if (hs || pieces) {
    const bar = document.createElement("div");
    bar.className = "exit";
    bar.innerHTML =
      (hs ? '<button type="button" class="pill" id="skip">skip to all frames</button>' : "") +
      '<a class="pill" href="index.html#work">back to work</a>';
    document.body.appendChild(bar);
    const skip = $("#skip", bar);
    if (skip) {
      skip.addEventListener("click", () => {
        const target = $("#sheet").closest("section");
        if (lenis) lenis.scrollTo(target, { duration: 2, offset: -20 });
        else target.scrollIntoView({ behavior: "smooth" });
      });
    }
  }

  // ---------- Page fade between pages ----------
  $$("a[href]").forEach((link) => {
    const url = new URL(link.href, location.href);
    const internal = url.origin === location.origin;
    const samePageAnchor = url.pathname === location.pathname && url.hash;
    if (!internal || samePageAnchor || link.target === "_blank") return;
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(() => (window.location = link.href), 420);
    });
  });

  addEventListener("pageshow", (e) => {
    if (e.persisted) document.body.classList.remove("leaving");
  });

  // mark the current nav link
  $$(".nav a").forEach((a) => {
    const u = new URL(a.href);
    if (u.pathname === location.pathname && !u.hash) a.classList.add("active");
  });
})();
