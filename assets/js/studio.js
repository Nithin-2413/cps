const { gsap, ScrollTrigger, animate, stagger } = window.director;
gsap.registerPlugin(ScrollTrigger);
const one = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const motionParam = new URLSearchParams(location.search).get("motion");
let optedIn = motionParam !== "off";
try {
  if (motionParam === "on" || motionParam === "off")
    sessionStorage.setItem("motion", motionParam);
  const savedMotion = sessionStorage.getItem("motion");
  optedIn = savedMotion ? savedMotion !== "off" : motionParam !== "off";
} catch {
  optedIn = motionParam !== "off";
}
// The cinematic scroll experience is on for every new visitor. The control
// below provides an explicit, session-persistent reduced-motion opt-out.
const reduced = optedIn ? matchMedia("not all") : matchMedia("all");
const motionQuery = optedIn ? "all" : "not all";
if (optedIn)
  for (const sheet of document.styleSheets) {
    if (!sheet.href || !sheet.href.startsWith(location.origin + "/")) continue;
    for (const rule of sheet.cssRules)
      if (rule.media?.mediaText.includes("prefers-reduced-motion: reduce"))
        rule.media.mediaText = "not all";
  }
{
  const toggle = document.createElement("button");
  toggle.className = "motionToggle";
  toggle.textContent = optedIn ? "Reduce motion" : "Enable 3D scroll";
  toggle.onclick = () => {
    const url = new URL(location.href);
    try {
      sessionStorage.setItem("motion", optedIn ? "off" : "on");
    } catch {}
    url.searchParams.delete("motion");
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
// Hold only the first gesture. Native scrolling and explicit jumps stay responsive.
let opening = !location.hash && scrollY === 0;
let releaseAt = 0;
function filmPosition(now) {
  if (!opening) return playhead.position;
  if (scrollY <= 0) return 0;
  if (!releaseAt) {
    releaseAt = now + 1400;
    setTimeout(queue, 1400);
  }
  if (now < releaseAt) return 0;
  const catchUp = smooth((now - releaseAt) / 550);
  if (catchUp < 1) queue();
  else opening = false;
  return playhead.position * catchUp;
}
function jump(chapter) {
  opening = false;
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
    const reel = all(".reel").find((el) => {
      const b = el.getBoundingClientRect();
      return b.top < innerHeight && b.bottom > 0;
    });
    if (draw && fixed && reel) {
      const host = reel.querySelector(".shell");
      if (canvas.parentNode !== host) host.prepend(canvas);
      const b = reel.getBoundingClientRect();
      const p = -b.top / (b.height - host.offsetHeight);
      draw(0.95 + clamp(p) * 0.47, p, 0, 0);
    } else if (canvas.parentNode !== stage.querySelector(".giant").parentNode) {
      stage.querySelector(".giant").after(canvas);
    }
    if (rect.bottom <= innerHeight || location.hash || !fixed) opening = false;
    time = fixed ? filmPosition(now) : 4;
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
      if (draw && fixed) {
        draw(t, angle, focus, spread);
        stage.classList.add("ready");
      }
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
    opening = false;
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
    import("./rotor.js?v=8")
      .then((m) => {
        draw = m.create(canvas);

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
    image.loading = "eager";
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
    display.querySelector(".departing")?.remove();
    const ghost = art.cloneNode();
    if (index >= 0 && !reduced.matches) {
      ghost.className = "object departing";
      ghost.alt = "";
      ghost.removeAttribute("style");
      display.append(ghost);
      const exit = ghost.animate(
        [
          { transform: "translateX(" + drag + "px)" },
          {
            transform:
              "translate3d(" +
              -direction * 42 +
              "%,0,-250px) rotateY(" +
              direction * 20 +
              "deg)",
            opacity: 0,
          },
        ],
        { duration: 340, easing: "cubic-bezier(.22,.7,.24,1)" },
      );
      exit.onfinish = () => ghost.remove();
    }
    art.style.translate = "";
    display.style.setProperty("--number", '"' + pad(next + 1) + '"');
    deck.style.setProperty(
      "--position",
      18 + (64 * next) / Math.max(1, items.length - 1) + "%",
    );
    deck.style.setProperty("--glow", 12 + (next % 4) * 5 + "%");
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
            x: [direction * Math.min(240, display.clientWidth * 0.43), 0],
            z: [-130, 0],
            rotateY: [-direction * 23, 0],
            opacity: [0, 1],
          },
          { duration: 0.46, ease: [0.2, 0.8, 0.2, 1] },
        ),
        animate(
          details.querySelectorAll("h2,p,.measurements"),
          { y: [18, 0], clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] },
          { duration: 0.32, delay: stagger(0.03), ease: [0.2, 0.8, 0.2, 1] },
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
  let down,
    drag = 0;
  const display = pick(".display");
  art.draggable = false;
  display.onpointerdown = (e) => {
    down = e.clientX;
    drag = 0;
    display.setPointerCapture(e.pointerId);
  };
  display.onpointermove = (e) => {
    if (!display.hasPointerCapture(e.pointerId) || reduced.matches) return;
    drag = (e.clientX - down) * 0.74;
    art.style.translate = drag + "px";
  };
  display.onpointercancel = () => {
    art.style.translate = "";
    drag = 0;
  };
  display.onpointerup = (e) => {
    if (Math.abs(e.clientX - down) > 40)
      select(index + (e.clientX < down ? 1 : -1));
    art.style.translate = "";
    drag = 0;
  };
  select(
    Math.max(
      0,
      items.findIndex((el) => "#" + el.id === location.hash),
    ),
  );
  const timer = document.createElement("div");
  timer.className = "timer";
  pick(".deckHead").after(timer);
  const clock = gsap.fromTo(
    timer,
    { scaleX: 0 },
    {
      scaleX: 1,
      ease: "none",
      duration: 4.5,
      paused: true,
      onComplete() {
        select(index + 1);
        clock.restart();
      },
    },
  );
  let visible = false,
    interacting = false;
  function sync() {
    const running = visible && !reduced.matches && !document.hidden &&
      !deck.contains(document.activeElement) && !interacting;
    details.setAttribute("aria-live", running ? "off" : "polite");
    clock.paused(!running);
  }
  function hold() {
    interacting = true;
    clock.progress(0);
    sync();
  }
  function release() {
    interacting = false;
    sync();
  }
  deck.addEventListener("pointerdown", hold);
  deck.addEventListener("pointerleave", release);
  deck.addEventListener("pointercancel", release);
  deck.addEventListener("focusin", hold);
  deck.addEventListener("focusout", () => queueMicrotask(release));
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  function checkGallery() {
    const box = deck.getBoundingClientRect();
    const inView =
      Math.min(innerHeight, box.bottom) - Math.max(box.top, 0) >
      0.42 * Math.min(innerHeight, box.height);
    if (inView !== visible) {
      visible = inView;
      sync();
    }
  }
  addEventListener("scroll", checkGallery, { passive: true });
  addEventListener("resize", checkGallery);
  addEventListener("pageshow", checkGallery);
  ScrollTrigger.addEventListener("refresh", checkGallery);
  checkGallery();
  sync();
  const campaign = one(".campaign");
  const brand = document.body.dataset.page.split("-")[0];
  const scenes = {
    cp: [
      "Pressure",
      "Compressed air",
      "M0 100H360L570 230H1200 M0 210H360L570 260H1200 M0 350H360L570 290H1200 M0 460H360L570 320H1200",
    ],
    lauritz: [
      "Control",
      "Drives and automation",
      "M0 90H320V180H530V440H850V270H1200 M0 115H295V205H505V465H875V295H1200",
    ],
    yokogawa: [
      "Signal",
      "Process measurement",
      "M0 275H320Q345 275 365 175T410 275T455 375T500 275T545 175T590 275T635 375T680 275H1200",
    ],
    manatec: [
      "Alignment",
      "Wheel geometry",
      "M820 0V540M0 270H1200M820 60a210 210 0 1 1 -1 0M820 95a175 175 0 1 1 -1 0",
    ],
    karcher: [
      "Surface",
      "Cleaning technology",
      "M0 130H1040Q1130 130 1130 205T1040 280H170Q80 280 80 355T170 430H1200",
    ],
    bhartia: [
      "Torque",
      "Power tools",
      "M760 265m-180 0a180 180 0 1 1 360 0a160 160 0 1 1 -320 0a140 140 0 1 1 280 0a120 120 0 1 1 -240 0a100 100 0 1 1 200 0",
    ],
    trident: [
      "Purity",
      "Air treatment",
      "M0 260H355V90H510V430H675V90H840V260H1200",
    ],
  };
  const [word, caption, path] = scenes[brand] || scenes.cp;
  const galleryLabel = pick(".deckHead .micro");
  galleryLabel.textContent = word + " / " + pad(items.length) + " products";
  const graphic = document.createElement("div");
  graphic.className = "trace";
  graphic.setAttribute("aria-hidden", "true");
  graphic.innerHTML =
    '<svg viewBox="0 0 1200 540" preserveAspectRatio="xMidYMid slice"><path d="' +
    path +
    '" pathLength="1"/></svg><strong>' +
    word +
    "</strong><span>" +
    caption +
    "</span>";
  banner.append(graphic);
  pick(".previous").innerHTML = "<span>Previous</span>";
  pick(".next").innerHTML = "<span>Next</span>";
  slides.forEach((b, i) => {
    b.dataset.n = pad(i + 1);
    b.title = items[i].querySelector("h3").textContent;
  });
  gsap.matchMedia().add(motionQuery, () => {
    const world = one(".world");
    const masks = {
      cp: "inset(36% 0% 36% 0%)",
      lauritz: "inset(0% 0% 0% 65%)",
      yokogawa: "inset(22% 0% 22% 0%)",
      manatec: "circle(21% at 68% 50%)",
      karcher: "polygon(0% 0%,100% 0%,100% 12%,0% 91%)",
      bhartia: "circle(27% at 63% 49%)",
      trident: "inset(0% 29% 0% 29%)",
    };
    const mask = masks[brand] || masks.cp;
    const start = mask.startsWith("circle")
      ? mask.replace(/\d+%/, "110%")
      : mask.startsWith("polygon")
        ? "polygon(0% 0%,100% 0%,100% 100%,0% 100%)"
        : "inset(0% 0% 0% 0%)";
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: campaign,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.55,
      },
    });
    tl.to(
      banner.querySelector(".shell"),
      {
        xPercent: brand === "lauritz" ? 36 : -28,
        yPercent: brand === "karcher" ? -65 : 0,
        opacity: 0,
        duration: 0.47,
        ease: "sine.inOut",
      },
      0,
    )
      .fromTo(
        world,
        { clipPath: start, filter: "brightness(1)" },
        { clipPath: mask, filter: "brightness(.53)", duration: 0.75, ease: "sine.inOut" },
        0.12,
      )
      .fromTo(
        graphic.querySelector("path"),
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 0.72, ease: "none" },
        0.2,
      )
      .fromTo(
        graphic.querySelector("strong"),
        { xPercent: brand === "manatec" ? -95 : 80, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 0.62, ease: "power2.out" },
        0.32,
      )
      .fromTo(
        graphic.querySelector("span"),
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.32 },
        0.62,
      );
    gsap.fromTo(
      deck,
      { clipPath: "inset(0 7% 0 7% round 64px)" },
      {
        clipPath: "inset(0 0% 0 0% round 0px)",
        scrollTrigger: {
          trigger: deck,
          start: "top bottom",
          end: "top 45%",
          scrub: true,
        },
      },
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
      import("./studies.js?v=8")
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

gsap.matchMedia().add(motionQuery, () => {
  const scrub = (trigger, start = "top 94%", end = "top 40%") => ({
    trigger,
    start,
    end,
    scrub: true,
  });
  if (film) {
    all(".reel").forEach((section) => {
      const steps = [...section.querySelectorAll(".step,.tl-item")];
      section.classList.add("rolling");
      const bar = document.createElement("div");
      bar.className = "trackline";
      section.querySelector(".shell").append(bar);
      const render = (progress) => {
        const process = section.id === "process";
        const action = process && progress < 0.51;
        const raw =
          (process ? clamp((progress - 0.51) / 0.49) : progress) *
          (steps.length - 1);
        if (process) {
          section.classList.toggle("driving", action);
          section
            .querySelectorAll(".driveCopy article")
            .forEach(
              (node, i) =>
                (node.hidden = i !== Math.min(2, Math.floor(progress / 0.17))),
            );
        }
        const pos = Math.floor(raw) + smooth(((raw % 1) - 0.22) / 0.56);
        bar.style.transform = "scaleX(" + progress + ")";
        steps.forEach((el, i) => {
          const delta = i - pos;
          el.style.opacity = 1 - smooth((Math.abs(delta) - 0.17) / 0.54);
          el.style.transform =
            "perspective(850px) translate3d(0," +
            delta * 220 +
            "px," +
            -Math.abs(delta) * 240 +
            "px) rotateX(" +
            delta * 25 +
            "deg)";
          el.style.visibility = Math.abs(delta) > 0.71 ? "hidden" : "visible";
        });
      };
      render(0);
      ScrollTrigger.create({
        ...scrub(section, "top top", "bottom bottom"),
        onUpdate: (self) => render(self.progress),
        onRefresh: (self) => render(self.progress),
      });
    });
    gsap.fromTo(
      rail,
      { clipPath: "inset(20% 13% 0% round 80px)" },
      {
        clipPath: "inset(0% 0% 0% round 0px)",
        scrollTrigger: scrub(gallery, "top bottom", "top top"),
      },
    );
    all(".rail a").forEach((a, i) => {
      const tl = gsap.timeline({
        scrollTrigger: scrub(gallery, "top top", "bottom bottom"),
        defaults: { ease: "none" },
      });
      const img = a.querySelector("img");
      if (i)
        tl.fromTo(
          img,
          { scale: 0.42, rotation: 14, yPercent: 40 },
          { scale: 1, rotation: 0, yPercent: 0, duration: 1 },
          i - 1,
        );
      if (i < 2)
        tl.to(
          img,
          { scale: 1.65, rotation: -10, yPercent: -25, duration: 1 },
          i,
        );
      tl.to({}, { duration: 2 }, 0);
    });
    gsap.from("#brands .head h2", {
      clipPath: "inset(0 100% 0 0)",
      xPercent: -8,
      scrollTrigger: scrub("#brands"),
    });
    all("#brands .brand-card").forEach((card) => {
      gsap.from(card.querySelector("h3"), {
        xPercent: 25,
        clipPath: "inset(0 75% 0 0)",
        scrollTrigger: scrub(card, "top bottom", "top 78%"),
      });
      gsap.from(card.querySelector(".mark"), {
        scale: 0.65,
        rotationY: 64,
        scrollTrigger: scrub(card, "top bottom", "top 78%"),
      });
    });
  }
  if (deck) {
    const brand = document.body.dataset.page;
    const lead = one(".collection + .section .split");
    if (lead) {
      const photo = lead.querySelector(".frame");
      if (photo)
        gsap.fromTo(
          photo,
          { clipPath: "inset(0 0 0 85%)" },
          {
            clipPath: "inset(0 0 0 0%)",
            scrollTrigger: scrub(lead, "top 90%", "center 60%"),
          },
        );
    }
    if (["lauritz", "trident", "yokogawa"].includes(brand)) {
      all("main .section .head").forEach((head) => {
        const section = head.closest(".section");
        if (section.querySelectorAll("article").length >= 3)
          section.classList.add("ledger");
      });
    }
    if (["cp", "manatec", "karcher", "bhartia"].includes(brand)) {
      all("main .section").forEach((section) => {
        const node = section.querySelector(
          ".product,.brand-card,.card:has(.range-art)",
        );
        if (!node || node.parentElement.children.length < 3) return;
        const row = node.parentElement;
        row.classList.add("strip");
        section.classList.add("traverse");
        if (
          section.offsetHeight > innerHeight * 0.96 ||
          row.scrollWidth <= row.clientWidth
        ) {
          section.classList.add("browseStrip");
          row.tabIndex = 0;
          row.setAttribute("aria-label", "Browse products horizontally");
          return;
        }
        const travel = () => row.scrollWidth - row.clientWidth;
        const tl = gsap.to(row, {
          x: () => -travel(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 9%",
            pin: true,
            end: () => "+=" + travel(),
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        row.addEventListener("focusin", (e) => {
          const card = e.target.closest("article");
          if (card && e.target.matches(":focus-visible"))
            scrollTo({
              top:
                tl.scrollTrigger.start +
                Math.min(travel(), card.offsetLeft - row.offsetLeft),
              behavior: "instant",
            });
        });
      });
    }
  }
  return () => {
    all(".strip,.traverse,.ledger").forEach((el) =>
      el.classList.remove("strip", "traverse", "ledger", "browseStrip"),
    );
    all(".reel").forEach((el) => {
      el.classList.remove("rolling", "driving");
      el.querySelector(".trackline")?.remove();
      el.querySelectorAll(".step,.tl-item").forEach(
        (node) => (node.style.cssText = ""),
      );
    });
  };
});

const views = all(".engineer-views button");
views.forEach((button, index) => {
  button.addEventListener("click", () => {
    views.forEach((view, i) => view.setAttribute("aria-pressed", String(i === index)));
    all(".engineer-art img").forEach((photo, i) => photo.classList.toggle("selected", i === index));
  });
});
