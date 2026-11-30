// Плавающее превью проекта у курсора: lerp-догон, лёгкий наклон по скорости (до ±3°), границы окна.
(() => {
  const list = document.querySelector("[data-elist]");
  if (!list || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const box = document.createElement("div");
  box.className = "elist-preview";
  box.setAttribute("aria-hidden", "true");
  const img = document.createElement("img");
  img.alt = ""; img.decoding = "async";
  box.appendChild(img);
  document.body.appendChild(box);

  const W = 320, H = 200, OFFSET = 28, MARGIN = 16, LERP = 0.14, MAX_ROT = 3;
  const mouse = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  let rot = 0, rotTarget = 0, lastX = 0, active = false, running = false, placed = false;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const target = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    let x = mouse.x + OFFSET, y = mouse.y + OFFSET;
    if (x + W > vw - MARGIN) x = mouse.x - OFFSET - W;   // не хватает места справа: показываем слева
    if (y + H > vh - MARGIN) y = mouse.y - OFFSET - H;   // не хватает места снизу: показываем выше
    return { x: clamp(x, MARGIN, Math.max(MARGIN, vw - W - MARGIN)), y: clamp(y, MARGIN, Math.max(MARGIN, vh - H - MARGIN)) };
  };

  const frame = () => {
    const t = target();
    pos.x += (t.x - pos.x) * LERP;
    pos.y += (t.y - pos.y) * LERP;
    rotTarget *= 0.9;                        // когда курсор стоит, наклон возвращается к нулю
    rot += (rotTarget - rot) * 0.12;
    box.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    if (active || Math.abs(rot) > 0.02) requestAnimationFrame(frame); else running = false;
  };
  const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!calm) rotTarget = clamp((e.clientX - lastX) * 0.25, -MAX_ROT, MAX_ROT);
    lastX = e.clientX;
  }, { passive: true });

  const show = (row) => {
    img.src = row.dataset.preview;
    img.style.objectPosition = row.dataset.previewPos || "center";
    if (!placed) { const t = target(); pos.x = t.x; pos.y = t.y; placed = true; }
    active = true; box.classList.add("is-on"); run();
  };
  const hide = () => { active = false; box.classList.remove("is-on"); };

  list.querySelectorAll("[data-preview]").forEach((row) => {
    row.addEventListener("mouseenter", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; lastX = e.clientX; show(row); });
    row.addEventListener("mouseleave", hide);
    row.addEventListener("focus", () => { const r = row.getBoundingClientRect(); mouse.x = r.left + r.width / 2; mouse.y = r.top + r.height / 2; show(row); });
    row.addEventListener("blur", hide);
  });
  window.addEventListener("scroll", () => { if (active) run(); }, { passive: true });
  window.addEventListener("pagehide", hide);
})();
