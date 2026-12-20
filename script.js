function initHero(hero) {
  const slides = hero.querySelectorAll(".hero__slide");
  const controls = hero.querySelector(".hero__controls");
  const toggle = controls.querySelector(".hero__toggle");
  const caption = controls.querySelector(".hero__caption");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;
  let inView = false;
  let current = 0;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (paused || !inView || document.hidden) return;
    timer = setTimeout(() => show(current + 1), 6500);
  }

  function show(index) {
    // При быстром перелистывании продолжаем с текущей прозрачности всех кадров.
    const fade = index !== current && !motion.matches;
    const opacity = fade ? Array.from(slides, slide => Number(getComputedStyle(slide).opacity)) : [];
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.setAttribute("aria-hidden", String(!active));
      slide.getAnimations().forEach(animation => animation.cancel());
      if (fade && opacity[i] !== Number(active)) {
        slide.animate({ opacity: [opacity[i], Number(active)] }, { duration: 850, easing: "ease-in-out" });
      }
    });
    caption.textContent = `${current + 1} / ${slides.length}  ·  Серия ${slides[current].dataset.series}`;
    schedule();
  }

  function setPaused(value) {
    paused = value;
    toggle.dataset.paused = String(paused);
    toggle.setAttribute("aria-label", paused ? "Включить показ" : "Приостановить показ");
    caption.setAttribute("aria-live", paused ? "polite" : "off");
    schedule();
  }

  function step(direction) {
    setPaused(true);
    show(current + direction);
  }

  controls.querySelector(".hero__prev").addEventListener("click", () => step(-1));
  controls.querySelector(".hero__next").addEventListener("click", () => step(1));
  toggle.addEventListener("click", () => setPaused(!paused));
  controls.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  });
  hero.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) setPaused(true);
  });

  let start;
  hero.addEventListener("touchstart", (event) => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  hero.addEventListener("touchend", (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1);
    start = null;
  });

  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", () => {
    if (motion.matches) setPaused(true);
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.25;
    schedule();
  }, { threshold: 0.25 }).observe(hero);

  setPaused(paused);
  show(0);
  controls.hidden = false;
}

function initCollection(card) {
  const rail = card.querySelector(".product-grid");
  const products = [...rail.querySelectorAll("figure")];
  const series = card.querySelector("h3").textContent;
  const nav = document.createElement("div");
  nav.className = "model-nav";
  nav.innerHTML = `
    <button type="button" aria-label="Предыдущая модель: ${series}" aria-controls="${rail.id}"></button>
    <span aria-live="polite" aria-atomic="true"></span>
    <button type="button" aria-label="Следующая модель: ${series}" aria-controls="${rail.id}"></button>`;
  card.querySelector(".collection__heading").append(nav);
  const counter = nav.querySelector("span");
  const [prev, next] = nav.querySelectorAll("button");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = products;
  let current = 0;

  function update(index) {
    current = index;
    counter.textContent = `${current + 1} / ${visible.length}`;
  }

  function move(direction) {
    const index = (current + direction + visible.length) % visible.length;
    rail.scrollTo({ left: index * rail.clientWidth, behavior: reduced.matches ? "instant" : "smooth" });
  }

  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  nav.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (visible.length < 2) return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  });
  rail.addEventListener("scroll", () => {
    if (!rail.clientWidth) return;
    const index = Math.round(rail.scrollLeft / rail.clientWidth);
    if (index !== current && visible[index]) update(index);
  });

  return (type) => {
    visible = products.filter(product => type === "all" || product.dataset.type === type);
    card.hidden = !visible.length;
    products.forEach(product => product.hidden = !visible.includes(product));
    nav.hidden = visible.length < 2;
    card.classList.toggle("has-nav", !nav.hidden);
    rail.scrollLeft = 0;
    if (visible.length) update(0);
  };
}

function initCatalog(catalog) {
  const filters = catalog.querySelector(".catalog__filters");
  const buttons = filters.querySelectorAll("button");
  const series = catalog.querySelector(".catalog__series");
  const cards = [...series.querySelectorAll(".collection")];
  const collections = cards.map(initCollection);
  function select(button) {
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    collections.forEach(filter => filter(button.dataset.filter));
    series.classList.toggle("single-match", cards.filter(card => !card.hidden).length === 1);
  }
  buttons.forEach(button => button.addEventListener("click", () => select(button)));
  select(buttons[0]);
  filters.hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  const hero = document.querySelector(".hero");
  if (hero) initHero(hero);
  const catalog = document.querySelector("#catalog");
  if (catalog) initCatalog(catalog);

  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const label = toggle.querySelector(".sr-only");
  const nav = header.querySelector(".main-nav");

  const setMenu = (open) => {
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Закрыть меню" : "Открыть меню";
  };

  toggle.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  function closeOutsideMenu(event) {
    if (!header.classList.contains("menu-open") || toggle.contains(event.target)) return;
    if (!nav.contains(event.target) || (event.type === "click" && event.target.closest("a"))) {
      setMenu(false);
    }
  }
  document.addEventListener("click", closeOutsideMenu);
  document.addEventListener("focusin", closeOutsideMenu);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });

  window.matchMedia("(max-width: 860px)").addEventListener("change", () => setMenu(false));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.03 },
  );

  document.querySelectorAll(".section").forEach((section) => {
    section.classList.add("reveal");
    observer.observe(section);
  });
});
