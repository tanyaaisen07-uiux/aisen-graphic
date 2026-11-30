// Курсор-круг: только для мыши (pointer: fine). На ссылках и крупных заголовках вырастает.
(() => {
  const gsap = window.gsap;
  if (!gsap || !window.matchMedia("(pointer: fine)").matches) return;

  const BASE = 24;        // обычный размер, px
  const LINK = 200;       // на ссылках и кнопках
  const HEADING = 300;    // на крупных заголовках

  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);
  document.documentElement.classList.add("has-cursor");

  gsap.set(dot, { xPercent: -50, yPercent: -50, width: BASE, height: BASE, autoAlpha: 0 });
  const x = gsap.quickTo(dot, "x", { duration: 0.35, ease: "power3.out" });
  const y = gsap.quickTo(dot, "y", { duration: 0.35, ease: "power3.out" });

  let seen = false;
  window.addEventListener("mousemove", (e) => {
    if (!seen) { seen = true; gsap.set(dot, { x: e.clientX, y: e.clientY }); gsap.to(dot, { autoAlpha: 1, duration: 0.2 }); }
    x(e.clientX); y(e.clientY);
  }, { passive: true });
  document.addEventListener("mouseleave", () => gsap.to(dot, { autoAlpha: 0, duration: 0.2 }));
  document.addEventListener("mouseenter", () => { if (seen) gsap.to(dot, { autoAlpha: 1, duration: 0.2 }); });

  const grow = (size) => gsap.to(dot, { width: size, height: size, duration: 0.45, ease: "power3.out", overwrite: "auto" });
  const bind = (selector, size) => {
    document.querySelectorAll(selector).forEach((el) => {
      el.addEventListener("mouseenter", () => grow(size));
      el.addEventListener("mouseleave", () => grow(BASE));
    });
  };
  // Сначала заголовки, потом ссылки: ссылка внутри заголовка получает свой размер последним.
  bind("h1, h2, .display, .hero__title", HEADING);
  bind("a, button, [role=button], .ba, summary, label", LINK);
  bind("[data-cursor-size]", BASE); // строки списка проектов: круг остаётся маленьким, рядом плывёт превью
})();
