const { gsap, ScrollTrigger, animate, stagger } = window.director;
gsap.registerPlugin(ScrollTrigger);
const one = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const systemMotion = matchMedia("(prefers-reduced-motion:reduce)");
let optedIn = new URLSearchParams(location.search).get("motion") === "on";
try {
  if (optedIn) sessionStorage.setItem("motion", "on");
  optedIn = sessionStorage.getItem("motion") === "on";
} catch {}
const reduced = optedIn ? matchMedia("not all") : systemMotion;
const motionQuery = optedIn ? "all" : "(prefers-reduced-motion: no-preference)";
if (optedIn)
  for (const sheet of document.styleSheets) {
    if (!sheet.href || !sheet.href.startsWith(location.origin + "/")) continue;
    for (const rule of sheet.cssRules)
      if (rule.media?.mediaText.includes("prefers-reduced-motion: reduce"))
        rule.media.mediaText = "not all";
  }
if (systemMotion.matches) {
  const toggle = document.createElement("button");
  toggle.className = "motionToggle";
  toggle.textContent = optedIn ? "Reduce motion" : "Enable 3D scroll";
  toggle.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("motion", optedIn ? "off" : "on");
    try {
      sessionStorage.removeItem("motion");
    } catch {}
    location.assign(url.href);
  };
  document.body.append(toggle);
}
const clamp = (n) => Math.min(1, Math.max(0, n));
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const film = one(".film"),
  stage = one(".stage"),
  rail = one(".rail"),
  gallery = one(".showcase"),
  banner = one(".banner"),
  finale = one(".cta");
const scenes = all(".scene"),
  canvas = one(".stage canvas");
let time = 0,
  draw,
  angle = 0,
  focus = 0,
  spread = null,
  goal = null,
  request = 0,
  last = 0;
