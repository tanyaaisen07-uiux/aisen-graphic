// Список проектов: десктоп = плавающее превью у курсора (lerp, наклон по скорости, шторка clip-path),
// касание = превью раскрывается внутри строки.
(() => {
  const list = document.querySelector("[data-elist]");
  if (!list) return;
  const rows = [...list.querySelectorAll("[data-preview]")];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const itemOf = (row) => row.closest(".elist__item");

  /* ---------- Касание: раскрытие внутри строки, одно за раз ---------- */
  if (!fine) {
    const setOpen = (item, open) => {
      item.classList.toggle("is-open", open);
      const row = item.querySelector(".elist__row"), panel = item.querySelector(".elist__inline"), go = item.querySelector(".elist__go");
      row.setAttribute("aria-expanded", String(open));
      panel.setAttribute("aria-hidden", String(!open));
      go.tabIndex = open ? 0 : -1;
    };
    rows.forEach((row) => {
      row.setAttribute("aria-expanded", "false");
      row.addEventListener("click", (e) => {
        e.preventDefault();                       // первое касание раскрывает превью, переход делает отдельная ссылка
        const item = itemOf(row), willOpen = !item.classList.contains("is-open");
        list.querySelectorAll(".elist__item.is-open").forEach((it) => setOpen(it, false));
        if (willOpen) setOpen(item, true);
      });
    });
    return;
  }

  /* ---------- Десктоп ---------- */
  const W = 320, H = 200, OFFSET = 28, MARGIN = 16, LERP = 0.14, MAX_ROT = 3, REVEAL = 520;
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

  const box = document.createElement("div");
  box.className = "elist-preview";
  box.setAttribute("aria-hidden", "true");
  const inner = document.createElement("div");
  inner.className = "elist-preview__in";
  box.appendChild(inner);
  document.body.appendChild(box);

  // Предзагрузка и декодирование, чтобы смена картинок не мигала
  const cache = new Map();
  const warm = (src) => {
    if (cache.has(src)) return cache.get(src);
    const im = new Image(); im.decoding = "async"; im.src = src;
    const ready = im.decode ? im.decode().catch(() => {}) : Promise.resolve();
    cache.set(src, ready);
    return ready;
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
  idle(() => rows.forEach((r) => warm(r.dataset.preview)));

  const mouse = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
  let rot = 0, rotTarget = 0, lastX = 0, running = false, placed = false;
  let current = null, hideTimer = 0, currentLayer = null, token = 0;

  const target = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    let x = mouse.x + OFFSET, y = mouse.y + OFFSET;
    if (x + W > vw - MARGIN) x = mouse.x - OFFSET - W;
    if (y + H > vh - MARGIN) y = mouse.y - OFFSET - H;
    return { x: clamp(x, MARGIN, Math.max(MARGIN, vw - W - MARGIN)), y: clamp(y, MARGIN, Math.max(MARGIN, vh - H - MARGIN)) };
  };
  const frame = () => {
    const t = target();
    pos.x += (t.x - pos.x) * LERP; pos.y += (t.y - pos.y) * LERP;
    rotTarget *= 0.9; rot += (rotTarget - rot) * 0.12;
    box.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    const moving = Math.abs(t.x - pos.x) > 0.3 || Math.abs(t.y - pos.y) > 0.3 || Math.abs(rot) > 0.02;
    if (current || moving) requestAnimationFrame(frame); else running = false;
  };
  const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!calm) rotTarget = clamp((e.clientX - lastX) * 0.25, -MAX_ROT, MAX_ROT);
    lastX = e.clientX;
  }, { passive: true });

  const makeLayer = (row) => {
    const im = document.createElement("img");
    im.className = "elist-preview__img"; im.alt = ""; im.decoding = "async";
    im.src = row.dataset.preview; im.style.objectPosition = row.dataset.previewPos || "center";
    return im;
  };

  // Шторка: новая картинка раскрывается по вертикали (clip-path), старая уходит назад и чуть вверх/вниз
  const swap = (row, dir) => {
    const next = makeLayer(row), prev = currentLayer, my = ++token;
    inner.appendChild(next); currentLayer = next;
    if (calm || !prev) { prev && prev.remove(); return; }
    const from = dir > 0 ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)";   // вниз по списку: шторка поднимается снизу
    const shift = dir > 0 ? "10%" : "-10%";
    next.animate([{ clipPath: from, transform: `translateY(${shift})` }, { clipPath: "inset(0 0 0 0)", transform: "translateY(0)" }], { duration: REVEAL, easing: EASE, fill: "both" });
    prev.animate([{ transform: "translateY(0)" }, { transform: `translateY(${dir > 0 ? "-6%" : "6%"})` }], { duration: REVEAL, easing: EASE, fill: "both" })
      .finished.then(() => { if (my === token) { inner.querySelectorAll(".elist-preview__img").forEach((n) => { if (n !== next) n.remove(); }); next.getAnimations().forEach((a) => a.cancel()); } }).catch(() => {});
  };

  const setActive = (item) => {
    list.querySelectorAll(".elist__item.is-active").forEach((it) => it !== item && it.classList.remove("is-active"));
    if (item) { item.classList.add("is-active"); list.setAttribute("data-has-active", ""); } else list.removeAttribute("data-has-active");
  };

  const show = async (row) => {
    clearTimeout(hideTimer);
    setActive(itemOf(row));
    if (current === row) return;
    const dir = current ? Math.sign(rows.indexOf(row) - rows.indexOf(current)) || 1 : 1;
    const was = current; current = row;
    await warm(row.dataset.preview);
    if (current !== row) return;              // курсор уже ушёл на другую строку
    if (!placed) { const t = target(); pos.x = t.x; pos.y = t.y; placed = true; }
    if (!was) { inner.querySelectorAll(".elist-preview__img").forEach((n) => n.remove()); const l = makeLayer(row); inner.appendChild(l); currentLayer = l; token++; }
    else swap(row, dir);
    box.classList.add("is-on"); run();
  };
  const hide = () => { current = null; setActive(null); box.classList.remove("is-on"); };
  const hideSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 90); };   // между строками не мигаем

  rows.forEach((row) => {
    row.addEventListener("mouseenter", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; lastX = e.clientX; show(row); });
    row.addEventListener("mouseleave", hideSoon);
    row.addEventListener("focus", () => { const r = row.getBoundingClientRect(); mouse.x = r.left + r.width / 2; mouse.y = r.top + r.height / 2; show(row); });
    row.addEventListener("blur", hideSoon);
  });
  window.addEventListener("pagehide", hide);
})();
