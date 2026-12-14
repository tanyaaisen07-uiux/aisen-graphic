import site from "./site.js";
import casePages from "./casePages.js";

// Раньше английская версия русского сайта жила по адресу /ru/en/.
// Теперь она на /en/. Эти страницы перенаправляют старые ссылки на новые адреса.
const enSeg = site.seg.en;
// Снятые с сайта кейсы: старые ссылки ведут на страницу «Работы».
const retired = ["design-smile"];
const retiredRedirects = site.languages.flatMap((lang) =>
  retired.map((slug) => ({ from: `/${site.seg[lang]}/work/${slug}/`, to: `/${site.seg[lang]}/work/` }))
);

export default [...retiredRedirects, ...(enSeg && enSeg !== "ru/en" && site.variant === "ru"
  ? [
      { from: "/ru/en/", to: `/${enSeg}/` },
      { from: "/ru/en/work/", to: `/${enSeg}/work/` },
      { from: "/ru/en/contact/", to: `/${enSeg}/contact/` },
      ...casePages
        .filter((p) => p.lang === "en")
        .map((p) => ({ from: `/ru/en/work/${p.item.slug}/`, to: `/${enSeg}/work/${p.item.slug}/` }))
    ]
  : [])];