const stat = () => reduced.matches;
const playhead = { position: 0 };
const stops = all(".chapters button");
let current = -1;
const beats = [0, 15, 35, 50, 65, 85, 100];
const cue = [0, 0.25, 0.446, 0.59, 0.758, 0.978];
function jump(chapter) {
  const y =
    film.offsetTop + (film.offsetHeight - stage.offsetHeight) * cue[chapter];
  scrollTo({ top: y, behavior: reduced.matches ? "instant" : "smooth" });
}
if (film) {
  stops.forEach((b, i) => (b.onclick = () => jump(i)));
  gsap.matchMedia().add(motionQuery, () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        id: "rotor",
        trigger: film,
        start: "top top",
        end: () => "+=" + (film.offsetHeight - stage.offsetHeight),
        scrub: 0.16,
        invalidateOnRefresh: true,
      },
      defaults: { ease: "none" },
    });
    for (let i = 0; i < 6; i++)
      tl.to(
        playhead,
        { position: i + 1, duration: beats[i + 1] - beats[i], onUpdate: queue },
        beats[i],
      );
    tl.fromTo(
      ".depth",
      { scale: 1, xPercent: 0 },
      { scale: 1.7, xPercent: -13, duration: 50 },
      0,
    )
      .to(".depth", { scale: 1.1, xPercent: 5, duration: 50 }, 50)
      .fromTo(
        ".giant",
        { letterSpacing: "-.12em" },
        { letterSpacing: ".04em", duration: 35 },
        0,
      )
      .fromTo(".readout div", { scaleX: 0 }, { scaleX: 1, duration: 100 }, 0);
    gsap.fromTo(
      ".compare .shell",
      { clipPath: "inset(0% 0% 80% 0%)", yPercent: 16 },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        yPercent: 0,
        scrollTrigger: {
          trigger: ".compare",
          start: "top 95%",
          end: "top 20%",
          scrub: true,
        },
      },
    );
  });
}
function queue() {
  if (!request) request = requestAnimationFrame(frame);
}
function frame(now) {
  request = 0;
  const dt = Math.min(80, now - last);
  last = now;
  if (film) {
    const rect = film.getBoundingClientRect(),
      fixed = !stat();
    const end = finale.getBoundingClientRect();
    if (draw && fixed && end.top < innerHeight && end.bottom > 0) {
      if (canvas.parentNode !== finale) finale.prepend(canvas);
      finale.classList.add("live");
      const travel = clamp(
        (innerHeight - end.top) / (innerHeight + end.height),
      );
      draw(0.95 + travel * 0.47, travel * 2 - 0.9, 0, 0);
    } else if (canvas.parentNode === finale) {
      stage.querySelector(".giant").after(canvas);
      finale.classList.remove("live");
    }
    time = fixed ? playhead.position : 4;
    const chapter = Math.min(5, Math.floor(time));
    if (current !== chapter) {
      current = chapter;
      one(".readout span").textContent = "0" + (chapter + 1);
      stops.forEach((el, i) =>
        el.setAttribute("aria-current", String(i === chapter)),
      );
    }
    if (goal !== null) {
      spread += (goal - spread) * 0.22;
      if (Math.abs(goal - spread) > 0.002) queue();
      else spread = goal;
    }
    if (rect.bottom > 0 && rect.top < innerHeight) {
      const t = time;
      one(".tools").children[1].textContent =
        (spread ?? smooth((t - 4.4) / 0.55)) > 0.5
          ? "Assemble"
          : "Separate parts";
      if (fixed) {
        stage.style.setProperty(
          "--light",
          smooth((t - 1) / 2) * (1 - smooth(t - 4)),
        );
        stage.style.setProperty("--zoom", 1 + 0.2 * smooth(t * 1.6));
        stage.style.setProperty("--ink", draw ? 1 : 0);
        stage.style.setProperty(
          "--giant",
          Math.sin(Math.PI * clamp((t - 0.62) / 1.55)) +
            Math.sin(Math.PI * clamp((t - 2.95) / 1.1)),
        );
        one(".giant").textContent = t < 2.6 ? "AIR" : "AXIS";
        stage.style.setProperty(
          "--slide",
          (t < 2.6 ? 1.4 - t : 3.5 - t) * 26 + "vw",
        );
        stage.style.setProperty(
          "--hue",
          Math.sin(t * 1.45) * 22 - 36 * smooth(t - 4.85) + "deg",
        );
        scenes.forEach((el, i) => {
          const delta =
            i === 0
              ? Math.max(0, t - 0.5)
              : i === 5
                ? Math.min(0, t - 5.5)
                : t - i - 0.5;
          const entrance =
            i === 3 || i === 5 ? smooth((t - i - 0.29) / 0.22) : 1;
          const opacity =
            entrance * (1 - smooth((Math.abs(delta) - 0.32) / 0.22));
          el.style.clipPath =
            "inset(0 " +
            (delta < 0 ? (1 - opacity) * 100 : 0) +
            "% 0 " +
            (delta > 0 ? (1 - opacity) * 100 : 0) +
            "%)";
          el.style.opacity = Math.min(1, opacity * 2);
          el.inert = opacity < 0.35;
          el.style.transform =
            "perspective(900px) translate3d(" +
            -delta * 8 +
            "vw,0," +
            delta * 250 +
            "px)";
        });
      } else
        scenes.forEach((el) => {
          el.inert = false;
          el.style.cssText = "";
        });
      if (draw && fixed) draw(t, angle, focus, spread);
    }
    const g = gallery.getBoundingClientRect();
    rail.style.setProperty(
      "--move",
      fixed ? -200 * clamp(-g.top / (g.height - innerHeight)) + "%" : "0%",
    );
  }
  if (banner && !stat()) {
    const p = clamp(scrollY / banner.offsetHeight);
    banner.style.setProperty("--s", 1 + p * 0.12);
    banner.style.setProperty("--drop", p * 25 + "%");
    banner.style.setProperty("--cut", p * 14 + "%");
  }
  if (finale && !stat()) {
    const p = clamp(1 - finale.getBoundingClientRect().top / innerHeight);
    finale.style.setProperty("--radius", p * 95 + "%");
  }
}
if (film) {
  const tools = one(".tools"),
    buttons = tools.children,
    notes = one("#explain");
  const copy = [
    notes.textContent,
    "The shaft transfers torque from the drive to the rotor.",
    "Bearings support the shaft and keep the rotor aligned inside the housing.",
  ];
  all(".parts button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        one(".parts [aria-pressed=true]").setAttribute("aria-pressed", false);
        btn.setAttribute("aria-pressed", true);
        notes.textContent = copy[i];
        focus = i;
        queue();
      }),
  );
  buttons[0].onclick = () => {
    angle -= 0.4;
    queue();
  };
  buttons[2].onclick = () => {
    angle += 0.4;
    queue();
  };
  buttons[1].onclick = () => {
    spread ??= smooth((time - 4.4) / 0.55);
    goal = spread > 0.5 ? 0 : 1;
    buttons[1].textContent = goal ? "Assemble" : "Separate parts";
    queue();
  };
  const drag = one(".drawing");
  let x;
  drag.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    drag.setPointerCapture(e.pointerId);
    x = e.clientX;
  };
  drag.onpointermove = (e) => {
    if (drag.hasPointerCapture(e.pointerId)) {
      angle += (e.clientX - x) * 0.012;
      x = e.clientX;
      queue();
    }
  };
  function seek() {
    if (!stat())
      scrollTo({
        top: film.offsetTop + (film.offsetHeight - stage.offsetHeight) * cue[4],
        behavior: reduced.matches ? "instant" : "smooth",
      });
  }
  all('a[href="#blueprint"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      if (!stat()) {
        e.preventDefault();
        e.stopPropagation();
        seek();
      }
    }),
  );
  one(".lower a").onclick = (e) => {
    if (stat()) return;
    e.preventDefault();
    e.stopPropagation();
    jump(1);
  };
  if (location.hash === "#blueprint") requestAnimationFrame(seek);
  rail.onfocusin = (e) => {
    if (!stat() && e.target.matches(":focus-visible")) {
      rail.scrollLeft = 0;
      scrollTo({
        top:
          gallery.offsetTop +
          ([...rail.children].indexOf(e.target) *
            (gallery.offsetHeight - innerHeight)) /
            2,
        behavior: "instant",
      });
    }
  };
  const fallback = () => {
    draw = null;
    stage.classList.add("failed");
    stage.classList.remove("ready");
    tools.hidden = true;
    queue();
  };
  canvas.addEventListener("webglcontextlost", fallback);
  const init = () =>
    import("./rotor.js?v=6")
      .then((m) => {
        draw = m.create(canvas);

        stage.classList.add("ready");
        tools.hidden = false;
        queue();
      })
      .catch(fallback);
  if (!stat()) init();
  else
    reduced.addEventListener("change", () => {
      if (!stat() && !draw) init();
    });
}
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
reduced.onchange = queue;
queue();
const deck = one(".collection");
if (deck) {
  banner
    .querySelector(".shell")
    .insertAdjacentHTML(
      "beforeend",
      '<a href="#explorer" class="browse">Explore products ↓</a>',
    );
  const items = all(
    "article.product,article.brand-card,article.card:has(.range-art)",
  );
  const pick = (s) => deck.querySelector(s);
  const track = pick(".miniatures"),
    art = pick(".object"),
    details = pick(".facts");
  const slides = items.map((item, i) => {
    const button = document.createElement("button");
    const image = item.querySelector("img").cloneNode();
    image.loading = "lazy";
    button.setAttribute(
      "aria-label",
      "Show " + item.querySelector("h3").textContent.trim(),
    );
    image.alt = "";
    button.append(image);
    button.onclick = () => select(i);
    track.append(button);
    return button;
  });
  let index = -1,
    transitions = [];
  const pad = (n) => String(n).padStart(2, "0");
  function select(n) {
    const next = (n + items.length) % items.length;
    if (index === next) return;
    transitions.forEach((a) => a.stop());
    const direction = n < index ? -1 : 1,
      item = items[next],
      img = item.querySelector("img");
    const title = item.querySelector("h3").textContent.trim();
    const description = item
      .querySelector("p")
      .textContent.trim()
      .replace(/\s+/g, " ");
    const desc =
      description.length > 195 ? description.split(/(?<=\.) /)[0] : description;
    pick("h2").textContent = title;
    pick(".synopsis").textContent = desc;
    pick(".measurements").replaceChildren(
      ...Array.from(item.querySelectorAll(".spec,.brand-card__tag"))
        .slice(0, 3)
        .map((el) => {
          const label = document.createElement("span");
          label.textContent = el.textContent.trim();
          return label;
        }),
    );
    pick("output").textContent = pad(next + 1) + "  /  " + pad(items.length);
    const link = pick(".detailsLink"),
      target = item.querySelector("a[href]");
    link.href = target ? target.href : "#" + item.id;
    link.textContent = link.href.includes("contact.html")
      ? "Enquire about this product ↗"
      : link.hash
        ? "View full details ↓"
        : "Explore range ↗";
    art.src = img.src;
    art.alt = img.alt || title;
    slides.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === next)),
    );
    const selected = slides[next];
    track.scrollTo({
      left:
        selected.offsetLeft + (selected.offsetWidth - track.clientWidth) / 2,
      behavior: reduced.matches || index < 0 ? "instant" : "smooth",
    });
    if (index >= 0 && !reduced.matches) {
      transitions = [
        animate(
          art,
          {
            x: [direction * 135, 0],
            scale: [0.74, 1],
            rotateY: [direction * 26, 0],
            opacity: [0, 1],
          },
          { type: "spring", stiffness: 150, damping: 22 },
        ),
        animate(
          details.querySelectorAll("h2,p,.measurements"),
          { y: [18, 0], clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] },
          { duration: 0.44, delay: stagger(0.045) },
        ),
      ];
    }
    index = next;
  }
  pick(".previous").onclick = () => select(index - 1);
  pick(".next").onclick = () => select(index + 1);
  deck.onkeydown = (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    select(
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : index + (e.key === "ArrowRight" ? 1 : -1),
    );
    if (track.contains(e.target)) slides[index].focus({ preventScroll: true });
  };
  let down;
  const display = pick(".display");
  display.onpointerdown = (e) => {
    down = e.clientX;
    display.setPointerCapture(e.pointerId);
  };
  display.onpointerup = (e) => {
    if (Math.abs(e.clientX - down) > 40)
      select(index + (e.clientX < down ? 1 : -1));
  };
  select(
    Math.max(
      0,
      items.findIndex((el) => "#" + el.id === location.hash),
    ),
  );
  const campaign = one(".campaign");
  gsap.matchMedia().add(motionQuery, () => {
    const side = document.body.dataset.mode === "split" ? -1 : 1;
    const iris =
      document.body.dataset.page === "manatec" ||
      document.body.dataset.page === "yokogawa";
    const wrap = pick(".display");
    gsap
      .timeline({
        scrollTrigger: {
          trigger: campaign,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      })
      .to(
        one(".world"),
        {
          scale: 1.48,
          xPercent: -9 * side,
          transformOrigin: "74% center",
          ease: "none",
        },
        0,
      )
      .to(
        banner.querySelector(".shell"),
        {
          rotationY: side * 30,
          xPercent: -20 * side,
          z: -320,
          transformPerspective: 900,
          opacity: 0,
        },
        0,
      );
    gsap
      .timeline({
        scrollTrigger: {
          trigger: deck,
          start: "top bottom",
          end: "top 23%",
          scrub: true,
        },
      })
      .fromTo(
        wrap,
        {
          clipPath: iris ? "circle(0% at 50% 50%)" : "inset(50% 0 50% 0)",
          scale: 1.45,
          rotation: side * 9,
        },
        {
          clipPath: iris ? "circle(75% at 50% 50%)" : "inset(0% 0 0% 0)",
          scale: 1,
          rotation: 0,
        },
        0,
      )
      .from(
        details,
        {
          xPercent: side * 14,
          rotationY: side * 28,
          transformOrigin: "left center",
        },
        0,
      );
  });
}
const studySection = one(".study");
if (studySection) {
  const surface = one(".study canvas");
  let render,
    waiting = false;
  function tick() {
    waiting = false;
    const box = studySection.getBoundingClientRect();
    if (render && box.top < innerHeight && box.bottom > 0)
      render(
        reduced.matches
          ? 0.45
          : clamp(
              (innerHeight * 0.48 - box.top) /
                (box.height - innerHeight * 0.04),
            ),
      );
  }
  const viewport = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      viewport.disconnect();
      import("./studies.js?v=6")
        .then(({ study }) => {
          render = study(surface, studySection.dataset.kind);
          tick();
          function updateStudy() {
            if (!waiting) {
              waiting = true;
              requestAnimationFrame(tick);
            }
          }
          gsap.matchMedia().add(motionQuery, () => {
            const bench = one(".bench");
            const swap = ["wheel", "filter", "nozzle"].includes(
              studySection.dataset.kind,
            );
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: studySection,
                  start: "top top",
                  end: "bottom bottom",
                  scrub: 0.18,
                  onUpdate: updateStudy,
                },
              })
              .fromTo(
                surface,
                { scale: 0.72, yPercent: 14 },
                { scale: 1.12, yPercent: -3, duration: 0.6 },
                0,
              )
              .to(surface, { scale: 0.92, yPercent: 0, duration: 0.4 }, 0.6)
              .fromTo(
                bench.querySelector("div"),
                {
                  rotationY: swap ? -34 : 34,
                  transformPerspective: 900,
                  clipPath: "inset(0 0 65% 0)",
                },
                { rotationY: 0, clipPath: "inset(0 0 0% 0)", duration: 0.48 },
                0,
              );
          });
          addEventListener("scroll", updateStudy, { passive: true });
          addEventListener("resize", updateStudy);
        })
        .catch(() => (surface.hidden = true));
    },
    { rootMargin: "500px" },
  );
  viewport.observe(studySection);
}

if (!reduced.matches) {
  all(".parts button").forEach((b) =>
    b.addEventListener("click", () => {
      animate(
        one("#explain"),
        { opacity: [0, 1], x: [18, 0] },
        { type: "spring", stiffness: 150, damping: 19 },
      );
    }),
  );
  all(".chip-filter").forEach((b) =>
    b.addEventListener("click", () =>
      requestAnimationFrame(() => {
        animate(
          all(".brand-card:not([hidden]) .mark"),
          { opacity: [0, 1], x: [-32, 0] },
          { delay: stagger(0.05), duration: 0.48 },
        );
      }),
    ),
  );
  all("details").forEach((d) =>
    d.addEventListener("toggle", () => {
      if (d.open)
        animate(
          d.querySelectorAll("p,li"),
          { opacity: [0, 1], y: [14, 0] },
          { delay: stagger(0.045), duration: 0.34 },
        );
    }),
  );
}
