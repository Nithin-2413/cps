/* ==========================================================================
   Airline Engineers — site behaviour
   Vanilla JS. No dependencies. Each module exits silently if its markup is
   absent, so one file safely serves all 12 pages.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function on(el, evt, fn, opts) { if (el) el.addEventListener(evt, fn, opts); }

  var ICON_UP = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  var ICON_ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16M11 8.5v5M8.5 11h5"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
  var ICON_ERR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>';

  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- Shared scroll dispatcher ----------
     Four features used to attach a scroll listener apiece, each with its own
     rAF-throttle flag. They now share one passive listener and one animation
     frame per scroll, and each module keeps only its own update function. */
  var scrollHandlers = [];
  var scrollQueued = false;

  function onScroll(fn) { scrollHandlers.push(fn); }

  function runScrollHandlers() {
    scrollQueued = false;
    for (var i = 0; i < scrollHandlers.length; i++) scrollHandlers[i]();
  }

  on(window, "scroll", function () {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(runScrollHandlers);
  }, { passive: true });

  /* ---------- Toasts ---------- */
  var toastHost = null;

  function toast(message, kind, silent) {
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.className = "toasts";
      if (!silent) {
        toastHost.setAttribute("role", "status");
        toastHost.setAttribute("aria-live", "polite");
      } else {
        toastHost.setAttribute("aria-hidden", "true");
      }
      document.body.appendChild(toastHost);
    }

    var el = document.createElement("div");
    el.className = "toast" + (kind === "error" ? " toast--error" : "");
    el.innerHTML = (kind === "error" ? ICON_ERR : ICON_OK) + "<span></span>";
    el.firstChild.nextSibling.textContent = message;
    toastHost.appendChild(el);

    window.setTimeout(function () {
      el.classList.add("is-out");
      window.setTimeout(function () { el.remove(); }, 280);
    }, 3600);
  }

  /* ---------- Header elevation on scroll ---------- */
  function initHeader() {
    var header = $(".site-header");
    if (!header) return;

    onScroll(function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    });

    header.classList.toggle("is-stuck", window.scrollY > 8);
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var toggle = $(".nav-toggle");
    var nav = $(".nav");
    if (!toggle || !nav) return;

    /* A transformed sticky header can make fixed drawers inherit the page scroll offset. */
    var headerRow = nav.parentNode;

    var scrim = $(".nav-scrim");
    var desktop = window.matchMedia("(min-width: 62rem)");

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("is-locked", open);
      nav.inert = !desktop.matches && !open;
      nav.setAttribute("aria-hidden", String(nav.inert));
      if (open) nav.scrollTop = 0;
    }

    on(toggle, "click", function () {
      var next = toggle.getAttribute("aria-expanded") !== "true";
      setOpen(next);
      if (next) {
        var first = $("a", nav);
        if (first) first.focus({ preventScroll: true });
      }
    });

    on(scrim, "click", function () { setOpen(false); });

    $$("a", nav).forEach(function (link) {
      on(link, "click", function () {
        if (!desktop.matches) setOpen(false);
      });
    });

    /* Keep Tab inside the drawer while it covers the page. */
    on(document, "keydown", function (e) {
      if (e.key !== "Tab" || toggle.getAttribute("aria-expanded") !== "true") return;

      var items = $$("a, button", nav).filter(function (el) { return el.offsetParent !== null; });
      if (!items.length) return;

      var first = items[0];
      var last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    on(document, "keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    function placeNav() {
      if (desktop.matches) headerRow.insertBefore(nav, toggle);
      else document.body.appendChild(nav);
      setOpen(false);
    }
    desktop.addEventListener("change", placeNav);
    placeNav();
  }

  /* ---------- Mark current page in nav ---------- */
  function initActiveNav() {
    var file = window.location.pathname.split("/").pop() || "index.html";
    if (!/\.html?$/i.test(file)) file = "index.html";

    $$(".nav-link").forEach(function (link) {
      var href = (link.getAttribute("href") || "").split("#")[0].split("/").pop();
      if (!link.hash && href === file) link.setAttribute("aria-current", "page");
    });
  }

  /* ---------- Scroll reveals ----------
     Reversible: content animates in as it arrives, and scrolling back up
     re-hides whatever has dropped below the viewport, so the effect can be
     replayed instead of firing once per element. */
  function initReveals() {
    // Image rows must be paintable immediately, even on a direct anchor jump.
    var items = $$("[data-reveal]").filter(function (el) {
      if (!el.matches("img") && !el.querySelector("img")) return true;
      el.classList.add("is-in");
      el.removeAttribute("data-reveal");
      return false;
    });
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var lastY = window.scrollY || window.pageYOffset || 0;
    var goingUp = false;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); return; }
        /* Only re-hide while the page is travelling upward. On the way down an
           element leaves through the top edge, and clearing it there would make
           the content the reader just passed flicker out of existence. */
        if (goingUp) entry.target.classList.remove("is-in");
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });

    items.forEach(function (el) {
      if (!el.style.getPropertyValue("--d")) {
        var sibs = $$("[data-reveal]", el.parentNode);
        el.style.setProperty("--d", Math.min(sibs.indexOf(el), 8) * 80 + "ms");
      }
      observer.observe(el);
    });

    onScroll(function () {
      var y = window.scrollY || window.pageYOffset || 0;
      if (y === lastY) return;
      goingUp = y < lastY;
      lastY = y;
    });
  }

  /* ---------- Animated stat counters ---------- */
  function initCounters() {
    var nums = $$("[data-count]");
    if (!nums.length) return;

    function render(el, value) {
      var decimals = parseInt(el.dataset.decimals || "0", 10);
      el.textContent =
        (el.dataset.prefix || "") +
        value.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
        (el.dataset.suffix || "");
    }

    function run(el) {
      var target = parseFloat(el.dataset.count);
      if (isNaN(target)) return;

      if (reduceMotion) { render(el, target); return; }

      var duration = 1400;
      var start = null;

      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        render(el, target * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)));
        if (p < 1) window.requestAnimationFrame(step);
      }

      window.requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      nums.forEach(run);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    nums.forEach(function (el) {
      render(el, 0);
      observer.observe(el);
    });
  }

  /* ---------- Accordion (FAQ) ---------- */
  function initAccordion() {
    $$(".accordion").forEach(function (root) {
      var single = root.dataset.single === "true";
      var buttons = $$(".accordion__btn", root);

      buttons.forEach(function (btn) {
        on(btn, "click", function () {
          var expanded = btn.getAttribute("aria-expanded") === "true";

          if (single && !expanded) {
            buttons.forEach(function (other) {
              if (other === btn) return;
              other.setAttribute("aria-expanded", "false");
              var op = $("#" + other.getAttribute("aria-controls"), root);
              if (op) op.dataset.open = "false";
            });
          }

          btn.setAttribute("aria-expanded", String(!expanded));
          var panel = $("#" + btn.getAttribute("aria-controls"), root);
          if (panel) panel.dataset.open = String(!expanded);
        });
      });
    });
  }

  /* ---------- Hero canvas: drifting blueprint network ---------- */
  function initHeroCanvas() {
    var canvas = $(".hero__canvas");
    if (!canvas || reduceMotion) return;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    /* Take the line/node colours from the page theme so the canvas follows the
       company's palette instead of always drawing in blue. */
    var palette = { line: "120,170,255", node: "150,195,255" };
    try {
      var cs = window.getComputedStyle(document.body);
      var line = cs.getPropertyValue("--brand-200").trim();
      var node = cs.getPropertyValue("--brand-accent").trim();
      var toRgb = function (hex) {
        var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!m) return null;
        return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)].join(",");
      };
      var rgbLine = toRgb(line);
      var rgbNode = toRgb(node);
      if (rgbLine) palette.line = rgbLine;
      if (rgbNode) palette.node = rgbNode;
    } catch (e) { /* keep defaults */ }

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, nodes = [], raf = null, visible = true;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var density = Math.round((w * h) / 34000);
      var count = Math.max(16, Math.min(density, 64));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.6 + 0.9
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -20) n.x = w + 20;
        if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        if (n.y > h + 20) n.y = -20;

        for (var j = i + 1; j < nodes.length; j++) {
          var m = nodes[j];
          var dx = n.x - m.x;
          var dy = n.y - m.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 26000) {
            ctx.strokeStyle = "rgba(" + palette.line + "," + ((1 - d2 / 26000) * 0.16).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = "rgba(" + palette.node + ",0.5)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = visible ? window.requestAnimationFrame(draw) : null;
    }

    function start() { if (raf === null) raf = window.requestAnimationFrame(draw); }

    function stop() {
      if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; }
    }

    var resizeTimer;
    on(window, "resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 200);
    });

    on(document, "visibilitychange", function () {
      visible = !document.hidden;
      if (visible) start(); else stop();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visible = entry.isIntersecting && !document.hidden;
          if (visible) start(); else stop();
        });
      }, { threshold: 0 }).observe(canvas);
    }

    resize();
    start();
  }

  /* ---------- Contact form ---------- */
  function initForm() {
    var form = $("#enquiry-form");
    if (!form) return;

    var status = $(".form__status", form);
    var emailRe = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
    /* ICON_OK / ICON_ERR are shared from the top of this file. The local copies
       that used to live here were missing aria-hidden, so the icons were exposed
       to assistive tech as unlabelled graphics. */

    function fieldOf(input) { return input.closest(".field"); }

    function setError(input, message) {
      var wrap = fieldOf(input);
      if (!wrap) return true;
      var slot = $(".field__error", wrap);
      wrap.classList.toggle("has-error", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (slot) slot.textContent = message || "";
      return !message;
    }

    function validate(input) {
      var value = (input.value || "").trim();
      var label = input.dataset.label || "This field";

      if (input.required && !value) return setError(input, label + " is required.");
      if (value && input.type === "email" && !emailRe.test(value)) return setError(input, "Enter a valid email address.");
      if (value && input.type === "tel" && value.replace(/[^\d]/g, "").length < 7) return setError(input, "Enter a valid phone number.");
      if (value && input.tagName === "TEXTAREA" && value.length < 20) return setError(input, "Please add a little more detail (20+ characters).");

      return setError(input, "");
    }

    var inputs = $$("input, textarea, select", form).filter(function (el) { return el.type !== "checkbox"; });

    /* The message field has a 20-character minimum, so show the count as the
       user types rather than only reporting the error on submit. */
    var ta = $("textarea", form);
    var equipment = new URLSearchParams(location.search).get("equipment");
    if (ta && !ta.value && equipment) {
      ta.value = "Please confirm availability and pricing for " + equipment.slice(0, 120) + ".";
    }
    var counter = null;

    function updateCount() {
      if (!counter) return;
      var n = (ta.value || "").trim().length;
      counter.textContent = n < 20 ? n + " / 20 min" : n + " characters";
      counter.classList.toggle("is-ok", n >= 20);
    }

    if (ta) {
      var taWrap = fieldOf(ta);
      if (taWrap) {
        counter = document.createElement("span");
        counter.className = "field__count";
        taWrap.appendChild(counter);
        updateCount();
      }
    }

    inputs.forEach(function (input) {
      on(input, "blur", function () { validate(input); });
      on(input, "input", function () {
        var wrap = fieldOf(input);
        if (wrap && wrap.classList.contains("has-error")) validate(input);
      });
    });

    if (ta) on(ta, "input", updateCount);

    form.noValidate = true;
    const send = form.querySelector('[type="submit"]');
    send.before(status);
    on(form, "submit", async function (e) {
      e.preventDefault();

      var ok = true, firstBad = null;

      inputs.forEach(function (input) {
        var valid = validate(input);
        if (!valid && !firstBad) firstBad = input;
        ok = ok && valid;
      });

      function fail(msg) {
        if (!status) return;
        status.dataset.state = "error";
        status.innerHTML = ICON_ERR + "<span>" + msg + "</span>";
        status.classList.add("is-visible");
      }

      var consent = $("#consent", form);
      if (consent && !consent.checked) {
        consent.focus();
        fail("Please confirm that we may contact you about this enquiry.");
        return;
      }

      if (!ok) {
        fail("Some details need attention — please check the highlighted fields.");
        if (firstBad) firstBad.focus();
        return;
      }

      if (send.disabled) return;
      send.disabled = true;
      status.textContent = "Sending your enquiry…";
      status.dataset.state = "pending";
      status.classList.add("is-visible");
      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form)
        });
        if (!response.ok || !(await response.json()).success) {
          fail("Your enquiry could not be sent. Please retry or call +91 90003 45216.");
          return;
        }
        form.reset();
        updateCount();
        status.dataset.state = "ok";
        status.textContent = "Thank you. Your enquiry has been sent.";
      } catch {
        fail("We could not confirm delivery. Your details are still here. Please call +91 90003 45216 for help.");
      } finally {
        send.disabled = false;
      }
    });
  }

  /* ---------- Copy to clipboard ---------- */
  function initCopy() {
    $$("[data-copy]").forEach(function (btn) {
      on(btn, "click", function () {
        var text = btn.dataset.copy;

        function done() {
          var label = btn.querySelector("[data-copy-label]") || btn;
          var original = label.textContent;
          label.textContent = "Copied";
          window.setTimeout(function () { label.textContent = original; }, 1600);
          toast("Copied to clipboard");
        }

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(done).catch(function () {});
        } else {
          var helper = document.createElement("textarea");
          helper.value = text;
          helper.setAttribute("readonly", "");
          helper.style.position = "absolute";
          helper.style.left = "-9999px";
          document.body.appendChild(helper);
          helper.select();
          try { document.execCommand("copy"); done(); } catch (err) { /* unavailable */ }
          document.body.removeChild(helper);
        }
      });
    });
  }

  /* ---------- Footer year ---------- */
  function initYear() {
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------- Smooth in-page anchors ---------- */
  function initAnchors() {
    on(document, "click", function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;

      var hash = link.getAttribute("href");
      if (!hash || hash === "#") return;

      var target = document.getElementById(hash.slice(1));
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });

      if (history.replaceState) history.replaceState(null, "", hash);
    });
  }

  /* ---------- Reading progress + back to top ---------- */
  function initScrollChrome() {
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<span class="scroll-progress__bar"></span>';
    document.body.appendChild(bar);

    var fill = $(".scroll-progress__bar", bar);

    var toTop = document.createElement("button");
    toTop.type = "button";
    toTop.className = "to-top";
    toTop.setAttribute("aria-label", "Back to top");
    toTop.innerHTML = ICON_UP;
    document.body.appendChild(toTop);

    function update() {
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - window.innerHeight;
      var p = scrollable > 4 ? Math.min(Math.max(window.scrollY, 0) / scrollable, 1) : 0;

      fill.style.setProperty("--p", p.toFixed(4));
      bar.classList.toggle("is-on", p > 0.002);
      toTop.classList.toggle("is-on", window.scrollY > 420);
    }

    onScroll(update);
    on(window, "resize", update);

    on(toTop, "click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });

    update();
  }

  /* ---------- Scrollspy ---------- */
  function initScrollSpy() {
    var file = window.location.pathname.split("/").pop() || "index.html";

    var pairs = $$(".nav-link").map(function (link) {
      var href = link.getAttribute("href") || "";
      var hash = href.indexOf("#");
      if (hash < 1) return null;
      if (href.slice(0, hash).split("/").pop() !== file) return null;
      var id = href.slice(hash + 1);
      var section = document.getElementById(id);
      return section ? { link: link, section: section } : null;
    }).filter(Boolean);

    if (!pairs.length) return;

    function update() {
      var line = 140;
      var active = null;

      pairs.forEach(function (pair) {
        if (pair.section.getBoundingClientRect().top <= line) active = pair;
      });

      pairs.forEach(function (pair) {
        pair.link.classList.toggle("is-current", pair === active);
      });
    }

    onScroll(update);

    update();
  }

  /* ---------- Pointer tilt ---------- */
  function initTilt() {
    if (reduceMotion || !finePointer.matches) return;

    $$(".card, .product, .brand-card, .step, .pillar").forEach(function (card) {
      card.classList.add("tilt");

      var rect = null;
      var raf = null;

      function frame(e) {
        raf = null;
        if (!rect) rect = card.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          "perspective(1000px) rotateX(" + (-y * 4.5).toFixed(2) + "deg) rotateY(" +
          (x * 5.5).toFixed(2) + "deg) translateY(-6px)";
      }

      on(card, "pointerenter", function () {
        rect = card.getBoundingClientRect();
        card.classList.add("is-tilting");
      });

      on(card, "pointermove", function (e) {
        if (raf !== null) return;
        raf = window.requestAnimationFrame(function () { frame(e); });
      });

      on(card, "pointerleave", function () {
        if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; }
        rect = null;
        card.classList.remove("is-tilting");
        card.style.removeProperty("transform");
      });
    });
  }

  /* ---------- Cursor spotlight ---------- */
  function initSpotlight() {
    if (reduceMotion || !finePointer.matches) return;

    $$(".card, .product, .brand-card, .step, .pillar, .tl-item, .info").forEach(function (card) {
      if (window.getComputedStyle(card).position === "static") card.style.position = "relative";
      var raf = null;

      on(card, "pointermove", function (e) {
        if (raf !== null) return;
        raf = window.requestAnimationFrame(function () {
          raf = null;
          var r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          card.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
        });
      });
    });
  }

  /* ---------- Press ripple ---------- */
  function initRipple() {
    if (reduceMotion) return;

    on(document, "pointerdown", function (e) {
      var host = e.target.closest ? e.target.closest(".btn, .chip-filter, .to-top") : null;
      if (!host) return;

      var r = host.getBoundingClientRect();
      var size = Math.max(r.width, r.height);

      var dot = document.createElement("span");
      dot.className = "ripple";
      dot.style.width = size + "px";
      dot.style.height = size + "px";
      dot.style.left = (e.clientX - r.left) + "px";
      dot.style.top = (e.clientY - r.top) + "px";
      host.appendChild(dot);

      window.setTimeout(function () { dot.remove(); }, 660);
    });
  }

  /* ---------- Lazy media fade ---------- */
  function initMedia() {
    $$(".frame img, .product__figure img").forEach(function (img) {
      /* Match the frame's ratio to the picture so a portrait product shot is
         not letterboxed into a landscape box. Read from naturalWidth/Height so
         it also works for images whose markup carries no dimensions. */
      function adoptRatio() {
        var box = img.closest(".frame, .product__figure");
        if (!box || !img.naturalWidth || !img.naturalHeight) return;
        box.style.setProperty("--ar", img.naturalWidth + " / " + img.naturalHeight);
      }

      function reveal() {
        adoptRatio();
        img.classList.add("is-loaded");
      }

      if (img.complete && img.naturalWidth > 0) { reveal(); return; }


      on(img, "load", reveal);
      on(img, "error", reveal);
    });
  }

  /* ---------- Lightbox ---------- */
  function initLightbox() {
    var triggers = $$(".product__figure, .frame").filter(function (box) {
      return Boolean(box.querySelector("img"));
    });

    if (!triggers.length) return;

    var view = document.createElement("div");
    view.className = "lightbox";
    view.setAttribute("role", "dialog");
    view.setAttribute("aria-modal", "true");
    view.setAttribute("aria-label", "Enlarged image");
    view.innerHTML =
      '<button class="lightbox__close" type="button" aria-label="Close image viewer">' + ICON_CLOSE + "</button>" +
      '<figure class="lightbox__figure"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(view);

    var big = $("img", view);
    var caption = $("figcaption", view);
    var closeBtn = $(".lightbox__close", view);
    var opener = null;

    function open(src, alt, label) {
      opener = document.activeElement;
      big.src = src;
      big.alt = alt || "";
      caption.textContent = label || alt || "";
      caption.hidden = !caption.textContent;
      view.classList.add("is-open");
      document.body.classList.add("is-locked");
      /* visibility flips instantly on open (see .lightbox in style.css), so the
         close button is focusable right away. */
      closeBtn.focus();
    }

    function close() {
      if (!view.classList.contains("is-open")) return;
      view.classList.remove("is-open");
      document.body.classList.remove("is-locked");
      if (opener && opener.focus) opener.focus();
    }

    on(closeBtn, "click", close);
    on(view, "click", function (e) { if (e.target === view) close(); });

    on(document, "keydown", function (e) {
      if (e.key === "Escape") {
        if (view.classList.contains("is-open")) { e.preventDefault(); close(); }
        return;
      }

      if (e.key !== "Tab" || !view.classList.contains("is-open")) return;

      var focusable = $$("button, [href]", view).filter(function (el) { return el.offsetParent !== null; });
      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    triggers.forEach(function (box) {
      var img = $("img", box);
      var heading = box.parentNode ? box.parentNode.querySelector("h3") : null;
      var label = heading ? heading.textContent.trim() : "";

      box.classList.add("zoomable");
      box.setAttribute("tabindex", "0");
      box.setAttribute("role", "button");
      box.setAttribute("aria-label", "Enlarge image" + (label ? ": " + label : ""));
      box.insertAdjacentHTML("beforeend", '<span class="zoom-hint" aria-hidden="true">' + ICON_ZOOM + "</span>");

      function show() { open(img.currentSrc || img.src, img.alt, label); }

      on(box, "click", show);
      on(box, "keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        show();
      });
    });
  }

  /* ---------- Split heading reveal ---------- */
  function initSplitText() {
    if (reduceMotion) return;

    $$("h1, h2").forEach(function (head) {
      if (head.hasAttribute("data-split") || head.classList.contains("grad")) return;
      if (!head.closest("[data-reveal]") && !head.hasAttribute("data-reveal")) return;

      /* Only text-only headings are safe to split. Rebuilding from textContent would
         drop any child element, and a <br> contributes nothing to textContent, so
         the words on either side of it would silently merge. */
      var splittable = true;
      for (var i = 0; i < head.childNodes.length; i++) {
        var node = head.childNodes[i];
        if (node.nodeType === 3) continue;
        splittable = false;
        break;
      }
      if (!splittable) return;

      var words = (head.textContent || "").trim().split(/\s+/);
      if (words.length < 2) return;

      head.textContent = "";
      /* Attribute hook, not a class: ".split" is the two-column layout wrapper. */
      head.setAttribute("data-split", "");

      words.forEach(function (word, i) {
        var outer = document.createElement("span");
        outer.className = "split-w";

        var inner = document.createElement("span");
        inner.textContent = word;
        inner.style.setProperty("--wd", Math.min(i, 12) * 55 + "ms");

        outer.appendChild(inner);
        head.appendChild(outer);
        head.appendChild(document.createTextNode(" "));
      });
    });
  }

  /* ---------- Brand filter ---------- */
  function initBrandFilter() {
    var bar = $(".brand-filter");
    var grid = $(".brand-grid");
    if (!bar || !grid) return;

    var chips = $$(".chip-filter", bar);
    var cards = $$(".brand-card", grid);
    var empty = $(".brand-empty");
    if (!chips.length || !cards.length) return;

    chips.forEach(function (chip) {
      on(chip, "click", function () {
        var wanted = chip.dataset.filter;
        var shown = 0;

        chips.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === chip));
        });

        cards.forEach(function (card) {
          var cats = (card.dataset.cat || "").split(/\s+/);
          var match = wanted === "all" || cats.indexOf(wanted) > -1;
          card.hidden = !match;
          if (match) shown++;
        });

        if (empty) empty.hidden = shown > 0;
      });
    });
  }

  function boot() {
    initHeader();
    initNav();
    initActiveNav();
    initScrollChrome();
    initScrollSpy();
    initReveals();
    initSplitText();
    initCounters();
    initAccordion();



    initRipple();
    initMedia();
    initLightbox();
    initBrandFilter();
    initForm();
    initCopy();
    initYear();
    initAnchors();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
// Decode each distinct product asset once, including offscreen rail panels.
const preparedImages = new Set();
for (const image of document.images) {
  if (!image.src || !image.decode || preparedImages.has(image.src)) continue;
  preparedImages.add(image.src);
  image.decode().catch(() => preparedImages.delete(image.src));
}
