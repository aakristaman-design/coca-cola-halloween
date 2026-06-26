/* =================================================================
   COCA-COLA CREATIONS: HALLOWEEN  —  main.js
   Phase 1: film player (always on).
   Phase 2: Lenis smooth scroll + GSAP/ScrollTrigger motion. All motion
   is skipped when prefers-reduced-motion is set OR a CDN failed to load
   (the .js-motion class is stripped so the static layout shows).
   ================================================================= */

(function () {
  "use strict";

  var html = document.documentElement;
  var prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  var hasST = typeof window.ScrollTrigger !== "undefined";
  var motionOn = !prefersReducedMotion && hasGSAP && hasST;
  var isMobile = matchMedia("(max-width: 760px)").matches;

  // If motion can't run, reveal everything (drop the armed initial states).
  if (!motionOn) html.classList.remove("js-motion");

  /* ---------------------------------------------------------------
     FILM PLAYER — lazy source, custom button, no native chrome.
     --------------------------------------------------------------- */
  function initFilm() {
    var stage = document.querySelector(".film__stage");
    if (!stage) return;
    var video = stage.querySelector(".film__video");
    var button = stage.querySelector(".film__play");
    if (!video || !button) return;
    var loaded = false;

    function ensureSource() {
      if (loaded) return;
      if (video.dataset.src) {
        video.src = video.dataset.src;
        video.load();
      }
      loaded = true;
    }
    function play() {
      ensureSource();
      var p = video.play();
      if (p && p.then) {
        p.then(function () { button.classList.add("is-hidden"); })
         .catch(function () { button.classList.remove("is-hidden"); });
      } else {
        button.classList.add("is-hidden");
      }
    }
    button.addEventListener("click", play);
    video.addEventListener("click", function () {
      if (video.paused) play();
      else { video.pause(); button.classList.remove("is-hidden"); }
    });
    video.addEventListener("ended", function () { button.classList.remove("is-hidden"); });
  }

  /* ---------------------------------------------------------------
     SMOOTH SCROLL (Lenis) wired into the GSAP ticker + ScrollTrigger.
     --------------------------------------------------------------- */
  var lenis = null;
  function initSmoothScroll() {
    if (typeof window.Lenis === "undefined") return;
    lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      touchMultiplier: 1.4
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    // in-page anchors ride Lenis
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (!id || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0, duration: 1.2 });
      });
    });
  }

  /* ---------------------------------------------------------------
     HERO — eyebrow/title rise, cans assemble from below the ledge,
     gentle background parallax.
     --------------------------------------------------------------- */
  function initHero() {
    var cans = gsap.utils.toArray(".hero__can");
    // cans are centred horizontally via translateX(-50%) in CSS; hand to GSAP
    gsap.set(cans, { xPercent: -50 });

    // One-time entrance, independent of scroll: eyebrow + title rise, then each
    // can settles from +30px below its resting position (no big offset). Cans
    // rest with no vertical transform.
    // Split hero title into individual character spans for type-in effect.
    // 2026 studio style: near-instant per-char reveal, weighted stagger,
    // no cursor blink — reads as precision reveal, not terminal typewriter.
    var titleEl = document.querySelector(".hero__title");
    if (titleEl) {
      var rawHTML = titleEl.innerHTML;
      // Preserve <br> tags; split everything else into char spans
      var splitHTML = rawHTML.replace(/(<br\s*\/?>)|([^<])/g, function(match, br, ch) {
        if (br) return br;
        if (ch === ' ') return '<span class="title-char" style="display:inline-block;opacity:0;white-space:pre"> </span>';
        return '<span class="title-char" style="display:inline-block;opacity:0;transform:translateY(12px)">' + ch + '</span>';
      });
      titleEl.innerHTML = splitHTML;
      titleEl.style.opacity = '1';
      titleEl.style.transform = 'none';
    }
    var chars = document.querySelectorAll(".title-char");

    var intro = gsap.timeline({ defaults: { ease: "power2.out" } });
    intro
      .to(".hero__eyebrow", { opacity: 1, y: 0, duration: 0.7 }, 0.1)
      .to(chars, {
          opacity: 1, y: 0,
          duration: 0.04,
          stagger: { each: 0.032, ease: "none" },
          ease: "none"
        }, 0.4)
      .fromTo(cans,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.0, stagger: 0.15, ease: "power2.out" },
        0.6)
      .fromTo(".hero__can-shadow",
        { opacity: 0 },
        { opacity: 1, duration: 1.0, stagger: 0.15, ease: "power2.out" },
        0.7);

    // Hero content: blur + fade out as hero scrolls away (fog dissolve effect)
    gsap.to(".hero__content", {
      opacity: 0,
      filter: "blur(14px)",
      y: -30,
      ease: "power2.in",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "38% top",
        scrub: 1
      }
    });

    // Three-layer parallax as the hero scrolls away:
    //   sky ~0.2x (slowest, lags down) · ledge ~0.5x (mid) · cans ~1x (rise, fastest).
    // The cans' drift runs on the .hero__cans CONTAINER so it never fights the
    // entrance tween above and sets no visible initial offset on the cans.
    // Each tween needs its OWN scrollTrigger config object (sharing one tangles
    // ScrollTrigger and the scrub won't drive).
    if (!isMobile) {
      gsap.to(".hero__sky", {
        y: 70, scale: 1.06, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
      gsap.to(".hero__ledge", {
        y: 40, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
      gsap.to(".hero__cans", {
        y: -44, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
    }
  }

  /* ---------------------------------------------------------------
     FALLING LEAVES — generated per .section-leaves container, each leaf
     randomised (size / x / opacity / depth-rate / rotation) so the field
     reads as layered depth. ScrollTrigger scrubs y-drift + gentle spin.
     --------------------------------------------------------------- */
  function initLeaves() {
    var TOTAL = 10;                          // leaf-1.png … leaf-10.png
    var base = isMobile ? 44 : 86;           // base width before per-leaf scale
    gsap.utils.toArray(".section-leaves").forEach(function (container) {
      var count = parseInt(container.getAttribute("data-leaves"), 10) || 0;
      var host = container.closest(".hero, .film, .payoff") || container.parentElement;
      var isHero = host.classList.contains("hero");
      var made = [];
      for (var i = 0; i < count; i++) {
        var img = document.createElement("img");
        img.src = "assets/leaf-" + (1 + Math.floor(Math.random() * TOTAL)) + ".png";
        img.alt = "";
        img.className = "leaf";
        img.decoding = "async";
        var scale = 0.4 + Math.random() * 0.7;                         // 0.4–1.1×
        img.style.width = Math.round(base * scale) + "px";
        img.style.left = (Math.random() * 112 - 6).toFixed(1) + "%";   // -6%–106% (some off-screen)
        img.style.top = (Math.random() * 86 + 2).toFixed(1) + "%";
        img.style.opacity = "1";   // full opacity per direction
        container.appendChild(img);
        made.push({
          el: img,
          rate: 0.3 + Math.random() * 0.6,                             // 0.3–0.9× depth
          rot0: Math.random() * 360,
          rot: (5 + Math.random() * 10) * (Math.random() < 0.5 ? -1 : 1) // ±5–15°
        });
      }
      made.forEach(function (L) {
        gsap.set(L.el, { rotation: L.rot0 });
        gsap.to(L.el, {
          y: L.rate * 230,                                             // 69–207px drift by depth
          rotation: L.rot0 + L.rot,
          ease: "none",
          scrollTrigger: {
            trigger: host,
            start: isHero ? "top top" : "top bottom",
            end: "bottom top",
            scrub: true
          }
        });
      });
    });
  }

  /* ---------------------------------------------------------------
     WEB SVGs — inline them so the strokes can self-draw. Falls back to
     a simple opacity reveal if a fetch fails.
     --------------------------------------------------------------- */
  function setupWebs() {
    var imgs = gsap.utils.toArray(".flavor__web");
    return Promise.all(imgs.map(function (img) {
      var src = img.getAttribute("src");
      return fetch(src)
        .then(function (r) { return r.text(); })
        .then(function (txt) {
          var tmp = document.createElement("div");
          tmp.innerHTML = txt.trim();
          var svg = tmp.querySelector("svg");
          if (!svg) throw new Error("no svg");
          svg.setAttribute("class", "flavor__web");
          svg.setAttribute("aria-hidden", "true");
          img.replaceWith(svg);
          var strokes = svg.querySelectorAll("line, path, polyline, polygon, circle");
          strokes.forEach(function (s) {
            var len;
            try { len = s.getTotalLength(); } catch (e) { len = 0; }
            if (len) {
              s.style.strokeDasharray = len;
              s.style.strokeDashoffset = len;
            }
          });
          gsap.set(svg, { opacity: 1 }); // strokes hidden by dashoffset
          return { svg: svg, strokes: strokes };
        })
        .catch(function () {
          // keep the <img>; it'll just fade in via the section timeline
          return { svg: img, strokes: [] };
        });
    }));
  }

  /* ---------------------------------------------------------------
     FLAVOR SECTIONS — per-section reveal timeline + scrubbed glow
     cross-fade + a gentle can scale/rotate and drip melt on scroll.
     --------------------------------------------------------------- */
  function initFlavors() {
    gsap.utils.toArray(".flavor").forEach(function (section) {
      var q = section.querySelector.bind(section);
      var can = q(".flavor__can");
      var graphic = q(".flavor__graphic");
      var web = q(".flavor__web"); // now an <svg> (or <img> fallback)
      var threadLine = q(".flavor__thread-line");
      var spider = q(".flavor__spider");
      var drip = q(".flavor__drip");
      var reveals = section.querySelectorAll(".flavor__seal, .flavor__eyebrow, .flavor__name, .flavor__copy");
      var webStrokes = web ? web.querySelectorAll("line, path, polyline, polygon, circle") : [];

      // --- entrance (plays once when the section scrolls in) ---
      var tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: { trigger: section, start: "top 62%" }
      });
      tl.to(can, { opacity: 1, duration: 1.1, ease: "power2.out" }, 0)
        .from(can, { scale: 0.84, yPercent: 6, duration: 1.3, ease: "power3.out" }, 0)
        .to(graphic, { opacity: 0.16, duration: 1.6, ease: "power2.out" }, 0.05)
        .to(reveals, { opacity: 1, y: 0, duration: 0.95, stagger: 0.12 }, 0.15);

      if (webStrokes.length) {
        tl.to(webStrokes, { strokeDashoffset: 0, duration: 1.2, ease: "power2.out", stagger: 0.05 }, 0.2);
      } else if (web) {
        tl.to(web, { opacity: 0.85, duration: 0.9 }, 0.2);
      }
      if (threadLine) tl.to(threadLine, { scaleY: 1, duration: 0.7, ease: "power2.inOut" }, 0.25);
      if (spider) tl.fromTo(spider, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, 0.55);

      // --- scrubbed glow bloom: dim -> bright at centre -> dim (cross-fade) ---
      gsap.timeline({
        scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true }
      })
        .fromTo(section, { "--glow-a": 0.08 }, { "--glow-a": 0.42, ease: "power1.out", duration: 0.5 })
        .to(section, { "--glow-a": 0.08, ease: "power1.in", duration: 0.5 });

      // --- gentle can float through the section (upright, no tilt) ---
      gsap.fromTo(can,
        { yPercent: 4, scale: 0.98 },
        { yPercent: -4, scale: 1.04, ease: "none",
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1 } });

      // --- drip draws DOWNWARD as the section's bottom enters: one-shot
      //     clipPath reveal (rect slides from -H to 0, sweeping top->bottom).
      //     Not scrubbed — a 1.2s power2.inOut feels like it's actually dripping. ---
      if (drip) {
        var revealRect = drip.querySelector("rect.drip-reveal");
        if (revealRect) {
          var dh = parseFloat(revealRect.getAttribute("height")) || 1500;
          gsap.fromTo(revealRect,
            { attr: { y: -dh } },
            { attr: { y: 0 }, duration: 1.2, ease: "power2.inOut",
              scrollTrigger: { trigger: section, start: "bottom 90%" } });
        }
      }
    });
  }

  /* ---------------------------------------------------------------
     CONCEPT / FILM / PAYOFF reveals
     --------------------------------------------------------------- */
  function initSimpleReveals() {
    gsap.to(".beat__lockup", { opacity: 1, y: 0, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: ".beat", start: "top 65%" } });
    gsap.to(".beat__line", { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", delay: 0.12,
      scrollTrigger: { trigger: ".beat", start: "top 65%" } });

    gsap.to(".film__stage", { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: "power3.out",
      scrollTrigger: { trigger: ".film", start: "top 70%" } });
    gsap.to(".film__caption", { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", delay: 0.15,
      scrollTrigger: { trigger: ".film", start: "top 70%" } });

    var payoffTL = gsap.timeline({ scrollTrigger: { trigger: ".payoff", start: "top 60%" },
      defaults: { ease: "power3.out" } });
    payoffTL
      .to(".payoff__title", { opacity: 1, y: 0, duration: 1.1 }, 0)
      .to(".payoff__list", { opacity: 1, y: 0, duration: 0.8 }, 0.25)
      .to(".payoff__sub", { opacity: 1, y: 0, duration: 0.8 }, 0.35)
      .fromTo(".payoff__can",
        { opacity: 0, y: 60 },
        { opacity: 1, y: 0, duration: 1.1, stagger: 0.14, ease: "power3.out" }, 0.2);
  }

  /* ---------------------------------------------------------------
     PARTICLES — one canvas per flavor, single rAF loop, only the
     in-view fields draw. Counts + DPR capped for performance.
     Potion = purple field with green-tinted highlights.
     --------------------------------------------------------------- */
  function initParticles() {
    var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    var systems = [];
    var running = false;

    gsap.utils.toArray(".flavor__particles").forEach(function (canvas) {
      var ctx = canvas.getContext("2d");
      var section = canvas.closest(".flavor");
      var cs = getComputedStyle(section);
      var accent = cs.getPropertyValue("--accent-rgb").trim() || "255,255,255";
      var glow = cs.getPropertyValue("--glow-rgb").trim() || accent;
      var isPotion = section.classList.contains("flavor--potion");
      var sys = { canvas: canvas, ctx: ctx, parts: [], w: 0, h: 0, active: false, t: Math.random() * 1000 };

      function build() {
        var w = canvas.clientWidth, h = canvas.clientHeight;
        sys.w = w; sys.h = h;
        canvas.width = Math.round(w * DPR);
        canvas.height = Math.round(h * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        var cap = w < 760 ? 50 : 120;
        var count = Math.max(24, Math.min(cap, Math.round((w * h) / 14000)));
        sys.parts = [];
        for (var i = 0; i < count; i++) {
          // potion: ~70% purple field, ~30% green highlights
          var col = isPotion ? (Math.random() < 0.3 ? accent : glow) : accent;
          sys.parts.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.6 + Math.random() * 1.9,
            sp: 0.05 + Math.random() * 0.28,        // upward drift
            sway: 0.2 + Math.random() * 0.7,
            ph: Math.random() * Math.PI * 2,
            a: 0.12 + Math.random() * 0.45,
            col: col
          });
        }
      }

      var ro = ("ResizeObserver" in window) ? new ResizeObserver(build) : null;
      if (ro) ro.observe(canvas); else build();
      build();

      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { sys.active = e.isIntersecting; });
      }, { rootMargin: "10% 0px" });
      io.observe(canvas);

      systems.push(sys);
    });

    function frame() {
      systems.forEach(function (sys) {
        if (!sys.active || !sys.w) return;
        var ctx = sys.ctx;
        sys.t += 0.016;
        // scroll parallax: shift the field opposite to the section's travel
        var rect = sys.canvas.getBoundingClientRect();
        var par = -(rect.top / window.innerHeight) * 26;
        ctx.clearRect(0, 0, sys.w, sys.h);
        for (var i = 0; i < sys.parts.length; i++) {
          var p = sys.parts[i];
          p.y -= p.sp;
          var px = p.x + Math.sin(sys.t * 0.6 + p.ph) * p.sway;
          var py = p.y + par;
          // wrap
          if (py < -4) { p.y += sys.h + 8; }
          py = ((py % (sys.h + 8)) + (sys.h + 8)) % (sys.h + 8);
          var tw = 0.6 + 0.4 * Math.sin(sys.t * 1.7 + p.ph);
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(" + p.col + "," + (p.a * tw).toFixed(3) + ")";
          ctx.fill();
        }
      });
      requestAnimationFrame(frame);
    }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  /* ---------------------------------------------------------------
     BOOT
     --------------------------------------------------------------- */
  function init() {
    initFilm();
    if (!motionOn) return;

    gsap.registerPlugin(ScrollTrigger);
    initSmoothScroll();
    initHero();
    initLeaves();
    initSimpleReveals();

    // webs must be inlined before their draw timelines are built
    setupWebs().then(function () {
      initFlavors();
      initParticles();
      ScrollTrigger.refresh();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.__CREATIONS__ = { get lenis() { return lenis; }, motionOn: motionOn };
})();
