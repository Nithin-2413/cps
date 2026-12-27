const one = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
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
const stat = () =>
  reduced.matches ||
  innerHeight < 540 ||
  (innerWidth < 850 && innerHeight < 670);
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
    const target = fixed
      ? clamp(-rect.top / (rect.height - stage.offsetHeight)) * 5.25
      : 4;
    time += (target - time) * (dt >= 75 || !fixed ? 1 : 1 - Math.exp(-dt / 58));
    if (Math.abs(target - time) > 0.001) queue();
    else time = target;
    if (goal !== null) {
      spread += (goal - spread) * 0.22;
      if (Math.abs(goal - spread) > 0.002) queue();
      else spread = goal;
    }
    if (rect.bottom > 0 && rect.top < innerHeight) {
      const t = time;
      one(".tools").children[1].textContent =
        (spread ?? smooth((t - 4.05) / 0.85)) > 0.5
          ? "Assemble"
          : "Separate parts";
      if (fixed) {
        stage.style.setProperty(
          "--light",
          smooth((t - 1) / 2) * (1 - smooth(t - 4)),
        );
        stage.style.setProperty("--zoom", 1 + 0.2 * smooth(t * 1.6));
        stage.style.setProperty("--ink", draw ? smooth(t * 2.4) : 0);
        stage.style.setProperty(
          "--giant",
          Math.sin(Math.PI * clamp((t - 0.42) / 1.38)),
        );
        stage.style.setProperty("--slide", (1 - t) * 20 + "vw");
        scenes.forEach((el, i) => {
          const delta = i === 4 ? Math.min(t - i, 0) : t - i;
          const opacity = 1 - smooth((Math.abs(delta) - 0.24) / 0.35);
          el.style.opacity = opacity;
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
      if (draw && fixed && t > 0) draw(t, angle, focus, spread);
    }
    const g = gallery.getBoundingClientRect();
    rail.style.setProperty(
      "--move",
      fixed ? -200 * clamp(-g.top / (g.height - innerHeight)) + "%" : "0%",
    );
  }
  if (banner && !stat()) {
    const p = clamp(scrollY / banner.offsetHeight);
    banner.style.setProperty("--s", 1 + p * 0.48);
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
    spread ??= smooth((time - 4.05) / 0.85);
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
        top:
          film.offsetTop +
          ((film.offsetHeight - stage.offsetHeight) * 4) / 5.25,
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
  import("./rotor.js")
    .then((m) => {
      draw = m.create(canvas);
      draw(time, 0, 0, null);
      stage.classList.add("ready");
      tools.hidden = false;
      queue();
    })
    .catch(fallback);
}
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
reduced.onchange = queue;
queue();
const spot = one(".spot");
if (spot) {
  const items = all(
    "article.product,article.brand-card,article.card:has(.range-art)",
  );
  let index = 0;
  function show(next) {
    index = (next + items.length) % items.length;
    const item = items[index],
      img = item.querySelector("img");
    spot.querySelector("h2").textContent = item.querySelector("h3").textContent;
    spot.querySelector("a").href = "#" + item.id;
    spot.querySelector("output").textContent = index + 1 + " / " + items.length;
    const photo = spot.querySelector("img");
    photo.src = img.src;
    photo.alt = img.alt;
    if (!reduced.matches)
      photo.animate(
        [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
        { duration: 430 },
      );
  }
  show(0);
  spot
    .querySelectorAll("button")
    .forEach((b, i) => (b.onclick = () => show(index + (i ? 1 : -1))));
  const campaign = one(".campaign");
  function reveal() {
    const p = stat()
      ? 1
      : clamp(
          -campaign.getBoundingClientRect().top /
            (campaign.offsetHeight - innerHeight),
        );
    const amount = smooth((p - 0.22) / 0.53);
    spot.inert = amount < 0.85;
    spot.style.setProperty("--reveal", (1 - amount) * 100 + "%");
    spot.style.setProperty("--scale", 1 + (1 - p) * 0.85);
    banner.style.setProperty("--cover", stat() ? 1 : 1 - amount);
  }
  addEventListener("scroll", reveal, { passive: true });
  addEventListener("resize", reveal);
  reduced.addEventListener("change", reveal);
  reveal();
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
          : clamp((innerHeight - box.top) / (innerHeight + box.height)),
      );
  }
  const viewport = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      viewport.disconnect();
      import("./studies.js")
        .then(({ study }) => {
          render = study(surface, studySection.dataset.kind);
          tick();
          function updateStudy() {
            if (!waiting) {
              waiting = true;
              requestAnimationFrame(tick);
            }
          }
          addEventListener("scroll", updateStudy, { passive: true });
          addEventListener("resize", updateStudy);
        })
        .catch(() => (surface.hidden = true));
    },
    { rootMargin: "500px" },
  );
  viewport.observe(studySection);
}
