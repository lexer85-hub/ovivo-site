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
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.setAttribute("aria-hidden", String(i !== current)));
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

document.addEventListener("DOMContentLoaded", () => {
  const hero = document.querySelector(".hero");
  if (hero) initHero(hero);

  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const label = toggle.querySelector(".sr-only");
  const icon = toggle.querySelector("[aria-hidden]");

  const setMenu = (open) => {
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Закрыть меню" : "Открыть меню";
    icon.textContent = open ? "×" : "☰";
  };

  toggle.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  document.querySelectorAll(".main-nav a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) setMenu(false);
  });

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

  document.querySelectorAll(".section, .collection").forEach((section) => {
    section.classList.add("reveal");
    observer.observe(section);
  });
});
