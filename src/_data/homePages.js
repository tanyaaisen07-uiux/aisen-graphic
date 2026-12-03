import site from "./site.js";
import cases from "./cases.js";
import profiles from "./profiles.js";

// Главная собирается на каждом языке: общая версия + по одной на профиль.
// Кейс, которого нет на этом сайте (или он ещё черновик), просто пропускается.
// Общая главная: все актуальные кейсы (сейчас совпадает со страницей «Работы»). Остальные живут на странице Work и в профилях.
const HOME_CASES = ["cohorta", "duescape", "lumia", "art-cook", "kun"];
// Список идёт по годам, от новых к старым, как в хронологии; внутри года порядок из списка.
const pick = (slugs) => slugs
  .map((slug) => cases.find((c) => c.slug === slug))
  .filter(Boolean)
  .sort((a, b) => b.year - a.year);

const tabOrder = (first) => ["brand", "web", "product"].sort((a, b) => (b === first) - (a === first));

// Отдельный сайт под графического дизайнера: главная = профиль graphic, других профилей нет.
const g = profiles.graphic;

export default site.languages.map((lang) => ({
  lang,
  profile: "graphic",
  url: `/${site.seg[lang]}/`,
  // Порядок задан вручную в profiles.graphic.cases (сильные работы первыми), без сортировки по годам
  cases: g.cases.map((slug) => cases.find((c) => c.slug === slug)).filter(Boolean),
  tabs: g.tabs,
  caps: g.caps,
  copy: g.copy[lang] || {},
  studio: true
}));
