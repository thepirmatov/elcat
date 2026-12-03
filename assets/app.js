/* ElCat research site. Vanilla JS, no dependencies, no network requests
   (except an optional POST of a reader's speed test to config.submit_url). */
(function () {
  "use strict";
  const D = window.SITE_DATA;
  if (!D) { document.getElementById("app").innerHTML = "<div class='wrap'><p>assets/data.js missing: run python3 tools/build_site.py</p></div>"; return; }
  const C = D.content;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const qs = new URLSearchParams(location.search);
  let lang = qs.get("lang") || store.get("lang") || D.config.default_lang || "ru";
  if (!C[lang]) lang = "ru";

  // ---------- helpers ----------
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  const order = () => (lang === "ky" ? ["ky", "ru", "en"] : lang === "ru" ? ["ru", "en"] : ["en", "ru"]);
  const T = (p, fb) => { for (const l of order()) { const v = get(C[l], p); if (v != null && v !== "") return v; } return fb; };
  // text for an item that has English text in data/ and translations in content/
  const TX = (sect, id, field, dataText) => {
    for (const l of order()) {
      const v = get(C[l], sect + "." + id + "." + field);
      if (v) return v;
      if (l === "en" && dataText) return dataText;
    }
    return dataText || "";
  };
  const L = (en, ru) => lang === "en" ? en : lang === "ky" ? ((C.ky && C.ky.phrases && C.ky.phrases[ru]) || ru) : ru;
  const nf = (n, d = 1) => n == null ? "—" : Number(n).toLocaleString((lang === "en" ? "en-GB" : "ru-RU"), { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const fdate = s => {
    if (!s) return "";
    const p = String(s).split("-");
    if (p.length === 1) return p[0];
    const m = (lang === "en" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"])[+p[1] - 1];
    return p.length === 2 ? m + " " + p[0] : (+p[2]) + " " + m + " " + p[0];
  };

  // ---------- sources ----------
  const pubName = p => typeof p === "string" ? p : (p[(lang === "en" ? "en" : "ru")] || p.ru);
  const SRC = new Map(); D.sources.forEach((s, i) => SRC.set(s.url, Object.assign({ n: i + 1 }, s)));
  const srcInfo = u => SRC.get(u) || { n: "", url: u, publisher: /^https?:/.test(u) ? new URL(u).host : (L("Project data", "Данные проекта")), host: "" };
  const chips = (urls) => {
    const list = [...new Set((Array.isArray(urls) ? urls : [urls]).filter(Boolean))].filter(u => /^https?:|^data\//.test(u));
    if (!list.length) return "";
    return "<div class='src' aria-label='" + esc(T("ui.sources_label")) + "'>" + list.map(u => {
      const s = srcInfo(u);
      const local = !/^https?:/.test(u);
      return "<a href='" + esc(u) + "' target='_blank' rel='noopener noreferrer' title='" + esc(u) + "'><b>" + (s.n ? "[" + s.n + "]" : "") + "</b>" + esc(local ? u : pubName(s.publisher)) + "</a>";
    }).join("") + "</div>";
  };
  const ICON = { official_text: "§", verified: "✓", measured: "◉", computed: "∑", media: "◇", official_press: "◆", inference: "→", unverified: "?", draft: "✎" };
  const statusKey = s => { s = String(s || "").split(/[ (]/)[0]; return ICON[s] ? s : (s.indexOf("media") === 0 ? "media" : s.indexOf("measured") === 0 ? "measured" : s.indexOf("official_press") === 0 ? "official_press" : s ? "media" : ""); };
  const badge = s => { const k = statusKey(s); return k ? "<span class='badge b-" + k + "'><i>" + ICON[k] + "</i>" + esc(T("ui.status." + k, k)) + "</span>" : ""; };
  const claim = (o) => {
    // o: {id, title, text, status, src, extra}
    const id = o.id ? " id='" + esc(o.id) + "'" : "";
    return "<article class='card claim'" + id + ">" +
      "<div class='tools'><button data-copy='" + esc(o.id || "") + "' title='" + esc(T("ui.copy")) + "' aria-label='" + esc(T("ui.copy")) + "'>⧉</button>" +
      (o.id ? "<a href='#" + esc(o.id) + "' title='link' aria-label='link'>#</a>" : "") + "</div>" +
      (o.title ? "<h3>" + esc(o.title) + "</h3>" : "") +
      "<div class='meta'>" + (o.date ? "<span class='badge'>" + esc(fdate(o.date)) + "</span>" : "") + badge(o.status) + (o.kind ? "<span class='badge'>" + esc(o.kind) + "</span>" : "") + "</div>" +
      (o.collapse ? "<details class='more'><summary>" + esc(T("ui.show_more")) + "</summary>" : "") + (o.text ? "<div class='txt'>" + esc(o.text) + "</div>" : "") + (o.extra || "") + chips(o.src) + (o.collapse ? "</details>" : "") + "</article>";
  };
  const COPY = new Map(); // id -> plain text with sources
  const reg = (o) => { if (o.id) COPY.set(o.id, [o.title, o.text, (L("Sources: ", "Источники: ")) + [].concat(o.src || []).map(u => /^https?:/.test(u) ? u : new URL(u, location.href).href).join(" ; "), location.href.split("#")[0] + "#" + o.id].filter(Boolean).join("\n")); return claim(o); };

  // ---------- tooltip ----------
  const tip = document.getElementById("tip");
  const showTip = (html, x, y) => { tip.innerHTML = html; tip.style.opacity = 1; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + "px"; tip.style.top = Math.max(8, y - h - 12) + "px"; };
  const hideTip = () => { tip.style.opacity = 0; };
  document.addEventListener("pointermove", e => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) showTip(el.getAttribute("data-tip"), e.clientX, e.clientY); else if (!e.target.closest || !e.target.closest(".xhair")) hideTip(); });
  document.addEventListener("pointerdown", e => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) showTip(el.getAttribute("data-tip"), e.clientX, e.clientY); });
  window.addEventListener("scroll", hideTip, { passive: true });

  // ---------- svg helpers ----------
  const svg = (w, h, inner, label) => "<svg viewBox='0 0 " + w + " " + h + "' width='" + w + "' height='" + h + "' role='img' aria-label='" + esc(label || "") + "'>" + inner + "</svg>";
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const legend = items => "<div class='legend'>" + items.map(i => "<span><i style='background:" + i.c + "'></i>" + esc(i.l) + "</span>").join("") + "</div>";
  const isNum = c => /^[−\-–—]?[\d\s.,]+(%| ms| GB)?$|^—$/.test(String(c));
  const tableHTML = (head, rows) => { const numCol = head.map((h, i) => i > 0 && rows.every(r => isNum(r[i]))); return "<div class='tablewrap'><table class='data'><thead><tr>" + head.map((h, i) => "<th" + (numCol[i] ? " class='n'" : "") + ">" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" + rows.map(r => "<tr>" + r.map((c, i) => "<td" + (numCol[i] ? " class='n'" : "") + ">" + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>"; };
  const chartBox = (key, id, src, extraHead) => "<div class='card chart' id='" + id + "'><div class='head'><h3>" + esc(T("charts." + key + ".title")) + "</h3>" + (extraHead || "") +
    "<div class='tabs' role='group'><button aria-pressed='true' data-view='chart'>" + esc(T("ui.chart_view")) + "</button><button aria-pressed='false' data-view='table'>" + esc(T("ui.table_view")) + "</button></div></div>" +
    "<div class='body'></div><div class='tbl' hidden></div><p class='cap'>" + esc(T("charts." + key + ".caption")) + "</p>" + chips(src) + "</div>";
  const charts = []; // {el, draw}
  const mount = (id, draw, table) => { const el = document.getElementById(id); if (!el) return; const c = { el, draw, table }; charts.push(c); el.querySelector(".tbl").innerHTML = table(); redraw(c); };
  const redraw = c => { const b = c.el.querySelector(".body"); const w = Math.max(280, b.clientWidth || c.el.clientWidth - 32); b.innerHTML = c.draw(w); };
  document.addEventListener("click", e => {
    const v = e.target.closest("[data-view]"); if (!v) return;
    const box = v.closest(".chart"); box.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", b === v));
    const tbl = v.dataset.view === "table"; box.querySelector(".body").hidden = tbl; box.querySelector(".tbl").hidden = !tbl;
  });

  // horizontal 100% stacked bars
  function stacked(w, rows, segs) {
    const lw = 16 + 7 * Math.max(...rows.map(r => r.label.length)), bh = 30, gap = 16, top = 4, h = top + rows.length * (bh + gap);
    let g = "";
    rows.forEach((r, i) => {
      const y = top + i * (bh + gap); let x = lw;
      g += "<text class='lbl' x='0' y='" + (y + bh / 2 + 4) + "'>" + esc(r.label) + "</text>";
      const tot = segs.reduce((a, s) => a + (r.v[s.k] || 0), 0);
      segs.forEach((s, j) => {
        const val = r.v[s.k] || 0, ww = (w - lw) * val / tot; if (ww <= 0) return;
        const pct = 100 * val / tot;
        g += "<rect x='" + (x + (j ? 1 : 0)) + "' y='" + y + "' width='" + Math.max(0, ww - (j ? 2 : 1)) + "' height='" + bh + "' rx='4' fill='" + s.c + "' data-tip='<b>" + esc(r.label) + "</b><br>" + esc(s.l) + ": " + nf(pct) + "% (" + val + " /24)'/>";
        if (ww > 44) g += "<text class='in' x='" + (x + 8) + "' y='" + (y + bh / 2 + 4) + "' fill='" + (s.dark ? "#0b0b0b" : "#fff") + "'" + (s.dark ? " style='fill:#0b0b0b'" : "") + ">" + nf(pct, 0) + "%</text>";
        x += ww;
      });
    });
    return svg(w, h, g, "stacked bars");
  }
  // paired horizontal bars (before = neutral, after = accent)
  function paired(w, cats) {
    const lw = Math.min(170, w * 0.42), bh = 9, rowh = 34, h = cats.length * rowh + 4;
    const max = Math.max(...cats.map(c => Math.max(c.a || 0, c.b || 0)));
    const sx = v => (w - lw - 40) * v / max;
    let g = "";
    cats.forEach((c, i) => {
      const y = i * rowh + 4;
      g += "<text class='lbl' x='0' y='" + (y + 15) + "'>" + esc(c.label) + "</text>";
      [["a", css("--neutral"), T("ui.before")], ["b", css("--s1"), T("ui.after")]].forEach(([k, col, nm], j) => {
        const v = c[k] || 0, yy = y + j * (bh + 3) + 2;
        g += "<rect x='" + lw + "' y='" + yy + "' width='" + Math.max(v ? 3 : 0, sx(v)) + "' height='" + bh + "' rx='3' fill='" + col + "' data-tip='<b>" + esc(c.label) + "</b><br>" + esc(nm) + ": " + nf(v) + "%'/>";
        g += "<text x='" + (lw + Math.max(3, sx(v)) + 5) + "' y='" + (yy + bh - 1) + "'>" + (v ? nf(v) + "%" : "—") + "</text>";
      });
    });
    return svg(w, h, g, "paired bars");
  }
  // line chart with crosshair; series: [{name, color, values[]}], labels: x labels
  function lines(w, labels, series, opt) {
    opt = opt || {};
    const ml = 36, mr = Math.min(120, 14 + 6.6 * Math.max(...series.map(s => s.name.length))), mt = 14, mb = 28, h = opt.h || 260, iw = w - ml - mr, ih = h - mt - mb;
    const all = series.flatMap(s => s.values).filter(v => v != null);
    const ymax = opt.ymax || Math.ceil(Math.max(...all) * 1.1 / (opt.step || 20)) * (opt.step || 20);
    const x = i => ml + iw * i / (labels.length - 1), y = v => mt + ih * (1 - v / ymax);
    let g = "";
    const ticks = opt.ticks || 4;
    for (let k = 0; k <= ticks; k++) { const v = ymax * k / ticks; g += "<line class='grid' x1='" + ml + "' x2='" + (w - mr) + "' y1='" + y(v) + "' y2='" + y(v) + "'/><text x='" + (ml - 6) + "' y='" + (y(v) + 4) + "' text-anchor='end'>" + nf(v, opt.dec || 0) + "</text>"; }
    const every = Math.ceil(labels.length / Math.max(2, Math.floor(iw / 62)));
    labels.forEach((l, i) => { if (i % every === 0 || (i === labels.length - 1 && (labels.length - 1) % every >= every / 2)) g += "<text x='" + x(i) + "' y='" + (h - 8) + "' text-anchor='middle'>" + esc(l) + "</text>"; });
    if (opt.ref != null) g += "<line x1='" + ml + "' x2='" + (w - mr) + "' y1='" + y(opt.ref) + "' y2='" + y(opt.ref) + "' stroke='" + css("--axis") + "' stroke-width='1.5'/>";
    (opt.marks || []).forEach(m => { const xx = ml + iw * m.at / (labels.length - 1); g += "<line x1='" + xx + "' x2='" + xx + "' y1='" + mt + "' y2='" + (mt + ih) + "' stroke='" + css("--ink-2") + "' stroke-width='1' stroke-dasharray='3 3'/><text x='" + (xx + 4) + "' y='" + (mt + 10) + "' class='lbl' style='font-size:11px'>" + esc(m.label) + "</text>"; });
    series.forEach(s => {
      let d = ""; s.values.forEach((v, i) => { if (v == null) return; d += (d ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); });
      g += "<path d='" + d + "' fill='none' stroke='" + s.color + "' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/>";
      s.values.forEach((v, i) => { if (v != null) g += "<circle cx='" + x(i) + "' cy='" + y(v) + "' r='3' fill='" + s.color + "' stroke='" + css("--surface") + "' stroke-width='1.5'/>"; });
      const li = s.values.length - 1; g += "<text x='" + (x(li) + 8) + "' y='" + (y(s.values[li]) + 4) + "' class='lbl'>" + esc(s.name) + "</text>";
    });
    // crosshair hit areas: one per x
    labels.forEach((l, i) => {
      const x0 = i === 0 ? ml : (x(i - 1) + x(i)) / 2, x1 = i === labels.length - 1 ? w - mr : (x(i) + x(i + 1)) / 2;
      const tipHtml = "<b>" + esc(l) + "</b><br>" + series.map(s => esc(s.name) + ": " + nf(s.values[i], opt.dec == null ? 1 : opt.dec + 1) + (opt.unit ? " " + opt.unit : "")).join("<br>");
      g += "<rect class='xhair' x='" + x0 + "' y='" + mt + "' width='" + Math.max(1, x1 - x0) + "' height='" + ih + "' fill='transparent' data-tip='" + esc(tipHtml) + "'/>";
    });
    return svg(w, h, g, "line chart");
  }

  // ---------- network data ----------
  const CATC = { elcat: "--s1", tns: "--s2", ipnet: "--s3", kz: "--s4", uz: "--s5", kgother: "--s6", ru: "--s7", intl: "--neutral" };
  const CATL = { elcat: "ElCat", tns: "TNS-Plus (KZ)", ipnet: "IPNET", kz: { ru: "Другие KZ (Transtelecom, Kazakhtelecom)", en: "Other Kazakh (Transtelecom, Kazakhtelecom)", ky: "Башка KZ (Transtelecom, Kazakhtelecom)" }, uz: "Uzbektelecom", kgother: { ru: "Другой кыргызский оператор", en: "Other Kyrgyz operator", ky: "Башка кыргыз оператору" }, ru: { ru: "Российские (Ростелеком, Вымпелком, CMI)", en: "Russian (Rostelecom, Vimpelcom, CMI)", ky: "Орусиялык (Ростелеком, Вымпелком, CMI)" }, intl: { ru: "Прочие зарубежные", en: "Other foreign", ky: "Башка чет элдик" } };
  const catLabel = k => { const v = CATL[k]; return typeof v === "string" ? v : (v[lang] || v.ru); };

  // ---------- sections ----------
  const SECTIONS = ["overview", "network", "legal", "timeline", "precedents", "compare", "impact", "open", "contribute", "sources"];
  const TOPIC = { overview: "overview", network: "network", legal: "legal", timeline: "timeline", precedents: "precedents", impact: "impact", open: "open", contribute: "contribute", sources: "sources" };

  // ---------- dashboard home ----------
  const NUMRE = /-?\d+(?:[.,]\d+)?/;
  const countSpan = v => { const m = String(v).match(NUMRE); if (!m) return esc(v); const pre = String(v).slice(0, m.index), post = String(v).slice(m.index + m[0].length); return esc(pre) + "<span class='cu' data-to='" + m[0] + "'>" + esc(m[0]) + "</span>" + esc(post); };
  const daysTo = iso => Math.max(0, Math.ceil((new Date(iso + "T00:00:00+06:00") - new Date()) / 86400000));
  // live countdown to the Resolution 756 schedule deadline: 27 Jan 2027, 00:00 Bishkek time (UTC+6)
  // any future dated item gets the same live counter (dates are midnight Bishkek time)
  const cdEnd = iso => new Date(iso + "T00:00:00+06:00").getTime();
  const CD_END = cdEnd("2027-01-27");
  const pad2 = n => String(n).padStart(2, "0");
  const DAYW = { ru: { one: "день", few: "дня", many: "дней" }, en: { one: "day", other: "days" } };
  const daysWord = n => { const w = DAYW[lang]; if (!w) return T("ui.days"); const f = new Intl.PluralRules(lang).select(n); return w[f] || w.many || w.other || T("ui.days"); };
  const cdParts = (end = CD_END) => {
    const t = Math.max(0, Math.floor((end - Date.now()) / 1000));
    return { d: Math.floor(t / 86400), h: Math.floor(t % 86400 / 3600), m: Math.floor(t % 3600 / 60), s: t % 60 };
  };
  const liveText = end => { const p = cdParts(end); return p.d + " " + daysWord(p.d) + " " + pad2(p.h) + ":" + pad2(p.m) + ":" + pad2(p.s); };
  setInterval(() => {
    document.querySelectorAll(".live-cd").forEach(el => { if (el.offsetParent !== null) el.textContent = liveText(cdEnd(el.dataset.end)); });
    const tile = document.querySelector(".tile-cd");
    if (!tile || tile.offsetParent === null) return;
    const p = cdParts(), d = tile.querySelector(".cd-d");
    if (d && d.dataset.to !== String(p.d)) { d.dataset.to = p.d; d.textContent = p.d; const w = tile.querySelector(".cd-dw"); if (w) w.textContent = daysWord(p.d); }
    tile.querySelector(".cd-h").textContent = pad2(p.h);
    tile.querySelector(".cd-m").textContent = pad2(p.m);
    tile.querySelector(".cd-s").textContent = pad2(p.s);
  }, 1000);
  let donutKey = "after";
  function donutSVG(v) {
    const segs = [{ k: "elcat_only", c: "var(--d1)", l: T("ui.via_elcat") }, { k: "mixed", c: "var(--d2)", l: T("ui.mixed") }, { k: "no_elcat", c: "var(--d3)", l: T("ui.bypass") }];
    const tot = segs.reduce((a, x) => a + (v[x.k] || 0), 0); let acc = 0, arcs = "";
    segs.forEach((x, i) => { const pct = 100 * (v[x.k] || 0) / tot; if (pct <= 0) return; arcs += "<circle class='arc' r='42' cx='60' cy='60' pathLength='100' stroke='" + x.c + "' stroke-dasharray='" + Math.max(0, pct - 0.8).toFixed(2) + " " + (100 - Math.max(0, pct - 0.8)).toFixed(2) + "' stroke-dashoffset='" + (-acc).toFixed(2) + "' style='--d:" + (i * 0.15) + "s' data-tip='" + esc("<b>" + x.l + "</b>: " + nf(pct) + "% (" + (v[x.k] || 0) + " /24)") + "'/>"; acc += pct; });
    const main = 100 * (v.elcat_only || 0) / tot;
    return "<div class='donut'><svg viewBox='0 0 120 120' role='img' aria-label='donut'><circle r='42' cx='60' cy='60' class='track'/>" + arcs + "<text x='60' y='60' text-anchor='middle' class='dv'>" + nf(main, 0) + "%</text><text x='60' y='76' text-anchor='middle' class='dl'>" + esc(T("ui.via_elcat")) + "</text></svg>" +
      "<ul class='dlegend'>" + segs.map(x => "<li><i style='background:" + x.c + "'></i><span>" + esc(x.l) + "</span><b>" + nf(100 * (v[x.k] || 0) / tot) + "%</b></li>").join("") + "</ul></div>";
  }
  function barsHTML(rows, color) {
    const max = Math.max(...rows.map(r => r.v));
    return "<ul class='hbars'>" + rows.map((r, i) => "<li><span class='hb-l'>" + esc(r.l) + "</span><span class='hb-t'><span class='hb-f' style='width:" + (100 * r.v / max).toFixed(1) + "%;background:" + color + ";--d:" + (i * 0.07) + "s'></span></span><b>" + nf(r.v) + "%</b></li>").join("") + "</ul>";
  }
  function sparkSVG(a, b) {
    const w = 300, h = 90, all = a.concat(b), mx = Math.max(...all) * 1.1;
    const pts = arr => arr.map((v, i) => (i * w / (arr.length - 1)).toFixed(1) + "," + (h - h * v / mx).toFixed(1)).join(" ");
    return "<svg viewBox='0 0 " + w + " " + (h + 4) + "' class='spark' preserveAspectRatio='none' aria-hidden='true'><polyline class='draw' points='" + pts(a) + "' stroke='var(--d1)'/><polyline class='draw' points='" + pts(b) + "' stroke='var(--d3)' style='--d:.2s'/></svg>";
  }
  function renderOverview() {
    const s = T("summary"), hm = D.asn.headline;
    const kpiTopic = ["network", "network", "legal", "timeline", "impact", "precedents"];
    const kpis = s.kpis.map((x, i) => i === 3 ? "" : "<div class='card tile' data-t='" + kpiTopic[i] + "' style='--i:" + i + "'><div class='v'>" + countSpan(x.value) + "</div><div class='l'>" + esc(x.label) + "</div><div class='meta'>" + badge(x.status) + "</div>" + chips(x.src) + "</div>").join("");
    const left = cdParts(), days = left.d;
    const unit = (cls, v, k) => "<span class='cd-u'><b class='" + cls + "'>" + pad2(v) + "</b><small>" + esc(T("ui." + k)) + "</small></span>";
    const cd = "<div class='card tile tile-cd' data-t='timeline' style='--i:3'><div class='kick'><i class='cd-dot' aria-hidden='true'></i>" + esc(T("ui.countdown_k")) + "</div><div class='v'><span class='cu cd-d' data-to='" + days + "'>" + days + "</span> <small class='cd-dw'>" + esc(daysWord(days)) + "</small></div>" +
      "<div class='cd-live' aria-hidden='true'>" + unit("cd-h", left.h, "hours") + unit("cd-m", left.m, "minutes") + unit("cd-s", left.s, "seconds") + "</div><div class='l'>" + esc(s.kpis[3].label) + "</div><div class='meta'>" + badge(s.kpis[3].status) + "</div>" + chips(s.kpis[3].src) + "</div>";
    const fo = hm.foreign_handoff_as_share_of_paths.current_2026_11_29;
    const fbars = Object.entries(fo).slice(0, 5).map(([k, v]) => ({ l: k.replace(/^\d+ /, ""), v }));
    const ok = D.ookla.data, fx = ok.filter(r => r.type === "fixed").map(r => r.kyrgyzstan.down_mbps), mb = ok.filter(r => r.type === "mobile").map(r => r.kyrgyzstan.down_mbps);
    const charts3 =
      "<div class='card tile tile-chart' data-t='network' style='--i:6'><div class='th'><h3>" + esc(T("charts.dependence.title")) + "</h3><div class='tabs' role='group'><button data-donut='before' aria-pressed='" + (donutKey === "before") + "'>" + esc(T("ui.before")) + "</button><button data-donut='after' aria-pressed='" + (donutKey === "after") + "'>" + esc(T("ui.after")) + "</button></div></div><div id='donut-host'>" + donutSVG(donutKey === "after" ? hm.current_2026_11_29 : hm.baseline_2025_06_01) + "</div>" + chips(["data/asn-map.json"]) + "</div>" +
      "<div class='card tile tile-chart' data-t='network' style='--i:7;--shade:9'><div class='th'><h3>" + esc(T("charts.foreign.title")) + "</h3><span class='pill'>" + esc(T("ui.after")) + "</span></div>" + barsHTML(fbars, "var(--d1)") + chips(["data/asn-map.json"]) + "</div>" +
      "<div class='card tile tile-chart' data-t='impact' style='--i:8'><div class='th'><h3>" + esc(T("charts.speeds.title")) + "</h3><span class='pill'>2024–2026</span></div><div class='sparkrow'><div><div class='v sm'><span class='cu' data-to='" + nf(fx[fx.length - 1], 0) + "'>" + nf(fx[fx.length - 1], 0) + "</span> <small>" + esc(T("ui.mbps")) + "</small></div><div class='l'><i class='dot' style='background:var(--d1)'></i>" + esc(T("ui.fixed")) + "</div></div><div><div class='v sm'><span class='cu' data-to='" + nf(mb[mb.length - 1], 0) + "'>" + nf(mb[mb.length - 1], 0) + "</span> <small>" + esc(T("ui.mbps")) + "</small></div><div class='l'><i class='dot' style='background:var(--d3)'></i>" + esc(T("ui.mobile")) + "</div></div></div>" + sparkSVG(fx, mb) + chips(["data/measurements/ookla-kg-quarterly-2024Q1-2026Q3.json"]) + "</div>";
    const dossier = "<a class='card tile tile-dossier' href='dossier.html?lang=" + lang + "' style='--i:9'><span class='kick'>" + esc(T("ui.dossier_kicker")) + "</span><span class='dt'>" + esc(T("ui.dossier_cta")) + "</span><span class='ds'>" + esc(T("ui.dossier_sub")) + "</span><span class='go'>→</span></a>";
    const counts = { network: D.asn.findings.length, legal: D.legal.powers.length, timeline: timelineItems().length, precedents: D.precedents.events.length, compare: (T("compare.findings") || []).length, impact: D.impact.hypothesis_preferential_capacity.evidence_for.length + D.impact.hypothesis_preferential_capacity.evidence_against.length, open: (T("open") || []).length, contribute: "", sources: D.sources.length };
    const explore = SECTIONS.slice(1).map((v, i) => "<a class='card tile tile-x' data-t='" + v + "' href='#/" + v + "' style='--i:" + (10 + i) + "'><span class='xn'>" + esc(String(counts[v])) + "</span><span class='xt'>" + esc(T("ui.nav." + v)) + "</span><span class='xs'>" + esc(String(T("sections." + v + ".intro")).split(/(?<=[.!?])\s/)[0]) + "</span></a>").join("");
    const pts = s.points.map((p, i) => "<div class='kf' style='--i:" + i + "'>" + reg({ id: "S" + (i + 1), text: p.text, status: p.status, src: p.src }) + "</div>").join("");
    const sp = T("speed");
    const aTopic = { know: "network", data: "impact", unknown: "open", do: "contribute" };
    const answer = sp.answer.map((a, i) => "<div class='card tile ans' data-t='" + aTopic[a.k] + "' style='--i:" + i + "'><div class='kick'>" + esc(a.t) + "</div><p>" + esc(a.x) + "</p>" + (a.status ? "<div class='meta'>" + badge(a.status) + "</div>" : "") + chips(a.src) +
      (a.k === "do" ? "<a class='btn cta' href='#/contribute'>" + esc(sp.cta) + " →</a>" : "") + "</div>").join("");
    const speedTile = charts3.split("<div class='card tile tile-chart' data-t='impact'")[1];
    const ops = sp.ops.map((o, i) => "<details class='card tile op' data-route='" + o.route + "' style='--i:" + i + "'><summary><span class='on'>" + esc(o.name) + "</span><span class='rt'><i></i>" + esc(sp.routes[o.route]) + "</span></summary><p>" + esc(o.note) + "</p>" + chips(o.src) + "</details>").join("");
    return "<section class='view hero' id='overview' data-t='overview'><div class='wrap'><div class='kicker'>" + esc(T("ui.updated")) + " · " + esc(fdate(D.config.data_updated)) + "</div><h1>" + esc(sp.q) + "</h1><p class='lede'>" + esc(sp.lede) + "</p>" +
      (T("ui.lang_note") ? "<p class='langnote'>" + esc(T("ui.lang_note")) + "</p>" : "") +
      "<div class='dash dash-a'>" + answer + "<div class='card tile tile-chart' data-t='impact'" + speedTile + "</div>" +
      "<h2 class='dh'>" + esc(sp.pick) + "</h2><p class='dsub'>" + esc(sp.pick_sub) + "</p><div class='oplegend'>" + ["elcat", "partial", "bypass"].map(r => "<span data-route='" + r + "'><i></i>" + esc(sp.routes[r]) + "</span>").join("") + "</div><div class='dash dash-ops'>" + ops + "</div>" +
      "<h2 class='dh'>" + esc(sp.bigger) + "</h2><p class='dsub'>" + esc(sp.bigger_sub) + "</p>" +
      "<div class='dash'>" + kpis + cd + charts3.split("<div class='card tile tile-chart' data-t='impact'")[0] + dossier + "</div>" +
      "<h2 class='dh'>" + esc(T("ui.explore")) + "</h2><div class='dash dash-x'>" + explore + "</div>" +
      "<h2 class='dh'>" + esc(T("ui.key_findings")) + "</h2><div class='kfrow'>" + pts + "</div></div></section>";
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-donut]"); if (!b) return; donutKey = b.dataset.donut; document.querySelectorAll("[data-donut]").forEach(x => x.setAttribute("aria-pressed", x === b)); const hm = D.asn.headline; document.getElementById("donut-host").innerHTML = donutSVG(donutKey === "after" ? hm.current_2026_11_29 : hm.baseline_2025_06_01); });

  function timelineItems() {
    const it = [];
    D.legal.events.forEach(e => {
      const kind = /milestone|statement/.test(e.type) && /L07|L09|L12|L15|L16|L17/.test(e.id) ? "legal" : "legal";
      it.push({ id: e.id, date: e.date, kind, title: TX("legal", e.id, "title", lang === "en" ? (e.title || e.title_ru) : ""), text: TX("legal", e.id, "text", e.summary), status: e.verification, src: e.sources });
    });
    D.precedents.events.forEach(e => it.push({ id: e.id, date: ((e.dates || "").match(/^\d{4}(-\d\d){0,2}/) || [e.dates])[0], kind: "precedent", title: TX("precedents", e.id, "title", ""), text: TX("precedents", e.id, "text", e.description), status: e.status || (e.measured ? "measured" : "media"), src: e.sources }));
    D.precedents.related_kyrgyz_developments.forEach(e => { if (e.id === "R1" || e.id === "R2") return; it.push({ id: e.id, date: e.date, kind: e.id === "R3" ? "network" : "legal", title: TX("related", e.id, "title", ""), text: TX("related", e.id, "text", e.summary), status: e.verification, src: e.sources || [e.source] }); });
    (T("netevents") || []).forEach(e => it.push({ id: e.id, date: e.date, kind: "network", title: e.title, text: e.text, status: e.status, src: e.src }));
    it.forEach(x => { if (!x.title) { x.title = x.text.split(/[.:]/)[0].slice(0, 90); } });
    return it.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }
  let tlFilter = "all";
  function renderTimeline() {
    const f = ["all", "legal", "network", "precedent"].map(k => "<button data-tl='" + k + "' aria-pressed='" + (tlFilter === k) + "'>" + esc(T("ui.filter_" + k, k)) + "</button>").join("");
    const today = D.config.data_updated;
    const col = { legal: "var(--s7)", network: "var(--s1)", precedent: "var(--s2)" };
    const li = timelineItems().map(x => "<li data-kind='" + x.kind + "' class='" + (String(x.date) > today ? "future" : "") + "' style='--c:" + col[x.kind] + "'" + (tlFilter !== "all" && tlFilter !== x.kind ? " hidden" : "") + "><div class='date'>" + esc(fdate(x.date)) + (/^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) && cdEnd(x.date) > Date.now() ? "<span class='live-cd' data-end='" + x.date + "'>" + liveText(cdEnd(x.date)) + "</span>" : "") + "</div>" + reg({ id: "t-" + x.id, title: x.title, text: x.text, status: x.status, src: x.src, kind: T("ui.filter_" + x.kind, x.kind), collapse: true }) + "</li>").join("");
    return block("timeline", "<div class='filters' role='group'>" + f + "</div><ol class='tl'>" + li + "</ol>");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tl]"); if (!b) return; tlFilter = b.dataset.tl;
    document.querySelectorAll("[data-tl]").forEach(x => x.setAttribute("aria-pressed", x === b));
    document.querySelectorAll("ol.tl > li").forEach(li => { li.hidden = tlFilter !== "all" && li.dataset.kind !== tlFilter; });
  });

  const block = (key, inner) => "<section class='block view' data-t='" + key + "' id='" + key + "'><div class='wrap'><h2>" + esc(T("sections." + key + ".title")) + "</h2><p class='intro'>" + esc(T("sections." + key + ".intro")) + "</p>" + inner + "</div></section>";

  function renderNetwork() {
    const fs = D.asn.findings.map(f => reg({ id: f.id, title: TX("findings", f.id, "title", ""), text: TX("findings", f.id, "text", f.text), status: f.status, src: f.evidence }));
    const ext = D.asn.meta.method_note;
    return block("network",
      "<a class='card dossier-cta' href='dossier.html?lang=" + lang + "'><span class='dc-k'>" + esc(T("ui.dossier_kicker")) + "</span><span class='dc-t'>" + esc(T("ui.dossier_cta")) + " →</span><span class='dc-s'>" + esc(T("ui.dossier_sub")) + "</span></a>" +
      "<div class='card chart' id='netmap'><div class='head'><h3>" + esc(T("ui.netmap_title")) + "</h3><div class='tabs' role='group'><button data-snap='before' aria-pressed='false'>" + esc(T("ui.before")) + "</button><button data-snap='after' aria-pressed='true'>" + esc(T("ui.after")) + "</button></div></div>" +
      "<div class='netwrap'><div class='netsvg'></div><div class='netpanel card' aria-live='polite'><p class='muted small'>" + esc(T("ui.node_hint")) + "</p></div></div>" +
      legend(["elcat", "ipnet", "tns", "kz", "uz", "ru", "kgother", "intl"].map(k => ({ c: "var(" + CATC[k] + ")", l: catLabel(k) }))) +
      "<p class='cap'>" + esc(T("ui.edges_note")) + "</p>" + chips(["data/routing/neighbours-snapshots.json", "https://stat.ripe.net/docs/data-api/api-endpoints/asn-neighbours"]) + "</div>" +
      chartBox("dependence", "c-dep", ["data/asn-map.json", "data/routing/exit-classification-2026-11-29.json", "data/routing/exit-classification-2025-06-01.json"]) +
      "<div class='grid g2'>" + chartBox("exit", "c-exit", ["data/asn-map.json"]) + chartBox("foreign", "c-foreign", ["data/asn-map.json"]) + "</div>" +
      chartBox("upstreams", "c-lanes", ["data/routing/upstream-history.json", "https://stat.ripe.net/docs/data-api/api-endpoints/asn-neighbours"]) +
      "<h3 style='margin-top:20px'>" + (L("Findings", "Выводы")) + "</h3><div class='grid g2'>" + fs.join("") + "</div>" +
      "<p class='small muted' style='margin-top:12px'>" + esc(T("ui.method")) + ": <a href='docs/methodology-routing.md'>docs/methodology-routing.md</a> · <a href='tools/fetch_ripestat.sh'>tools/fetch_ripestat.sh</a> · <a href='tools/analyze_exits.py'>tools/analyze_exits.py</a></p>");
  }
  let snapKey = "after", selNode = null;
  function drawNet() {
    const host = document.querySelector("#netmap .netsvg"); if (!host) return;
    const w = Math.max(320, host.clientWidth);
    const N = D.net.nodes, G = D.net.graph[snapKey];
    const cols = { foreign: G.foreign, transit: [8449, 61010], access: [47237, 12764, 50223, 41750, 12997, 41329, 29061, 8511, 25035, 61399, 207192, 42581, 207369] };
    const edges = G.edges.filter(e => N[e.from] && N[e.to]);
    const rh = 30, nh = 22, cw = (w - 16) / 3, nw = Math.min(150, cw - 18);
    const H = Math.max(cols.foreign.length, cols.access.length) * rh + 30;
    const pos = {};
    Object.entries(cols).forEach(([k, list], ci) => {
      const off = (H - 24 - list.length * rh) / 2 + 24;
      list.forEach((a, i) => { pos[a] = { x: 8 + ci * cw + (cw - nw) / 2, y: off + i * rh, col: ci }; });
    });
    const color = a => {
      const n = N[a] || {};
      if (n.layer === "foreign" || +a === 8449 || +a === 61010) return "var(" + CATC[n.cat || "intl"] + ")";
      const ups = edges.filter(e => e.to == a).sort((x, y) => y.power - x.power);
      if (!ups.length) return "var(--neutral)";
      const top = N[ups[0].from] || {}; return "var(" + CATC[top.layer === "access" ? "kgother" : (top.cat || "intl")] + ")";
    };
    const pw = Math.max(...edges.map(e => e.power));
    let g = "";
    [L("Foreign carriers", "Зарубежные"), L("Kyrgyz gateways", "Шлюзы КР"), L("Operators", "Операторы")].forEach((t, i) => g += "<text x='" + (8 + i * cw + cw / 2) + "' y='12' text-anchor='middle' class='lbl' style='font-size:11px'>" + esc(t) + "</text>");
    edges.forEach(e => {
      const a = pos[e.from], b = pos[e.to]; if (!a || !b) return;
      const via = e.from === 8449 || e.to === 8449 ? "--s1" : (e.from === 61010 || e.to === 61010) ? "--s3" : (N[e.from].layer === "foreign" && N[e.to].layer === "access") ? "--s2" : "--neutral";
      const sw = (1 + 4 * Math.sqrt(e.power / pw)).toFixed(1);
      let d;
      if (a.col === b.col) { const x = a.x + nw, y1 = a.y + nh / 2, y2 = b.y + nh / 2; d = "M" + x + " " + y1 + " C" + (x + 40) + " " + y1 + "," + (x + 40) + " " + y2 + "," + x + " " + y2; }
      else { const x1 = a.x + nw, y1 = a.y + nh / 2, x2 = b.x, y2 = b.y + nh / 2, mx = (x1 + x2) / 2; d = "M" + x1 + " " + y1 + " C" + mx + " " + y1 + "," + mx + " " + y2 + "," + x2 + " " + y2; }
      g += "<path class='edge' data-a='" + e.from + "' data-b='" + e.to + "' d='" + d + "' stroke='var(" + via + ")' stroke-width='" + sw + "' stroke-opacity='.55' data-tip='" + esc("<b>" + N[e.from].name + " → " + N[e.to].name + "</b><br>" + (L("seen by ", "видят ")) + e.power + (L(" collector peers", " пиров RIS"))) + "'/>";
    });
    Object.entries(pos).forEach(([a, p]) => {
      const n = N[a]; if (!n) return;
      const nm = n.name.length > Math.floor(nw / 6.4) ? n.name.slice(0, Math.floor(nw / 6.4) - 1) + "…" : n.name;
      g += "<g class='node" + (String(selNode) === a ? " sel" : "") + "' data-node='" + a + "' tabindex='0' role='button' aria-label='" + esc(n.name) + "'><rect x='" + p.x + "' y='" + p.y + "' width='" + nw + "' height='" + nh + "' rx='7' fill='" + css("--surface-2") + "'/><rect x='" + p.x + "' y='" + p.y + "' width='6' height='" + nh + "' rx='3' fill='" + color(a) + "' style='stroke:none'/><text x='" + (p.x + 12) + "' y='" + (p.y + 15) + "' class='lbl' style='font-size:11px'>" + esc(nm) + "</text></g>";
    });
    host.innerHTML = svg(w, H, g, "network map");
    if (selNode) highlight(selNode);
  }
  function highlight(a) {
    const host = document.querySelector("#netmap .netsvg"); if (!host) return;
    const con = new Set([String(a)]);
    host.querySelectorAll(".edge").forEach(p => { const on = p.dataset.a == a || p.dataset.b == a; p.classList.toggle("dim", !on); if (on) { con.add(p.dataset.a); con.add(p.dataset.b); } });
    host.querySelectorAll(".node").forEach(n => n.classList.toggle("dim", !con.has(n.dataset.node)));
  }
  function nodePanel(a) {
    const n = D.net.nodes[a], panel = document.querySelector("#netmap .netpanel"); if (!n || !panel) return;
    const G = D.net.graph[snapKey];
    const ups = G.edges.filter(e => e.to == a).map(e => (D.net.nodes[e.from] || { name: "AS" + e.from }).name + " (" + e.power + ")");
    const downs = G.edges.filter(e => e.from == a).map(e => (D.net.nodes[e.to] || { name: "AS" + e.to }).name);
    const op = D.asn.operators.find(o => o.asn == a) || {};
    panel.innerHTML = "<h4>" + esc(n.name) + "</h4><dl><dt>ASN</dt><dd>AS" + a + "</dd>" + (n.role ? "<dt>" + (L("Role", "Роль")) + "</dt><dd>" + esc(T("nodes." + a + ".role", n.role)) + "</dd>" : "") + (n.country ? "<dt>" + (L("Country", "Страна")) + "</dt><dd>" + esc(n.country) + "</dd>" : "") +
      "<dt>" + (L("Upstreams", "Выше")) + "</dt><dd>" + esc(ups.join(", ") || "—") + "</dd><dt>" + (L("Customers", "Ниже")) + "</dt><dd>" + esc(downs.join(", ") || "—") + "</dd>" +
      (n.dependency ? "<dt>" + (L("ElCat dependency (Nov 2026)", "Зависимость от ЭлКат")) + "</dt><dd>" + esc(T("nodes." + a + ".dep", n.dependency)) + "</dd>" : "") +
      (n.kg_ix != null ? "<dt>KG-IX</dt><dd>" + (n.kg_ix ? "✓" : "—") + "</dd>" : "") + (n.note ? "<dt>" + (L("Note", "Примечание")) + "</dt><dd>" + esc(T("nodes." + a + ".note", n.note)) + "</dd>" : "") + "</dl>" +
      chips([n.neighbours_api, n.ripestat]) + "<p class='small muted'>" + (L("Power = number of RIPE RIS collector peers that see the link.", "Число — сколько пиров RIPE RIS видят связь.")) + "</p>";
  }
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-snap]"); if (s) { snapKey = s.dataset.snap; document.querySelectorAll("[data-snap]").forEach(b => b.setAttribute("aria-pressed", b === s)); drawNet(); if (selNode) nodePanel(selNode); return; }
    const n = e.target.closest("[data-node]"); if (n) { selNode = n.dataset.node; drawNet(); nodePanel(selNode); }
  });
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.node) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });

  function renderLegal() {
    const P = D.legal.powers.map(p => {
      const f = k => TX("powers", p.id, k, { who: p.who_orders, grounds: p.grounds, what: p.what, court: p.court, limit: p.time_limit }[k]);
      const court = f("court");
      const no = /^(не нужен|not required|none|не упоминается)/i.test(court) || /^Not required/.test(p.court || "");
      const extra = "<dl>" + [["who", f("who")], ["grounds", f("grounds")], ["scope", f("what")], ["court", court], ["limit", f("limit")]].filter(x => x[1] && x[1] !== "—").map(([k, v]) => "<dt>" + esc(T("ui." + k)) + "</dt><dd" + (k === "court" && no ? " class='court-no'" : "") + ">" + esc(v) + "</dd>").join("") + "</dl>";
      return "<div class='power'>" + reg({ id: p.id, title: TX("powers", p.id, "title", p.instrument), status: p.verification, src: [p.source], extra }) + "</div>";
    }).join("");
    return block("legal", "<div class='grid g2'>" + P + "</div>");
  }

  function renderPrecedents() {
    const cards = D.precedents.events.map(e => {
      const rel = TX("precedents", e.id, "relevance", e.relevance_today || (e.kyrgyz_spillover && e.kyrgyz_spillover.finding));
      const types = (e.types || []).map(t => "<span class='badge'>" + esc(T("ui.types." + t, t.replace(/_/g, " "))) + "</span>").join("");
      const extra = "<div class='meta'>" + types + "</div>" + (rel ? "<p class='small' style='margin:0'><b>" + (L("Why it matters: ", "Почему это важно: ")) + "</b>" + esc(rel) + "</p>" : "");
      return reg({ id: e.id, title: TX("precedents", e.id, "title", e.country), date: "", text: TX("precedents", e.id, "text", e.description), status: e.status || "media", src: e.sources, extra });
    }).join("");
    const rel = D.precedents.related_kyrgyz_developments.map(r => reg({ id: r.id, date: r.date, text: TX("related", r.id, "text", r.summary), status: r.verification, src: r.sources || [r.source] })).join("");
    return block("precedents", chartBox("kz2022", "c-kz", ["data/measurements/ioda-KZ-2022-01-03_11.json", "data/measurements/ioda-KG-2022-01-03_11.json", D.ioda.source]) +
      "<div class='grid g2' style='margin-top:12px'>" + cards + "</div><h3 style='margin-top:20px'>" + (L("Related developments in Kyrgyzstan", "Связанные события в Кыргызстане")) + "</h3><div class='grid g2'>" + rel + "</div>");
  }

  // ---------- regional comparison ----------
  const R = D.region;
  const cname = c => (R.names[c] && (R.names[c][lang] || R.names[c].ru)) || c;
  const cmpRows = () => [["ca", R.groups.ca], ["other", R.groups.other]];
  const cstat = id => { const f = (C.en.compare.findings || []).find(x => x.id === id); return f && f.status; };
  let cmpType = "fixed";
  function ooklaRow(type, period) { const e = D.ookla_region.data.find(r => r.type === type && r.period === period); return e ? e.countries : {}; }
  // grouped horizontal bars: before (neutral) and after (accent) per country
  function cmpSpeed(w) {
    const a = ooklaRow(cmpType, "2025-Q2"), b = ooklaRow(cmpType, "2026-Q3"), bad = R.speed_unreliable_2026.countries;
    const lw = Math.min(150, w * 0.32), bh = 9, rowh = 30, gh = 26;
    const max = Math.max(...Object.values(a).concat(Object.values(b)).filter(Boolean).map(v => v.down_mbps));
    const sx = v => (w - lw - 48) * v / max;
    let g = "", y = 0;
    cmpRows().forEach(([gk, list]) => {
      g += "<text x='0' y='" + (y + 16) + "' class='lbl' style='font-weight:600'>" + esc(T("compare." + gk)) + "</text>"; y += gh;
      list.forEach(c => {
        const hl = c === "KGZ";
        g += "<text x='0' y='" + (y + 15) + "' class='lbl'" + (hl ? " style='font-weight:700'" : "") + ">" + esc(cname(c)) + "</text>";
        [["a", a[c]], ["b", b[c]]].forEach(([k, v], j) => {
          const val = v && v.down_mbps, yy = y + j * (bh + 3) + 3, unrel = k === "b" && bad.includes(c);
          const col = k === "a" ? css("--neutral") : unrel ? css("--mid") : hl ? css("--s2") : css("--s1");
          const nm = k === "a" ? T("compare.q_before") : T("compare.q_after");
          g += "<rect x='" + lw + "' y='" + yy + "' width='" + Math.max(val ? 3 : 0, sx(val || 0)) + "' height='" + bh + "' rx='3' fill='" + col + "' data-tip='" + esc("<b>" + cname(c) + "</b><br>" + nm + ": " + nf(val) + " " + T("ui.mbps") + (v ? "<br>" + nf(v.tests, 0) + " tests" : "") + (unrel ? "<br>" + T("compare.few_tests") : "")) + "'/>";
          g += "<text x='" + (lw + Math.max(3, sx(val || 0)) + 5) + "' y='" + (yy + bh - 1) + "'" + (unrel ? " style='opacity:.6'" : "") + ">" + (val ? nf(val, 0) + (unrel ? " ?" : "") : "—") + "</text>";
        });
        y += rowh;
      });
      y += 6;
    });
    return svg(w, y, g, "speed comparison") + legend([{ c: css("--neutral"), l: T("compare.q_before") }, { c: css("--s1"), l: T("compare.q_after") }, { c: css("--s2"), l: cname("KGZ") + ", " + T("compare.q_after") }, { c: css("--mid"), l: T("compare.few_tests") }]);
  }
  const FCOL = { F: "--s3", PF: "--s4", NF: "--s2" };
  function cmpFotn(w) {
    const lw = Math.min(150, w * 0.32), bh = 14, rowh = 24, gh = 26, sx = v => (w - lw - 70) * v / 100;
    let g = "", y = 0;
    cmpRows().forEach(([gk, list]) => {
      g += "<text x='0' y='" + (y + 16) + "' class='lbl' style='font-weight:600'>" + esc(T("compare." + gk)) + "</text>"; y += gh;
      list.slice().sort((p, q) => ((R.fotn.rows[q] || {}).score || -1) - ((R.fotn.rows[p] || {}).score || -1)).forEach(c => {
        const r = R.fotn.rows[c], hl = c === "KGZ";
        g += "<text x='0' y='" + (y + 13) + "' class='lbl'" + (hl ? " style='font-weight:700'" : "") + ">" + esc(cname(c)) + "</text>";
        if (r) {
          g += "<rect x='" + lw + "' y='" + (y + 2) + "' width='" + sx(r.score) + "' height='" + bh + "' rx='3' fill='var(" + FCOL[r.status] + ")'" + (hl ? " stroke='" + css("--ink") + "' stroke-width='1.5'" : "") + " data-tip='" + esc("<b>" + cname(c) + "</b><br>" + r.score + "/100 · " + T("compare.status." + r.status) + " · FOTN " + r.edition + (r.prev != null ? "<br>" + r.prev + " → " + r.score : "")) + "'/>";
          g += "<text x='" + (lw + sx(r.score) + 5) + "' y='" + (y + 13) + "'>" + r.score + (r.edition !== 2026 ? " (" + r.edition + ")" : "") + "</text>";
        } else g += "<text x='" + lw + "' y='" + (y + 13) + "' class='muted' style='opacity:.6'>" + esc(T("compare.not_covered")) + "</text>";
        y += rowh;
      });
      y += 6;
    });
    return svg(w, y, g, "freedom scores") + legend(["F", "PF", "NF"].map(k => ({ c: "var(" + FCOL[k] + ")", l: T("compare.status." + k) })));
  }
  function renderCompare() {
    const cf = T("compare");
    const fs = (cf.findings || []).map(f => reg({ id: f.id, title: f.title, text: f.text, status: cstat(f.id), src: ({ C1: [R.speed_unreliable_2026.source], C2: [R.speed_unreliable_2026.source], C3: R.fotn.rows.KGZ.src.concat(R.fotn.rows.KAZ.src, R.fotn.rows.UZB.src), C4: R.gateways.flatMap(g => g.src).filter(u => /^https/.test(u)).slice(0, 6), C5: R.shutdowns_2025.src, C6: R.price_gb_2023.src })[f.id] })).join("");
    const speedHead = "<div class='tabs' role='group'><button data-cmpt='fixed' aria-pressed='" + (cmpType === "fixed") + "'>" + esc(T("ui.fixed")) + "</button><button data-cmpt='mobile' aria-pressed='" + (cmpType === "mobile") + "'>" + esc(T("ui.mobile")) + "</button></div>";
    const gw = R.gateways.map(x => {
      const extra = "<div class='meta'><span class='badge gw gw-" + x.regime + "'>" + esc(T("compare.regime." + x.regime)) + "</span></div>";
      return reg({ id: x.id, title: cname(x.c), text: lang === "en" ? x.text : (T("compare_gw." + x.id) || x.text), status: x.status, src: x.src, extra });
    }).join("");
    const f26 = ooklaRow("fixed", "2026-Q3"), m26 = ooklaRow("mobile", "2026-Q3"), bad = R.speed_unreliable_2026.countries;
    const gwBy = Object.fromEntries(R.gateways.map(x => [x.c, x.regime]));
    const sp = (o, c) => o[c] ? nf(o[c].down_mbps, 0) + (bad.includes(c) ? "?" : "") : "—";
    const mtx = tableHTML([T("compare.country"), T("compare.fixed26"), T("compare.mobile26"), T("compare.fotn"), T("compare.shut"), T("compare.price"), T("compare.gateway")],
      R.groups.ca.concat(R.groups.other).map(c => { const fo = R.fotn.rows[c], pr = R.price_gb_2023.rows[c], sh = R.shutdowns_2025.counts[c];
        return [cname(c), sp(f26, c), sp(m26, c), fo ? fo.score + " (" + fo.edition + ")" : "—", sh == null ? "—" : sh + (R.shutdowns_2025.cross_border.includes(c) ? "*" : ""), pr ? "$" + pr[0].toFixed(2).replace(".", lang === "en" ? "." : ",") + " (#" + pr[1] + ")" : "—", gwBy[c] ? T("compare.regime." + gwBy[c]) : "—"]; }));
    return block("compare",
      "<h3>" + esc(cf.findings_title) + "</h3><div class='grid g2'>" + fs + "</div>" +
      "<div style='margin-top:16px'>" + chartBox("cmp_speed", "c-cmp-speed", [R.speed_unreliable_2026.source, "https://github.com/teamookla/ookla-open-data"], speedHead) + "</div>" +
      "<div style='margin-top:12px'>" + chartBox("cmp_fotn", "c-cmp-fotn", [...new Set(Object.values(R.fotn.rows).flatMap(r => r.src))]) + "</div>" +
      "<h3 style='margin-top:22px'>" + esc(T("compare.gw_title")) + "</h3><p class='small muted'>" + esc(T("compare.gw_sub")) + "</p><div class='grid g2'>" + gw + "</div>" +
      "<div class='card' style='margin-top:16px'><h3>" + esc(T("compare.matrix_title")) + "</h3>" + mtx + "<p class='cap'>" + esc(T("compare.matrix_note")) + "</p>" + chips(["data/region.json", R.speed_unreliable_2026.source].concat(R.shutdowns_2025.src, R.price_gb_2023.src)) + "</div>" +
      "<p class='small muted' style='margin-top:12px'>" + esc(T("ui.method")) + ": <a href='tools/ookla_region.py'>tools/ookla_region.py</a> · <a href='data/region.json'>data/region.json</a></p>");
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-cmpt]"); if (!b) return; cmpType = b.dataset.cmpt; document.querySelectorAll("[data-cmpt]").forEach(x => x.setAttribute("aria-pressed", x === b)); const c = charts.find(c => c.el.id === "c-cmp-speed"); if (c) { c.el.querySelector(".tbl").innerHTML = c.table(); redraw(c); } });

  function renderImpact() {
    const I = D.impact, H = I.hypothesis_preferential_capacity;
    const ev = (list, key) => list.map(x => "<li>" + esc(lang === "en" ? x.text : (T("impact." + x.id) || x.text)) + " " + badge(x.status) + chips(x.sources) + "</li>").join("");
    const retail = I.prices.retail_snapshot_2026_12_01;
    const rt = tableHTML([L("Operator", "Оператор"), L("Plan", "Тариф"), L("Som", "Сом"), L("Days", "Дней"), L("Data", "Трафик")],
      retail.mobile.map(r => [r.operator, r.plan, r.som, r.days, r.data_gb ? r.data_gb + " GB" : r.data])) +
      tableHTML([L("Operator", "Оператор"), L("Plan", "Тариф"), L("Som/month", "Сом/мес"), "Mbit/s"], retail.fixed.map(r => [r.operator, r.plan, r.som, r.mbps]));
    const retailSrc = [...new Set(retail.mobile.concat(retail.fixed).map(r => r.source))];
    return block("impact",
      chartBox("speeds", "c-speed", ["data/measurements/ookla-kg-quarterly-2024Q1-2026Q3.json", "https://github.com/teamookla/ookla-open-data"]) +
      "<div class='grid g2' style='margin-top:12px'>" +
      reg({ id: "I-speed", title: L("What the speed data shows", "Что показывают данные о скорости"), text: T("impact.speeds_reading"), status: "measured", src: ["data/measurements/ookla-kg-quarterly-2024Q1-2026Q3.json"] }) +
      reg({ id: "I-compl", title: L("Complaints and responses", "Жалобы и ответы"), text: T("impact.complaints"), status: "media", src: I.speeds.complaints.sources.concat(I.speeds.ookla_global_index_as_reported.sources) }) +
      reg({ id: "I-price", title: L("Prices", "Цены"), text: T("impact.prices"), status: "media", src: I.prices.wholesale.sources.concat(I.prices.wholesale.historical_sources) }) +
      "<div class='card'><h3>" + (L("Retail plans, 1 Dec 2026", "Розничные тарифы на 1.12.2026")) + "</h3>" + rt + chips(retailSrc) + "</div></div>" +
      "<h3 style='margin-top:22px'>" + esc(T("impact.question")) + "</h3>" +
      "<div class='vs'><div class='card'><h3>⊕ " + esc(T("ui.for")) + "</h3><ul>" + ev(H.evidence_for) + "</ul></div><div class='card'><h3>⊖ " + esc(T("ui.against")) + "</h3><ul>" + ev(H.evidence_against) + "</ul></div></div>" +
      "<div style='margin-top:12px'>" + reg({ id: "I-assess", title: T("ui.assessment"), text: T("impact.assessment"), status: "inference", src: ["data/impact.json", "data/measurements/atlas-ping-peak-vs-night.json"] }) + "</div>" +
      chartBox("loss", "c-loss", ["data/measurements/atlas-ping-peak-vs-night.json", "https://atlas.ripe.net/measurements/1005/"], "<div class='tabs' role='group'><button data-pm='loss' aria-pressed='true'>" + (L("Loss", "Потери")) + "</button><button data-pm='rtt' aria-pressed='false'>" + (L("Latency", "Задержка")) + "</button></div>"));
  }
  let probeMetric = "loss";
  document.addEventListener("click", e => { const b = e.target.closest("[data-pm]"); if (!b) return; probeMetric = b.dataset.pm; document.querySelectorAll("[data-pm]").forEach(x => x.setAttribute("aria-pressed", x === b)); const c = charts.find(c => c.el.id === "c-loss"); if (c) { c.el.querySelector(".cap").textContent = T("charts." + probeMetric + ".caption"); c.el.querySelector("h3").textContent = T("charts." + probeMetric + ".title"); redraw(c); } });
  function drawProbes(w) {
    const rows = D.probes, lw = Math.min(190, w * .44), rh = 22, top = 20, groups = ["ElCat", "IPNET"];
    let g = "", y = top, k = probeMetric;
    const vals = rows.flatMap(r => ["pre", "mid", "post"].map(p => r[p] && r[p][k === "loss" ? "loss" : "rtt"])).filter(v => v != null);
    const stp = k === "loss" ? 5 : 40, max = Math.ceil(Math.max(...vals) / stp) * stp;
    const sx = v => lw + (w - lw - 16) * v / max;
    const steps = []; for (let v = 0; v <= max; v += stp) steps.push(v);
    let body = "";
    groups.forEach(gp => {
      body += "<text x='0' y='" + (y + 12) + "' class='lbl'>" + (gp === "ElCat" ? (L("Networks behind ElCat", "Сети за ЭлКат")) : (L("Networks behind IPNET", "Сети за IPNET"))) + "</text>"; y += rh;
      rows.filter(r => r.path === gp).forEach(r => {
        body += "<text x='8' y='" + (y + 14) + "'>" + esc(r.name) + " · #" + r.probe + "</text>";
        const pts = ["pre", "mid", "post"].map(p => r[p] ? [p, r[p][k === "loss" ? "loss" : "rtt"]] : null).filter(Boolean);
        if (pts.length > 1) body += "<line x1='" + sx(Math.min(...pts.map(p => p[1]))) + "' x2='" + sx(Math.max(...pts.map(p => p[1]))) + "' y1='" + (y + 10) + "' y2='" + (y + 10) + "' stroke='" + css("--axis") + "' stroke-width='2'/>";
        pts.forEach(([p, v]) => { const col = css(p === "pre" ? "--o1" : p === "mid" ? "--o2" : "--o3"); body += "<circle cx='" + sx(v) + "' cy='" + (y + 10) + "' r='5' fill='" + col + "' stroke='" + css("--surface") + "' stroke-width='2' data-tip='" + esc("<b>" + r.name + " · probe " + r.probe + "</b><br>" + ({ pre: T("ui.before"), mid: L("November 2025", "Ноябрь 2025"), post: T("ui.after") })[p] + ": " + nf(v) + (k === "loss" ? "%" : " ms") + (r[p].evening != null ? "<br>" + (L("evening − night: ", "вечер − ночь: ")) + nf(r[p].evening) + " ms" : "")) + "'/>"; });
        y += rh;
      });
      y += 6;
    });
    steps.forEach(v => { g += "<line class='grid' x1='" + sx(v) + "' x2='" + sx(v) + "' y1='" + (top - 4) + "' y2='" + y + "'/><text x='" + sx(v) + "' y='" + (top - 8) + "' text-anchor='middle'>" + nf(v, 0) + (k === "loss" ? "%" : "") + "</text>"; });
    return svg(w, y + 4, g + body, "probe dot plot") + legend([{ c: css("--o1"), l: T("ui.before") }, { c: css("--o2"), l: L("November 2025", "Ноябрь 2025") }, { c: css("--o3"), l: T("ui.after") }]);
  }

  function renderOpen() {
    const by = {}; (T("open") || []).forEach(o => (by[o.area] = by[o.area] || []).push(o.text));
    return block("open", "<div class='grid g2'>" + Object.entries(by).map(([a, l]) => "<div class='card'><h3>" + esc(a) + "</h3><ul>" + l.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></div>").join("") + "</div>");
  }

  function renderContribute() {
    const F = k => esc(T("form." + k));
    const opt = (arr) => arr.map(v => "<option>" + esc(v) + "</option>").join("");
    const ops = ["MEGA", "O!", "Beeline", "Aknet", "ElCat", "Mega-Line", "Kyrgyztelecom", "Saima", "Skynet", L("Other", "Другой")];
    const ch = D.config.submit_channel_text && (D.config.submit_channel_text[lang] || D.config.submit_channel_text.ru);
    const res = D.crowd && D.crowd.groups && D.crowd.groups.length ? tableHTML(["", "n", "Mbit/s ↓"], D.crowd.groups.map(g => [g.operator + " · " + g.region + " · " + g.month, g.n, nf(g.down_median)])) : "<p class='muted small'>" + F("results_none") + "</p>";
    return block("contribute", "<div class='card'><form class='crowd' id='crowd' novalidate>" +
      "<label>" + F("operator") + "<select name='operator' required>" + opt(ops) + "</select></label>" +
      "<label>" + F("connection") + "<select name='connection'>" + opt(T("form.conn_opts")) + "</select></label>" +
      "<label>" + F("region") + "<select name='region'>" + opt(T("form.regions")) + "</select></label>" +
      "<label>" + F("district") + "<input name='district' maxlength='60' autocomplete='off'></label>" +
      "<label>" + F("date") + "<input type='date' name='date'></label>" +
      "<label>" + F("hour") + "<input type='number' name='hour' min='0' max='23' inputmode='numeric'></label>" +
      "<label>" + F("down") + "<input type='number' name='down' step='0.1' min='0' max='2000' inputmode='decimal' required></label>" +
      "<label>" + F("up") + "<input type='number' name='up' step='0.1' min='0' max='2000' inputmode='decimal'></label>" +
      "<label>" + F("ping") + "<input type='number' name='ping' min='1' max='2000' inputmode='numeric'></label>" +
      "<label>" + F("tool") + "<select name='tool'>" + opt(T("form.tools")) + "</select></label>" +
      "<label class='full'>" + F("server") + "<input name='server' maxlength='60' autocomplete='off'></label>" +
      "<p class='note full'>🔒 " + F("privacy") + " " + F("mlab_warn") + "</p>" +
      "<div class='full' style='display:flex;gap:8px;flex-wrap:wrap'>" + (D.config.submit_url ? "<button class='btn' data-act='submit'>" + F("submit") + "</button>" : "") +
      "<button class='btn " + (D.config.submit_url ? "ghost" : "") + "' data-act='download'>" + F("download") + "</button><button class='btn ghost' data-act='copy'>" + F("copy") + "</button></div>" +
      "<p class='small muted full' id='crowd-msg'>" + (D.config.submit_url ? "" : F("no_endpoint") + (ch ? " " + esc(ch) : "")) + "</p></form></div>" +
      "<div class='card' style='margin-top:12px'><h3>" + F("results_title") + "</h3>" + res + "</div>" +
      "<p class='small muted'>" + esc(T("ui.method")) + ": <a href='docs/crowd-form-design.md'>docs/crowd-form-design.md</a></p>");
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-act]"); if (!b) return; e.preventDefault();
    const f = document.getElementById("crowd"), msg = document.getElementById("crowd-msg");
    const v = Object.fromEntries(new FormData(f).entries());
    const num = (x, lo, hi) => x === "" || x == null ? null : (isFinite(+x) && +x >= lo && +x <= hi ? +x : NaN);
    const rec = { schema: 1, operator: v.operator, connection: v.connection, region: v.region, district: (v.district || "").trim().slice(0, 60), date: v.date || null, hour: num(v.hour, 0, 23), down_mbps: num(v.down, 0, 2000), up_mbps: num(v.up, 0, 2000), ping_ms: num(v.ping, 1, 2000), tool: v.tool, server: (v.server || "").trim().slice(0, 60) };
    if (rec.down_mbps == null || [rec.hour, rec.down_mbps, rec.up_mbps, rec.ping_ms].some(x => Number.isNaN(x))) { msg.textContent = T("form.invalid"); return; }
    const txt = JSON.stringify(rec, null, 1);
    if (b.dataset.act === "copy") { try { await navigator.clipboard.writeText(txt); msg.textContent = T("ui.copied"); } catch (er) { msg.textContent = txt; } }
    if (b.dataset.act === "download") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = "speedtest-" + (rec.date || "record") + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
    if (b.dataset.act === "submit" && D.config.submit_url) {
      try { const r = await fetch(D.config.submit_url, { method: "POST", headers: { "Content-Type": "application/json" }, body: txt, credentials: "omit", referrerPolicy: "no-referrer", mode: "cors" }); msg.textContent = r.ok ? T("form.sent") : T("form.error"); if (r.ok) f.reset(); }
      catch (er) { msg.textContent = T("form.error"); }
    }
  });

  function renderSources() {
    const groups = {}; D.sources.forEach((s, i) => { const k = pubName(s.publisher); (groups[k] = groups[k] || []).push([i + 1, s]); });
    const list = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([p, l]) =>
      "<details class='srcgroup' open><summary>" + esc(p) + " <span class='muted small'>(" + l.length + ")</span></summary><ol class='srclist'>" +
      l.map(([n, s]) => "<li value='" + n + "' id='src-" + n + "'><a href='" + esc(s.url) + "' target='_blank' rel='noopener noreferrer'>" + esc(s.url) + "</a>" + (s.what ? " — " + esc(s.what) : "") + " <span class='muted small'>· " + esc(s.used_in.join(", ")) + "</span></li>").join("") + "</ol></details>").join("");
    const files = ["data/asn-map.json", "data/legal-timeline.json", "data/precedents.json", "data/impact.json", "data/routing/upstream-history.json", "data/routing/neighbours-snapshots.json", "data/measurements/ookla-kg-quarterly-2024Q1-2026Q3.json", "data/measurements/atlas-ping-peak-vs-night.json"];
    return block("sources", "<div class='card'><h3>" + esc(T("ui.download_data")) + "</h3><div class='src'>" + files.map(f => "<a href='" + f + "' download>" + f + "</a>").join("") + "</div></div><div class='card' style='margin-top:12px'>" + list + "</div>");
  }

  // ---------- chart mounts ----------
  function mountCharts() {
    const hm = D.asn.headline;
    const dep = [{ label: T("ui.before"), v: hm.baseline_2025_06_01 }, { label: T("ui.after"), v: hm.current_2026_11_29 }];
    const segs = [{ k: "elcat_only", c: css("--s1"), l: T("ui.via_elcat") }, { k: "mixed", c: css("--mid"), l: T("ui.mixed"), dark: true }, { k: "no_elcat", c: css("--s2"), l: T("ui.bypass") }];
    mount("c-dep", w => stacked(w, dep, segs) + legend(segs.map(s => ({ c: s.c, l: s.l }))),
      () => tableHTML(["", T("ui.via_elcat"), T("ui.mixed"), T("ui.bypass"), "Σ /24"], dep.map(r => [r.label, nf(r.v.elcat_only_pct) + "%", r.v.mixed, nf(r.v.no_elcat_pct) + "%", r.v.total])));
    const ex = hm.kg_exit_as_share_of_paths, ks = [...new Set(Object.keys(ex.baseline_2025_06_01).concat(Object.keys(ex.current_2026_11_29)))];
    const exc = ks.map(k => ({ label: k.replace(/^\d+ /, ""), a: ex.baseline_2025_06_01[k], b: ex.current_2026_11_29[k] })).sort((x, y) => (y.b || 0) - (x.b || 0) || (y.a || 0) - (x.a || 0));
    mount("c-exit", w => paired(w, exc) + legend([{ c: css("--neutral"), l: T("ui.before") }, { c: css("--s1"), l: T("ui.after") }]), () => tableHTML(["", T("ui.before"), T("ui.after")], exc.map(c => [c.label, c.a == null ? "—" : nf(c.a) + "%", c.b == null ? "—" : nf(c.b) + "%"])));
    const fo = hm.foreign_handoff_as_share_of_paths, fk = [...new Set(Object.keys(fo.baseline_2025_06_01).concat(Object.keys(fo.current_2026_11_29)))];
    const foc = fk.map(k => ({ label: k.replace(/^\d+ /, ""), a: fo.baseline_2025_06_01[k], b: fo.current_2026_11_29[k] })).sort((x, y) => (y.b || 0) - (x.b || 0));
    mount("c-foreign", w => paired(w, foc) + legend([{ c: css("--neutral"), l: T("ui.before") }, { c: css("--s1"), l: T("ui.after") }]), () => tableHTML(["", T("ui.before"), T("ui.after")], foc.map(c => [c.label, c.a == null ? "—" : nf(c.a) + "%", c.b == null ? "—" : nf(c.b) + "%"])));
    // swimlanes
    const LN = D.lanes;
    mount("c-lanes", w0 => {
      const w = Math.max(w0, 640), lw = 150, cw = (w - lw) / LN.dates.length, rh = 30, top = 4;
      let g = "";
      LN.rows.forEach((r, i) => {
        const y = top + i * rh; g += "<text class='lbl' x='0' y='" + (y + 18) + "'>" + esc(r.name) + "</text>";
        r.cells.forEach((c, j) => {
          let x = lw + j * cw + 1; const iw = cw - 3;
          c.ups.forEach(u => { const ww = iw * u.share; g += "<rect x='" + x + "' y='" + (y + 4) + "' width='" + Math.max(1, ww - 1) + "' height='" + (rh - 10) + "' rx='3' fill='var(" + CATC[u.cat] + ")' data-tip='" + esc("<b>" + r.name + " · " + fdate(c.date) + "</b><br>" + c.ups.map(z => z.name + " " + Math.round(z.share * 100) + "%").join("<br>")) + "'/>"; x += ww; });
          if (!c.ups.length) g += "<rect x='" + x + "' y='" + (y + 4) + "' width='" + iw + "' height='" + (rh - 10) + "' rx='3' fill='" + css("--surface-2") + "'/>";
        });
      });
      const H = top + LN.rows.length * rh;
      LN.dates.forEach((d, j) => { if (j % 2 === 0 || cw > 46) g += "<text x='" + (lw + j * cw + cw / 2) + "' y='" + (H + 14) + "' text-anchor='middle'>" + esc(fdate(d.slice(0, 7))) + "</text>"; });
      const mi = LN.dates.findIndex(d => d >= "2025-08-15"); const mx = lw + mi * cw - 1;
      g += "<line x1='" + mx + "' x2='" + mx + "' y1='0' y2='" + H + "' stroke='" + css("--ink") + "' stroke-width='1.5' stroke-dasharray='4 3'/>";
      return "<div class='scroll'>" + svg(w, H + 22, g, "upstreams") + "</div>" + legend(["elcat", "tns", "ipnet", "kz", "uz", "kgother", "ru", "intl"].map(k => ({ c: "var(" + CATC[k] + ")", l: catLabel(k) })));
    }, () => tableHTML(["", ...LN.dates.map(d => d.slice(0, 7))], LN.rows.map(r => [r.name, ...r.cells.map(c => c.ups.map(u => u.name.replace(/ \(.*\)/, "")).join(" + ") || "—")])));
    // speeds
    const ok = D.ookla.data, fx = ok.filter(r => r.type === "fixed"), mb = ok.filter(r => r.type === "mobile");
    const ql = fx.map(r => r.period.replace("-", " "));
    const mAt = ql.indexOf("2025 Q3") - 0.5 + 45 / 92;
    mount("c-speed", w => lines(w, ql, [{ name: T("ui.fixed"), color: css("--s1"), values: fx.map(r => r.kyrgyzstan.down_mbps) }, { name: T("ui.mobile"), color: css("--s2"), values: mb.map(r => r.kyrgyzstan.down_mbps) }], { unit: T("ui.mbps"), marks: [{ at: mAt, label: "15.08.2025" }], step: 20 }) +
      legend([{ c: css("--s1"), l: T("ui.fixed") }, { c: css("--s2"), l: T("ui.mobile") }]),
      () => tableHTML(["", T("ui.fixed") + " ↓", T("ui.fixed") + " ↑", T("ui.mobile") + " ↓", T("ui.mobile") + " ↑", L("Tests (fixed)", "Тестов (фикс.)")], fx.map((r, i) => [r.period, nf(r.kyrgyzstan.down_mbps), nf(r.kyrgyzstan.up_mbps), nf(mb[i].kyrgyzstan.down_mbps), nf(mb[i].kyrgyzstan.up_mbps), r.kyrgyzstan.tests])));
    // IODA
    const I = D.ioda;
    mount("c-kz", w => lines(w, I.dates.map(d => fdate(d).replace(/ 2022$/, "")), [{ name: L("Kazakhstan", "Казахстан"), color: css("--s2"), values: I.KZ }, { name: L("Kyrgyzstan", "Кыргызстан"), color: css("--s1"), values: I.KG }], { ymax: 1.4, ticks: 7, dec: 1, ref: 1, h: 230 }) +
      legend([{ c: css("--s2"), l: L("Kazakhstan", "Казахстан") }, { c: css("--s1"), l: L("Kyrgyzstan", "Кыргызстан") }]),
      () => tableHTML(["", "KZ", "KG"], I.dates.map((d, i) => [d, nf(I.KZ[i], 2), nf(I.KG[i], 2)])));
    mount("c-cmp-speed", cmpSpeed, () => { const a = ooklaRow(cmpType, "2025-Q2"), b = ooklaRow(cmpType, "2026-Q3"); return tableHTML([T("compare.country"), T("compare.q_before"), T("compare.q_after"), "Δ", "n (" + T("compare.q_after") + ")"], R.groups.ca.concat(R.groups.other).map(c => [cname(c), a[c] ? nf(a[c].down_mbps) : "—", b[c] ? nf(b[c].down_mbps) + (R.speed_unreliable_2026.countries.includes(c) ? "?" : "") : "—", a[c] && b[c] ? (b[c].down_mbps >= a[c].down_mbps ? "+" : "−") + nf(Math.abs(100 * (b[c].down_mbps / a[c].down_mbps - 1)), 0) + "%" : "—", b[c] ? nf(b[c].tests, 0) : "—"])); });
    mount("c-cmp-fotn", cmpFotn, () => tableHTML([T("compare.country"), T("compare.fotn"), "", "FOTN"], R.groups.ca.concat(R.groups.other).map(c => { const r = R.fotn.rows[c]; return [cname(c), r ? String(r.score) : "—", r ? T("compare.status." + r.status) : T("compare.not_covered"), r ? String(r.edition) : "—"]; })));
    mount("c-loss", drawProbes, () => tableHTML([L("Probe", "Зонд"), L("Path", "Путь"), "loss Jun25", "Nov25", "Nov26", "RTT Jun25", "Nov25", "Nov26"],
      D.probes.map(r => [r.name + " #" + r.probe, r.path, ...["pre", "mid", "post"].map(p => r[p] ? nf(r[p].loss, 2) + "%" : "—"), ...["pre", "mid", "post"].map(p => r[p] ? nf(r[p].rtt) : "—")])));
    drawNet();
  }

  // ---------- page ----------
  function render() {
    document.documentElement.lang = lang;
    document.title = T("ui.site_title");
    document.getElementById("brand-text").textContent = T("ui.site_short");
    document.querySelectorAll("#langs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    document.getElementById("nav").innerHTML = SECTIONS.map(s => "<a href='#/" + s + "' data-sec='" + s + "' data-t='" + s + "'>" + esc(T("ui.nav." + s)) + "</a>").join("");
    const dl = document.getElementById("dossier-link"); if (dl) { dl.href = "dossier.html?lang=" + lang; dl.title = T("ui.dossier_kicker"); const t = dl.querySelector(".dl-t"); if (t) t.textContent = T("ui.dossier_short"); }
    charts.length = 0; COPY.clear();
    document.getElementById("app").innerHTML = renderOverview() + renderTimeline() + renderNetwork() + renderLegal() + renderPrecedents() + renderCompare() + renderImpact() + renderOpen() + renderContribute() + renderSources();
    document.getElementById("foot").innerHTML = "<p>" + esc(T("ui.footer")) + "</p><p>" + esc(T("ui.updated")) + ": " + esc(fdate(D.config.data_updated)) + (D.config.author ? " · " + esc(D.config.author) : "") + (D.config.contact ? " · " + esc(D.config.contact) : "") + "</p><p class='small'>Ookla data: Speedtest® by Ookla® Global Fixed and Mobile Network Performance Maps, CC BY-NC-SA 4.0. RIPE NCC data: RIPEstat, RIPE Atlas. IODA: Georgia Tech.</p>";
    mountCharts();
    route(true);
  }
  // ---------- section chips: arrows, mouse wheel and drag scrolling ----------
  const navEl = document.getElementById("nav"), navL = document.getElementById("nav-l"), navR = document.getElementById("nav-r");
  function updateNavArrows() {
    const max = navEl.scrollWidth - navEl.clientWidth;
    navL.hidden = navEl.scrollLeft <= 2;
    navR.hidden = navEl.scrollLeft >= max - 2;
  }
  function centerActiveChip(behavior) {
    const on = navEl.querySelector("a.on");
    if (on) {
      const r = on.getBoundingClientRect(), n = navEl.getBoundingClientRect();
      navEl.scrollBy({ left: (r.left + r.width / 2) - (n.left + n.width / 2), behavior });
    }
    updateNavArrows();
  }
  navEl.addEventListener("scroll", updateNavArrows, { passive: true });
  window.addEventListener("resize", updateNavArrows);
  navL.addEventListener("click", () => navEl.scrollBy({ left: -navEl.clientWidth * 0.7, behavior: "smooth" }));
  navR.addEventListener("click", () => navEl.scrollBy({ left: navEl.clientWidth * 0.7, behavior: "smooth" }));
  // a vertical mouse wheel over the chips scrolls them sideways
  navEl.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = navEl.scrollWidth - navEl.clientWidth;
    if (max <= 0) return;
    if ((e.deltaY < 0 && navEl.scrollLeft <= 0) || (e.deltaY > 0 && navEl.scrollLeft >= max)) return;
    e.preventDefault();
    navEl.scrollLeft += e.deltaY;
  }, { passive: false });
  // click-and-drag with the mouse; a drag does not count as a click on a chip
  let drag = null;
  navEl.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, left: navEl.scrollLeft, moved: false, id: e.pointerId };
  });
  navEl.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; navEl.classList.add("dragging"); navEl.setPointerCapture(drag.id); }
    if (drag.moved) navEl.scrollLeft = drag.left - dx;
  });
  let swallowClick = false;
  navEl.addEventListener("click", e => { if (swallowClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  const endDrag = () => {
    if (drag && drag.moved) {
      navEl.classList.remove("dragging");
      swallowClick = true;
      setTimeout(() => { swallowClick = false; }, 0);
    }
    drag = null;
  };
  navEl.addEventListener("pointerup", endDrag);
  navEl.addEventListener("pointercancel", endDrag);
  navEl.addEventListener("dragstart", e => e.preventDefault());

  // ---------- views (one topic per screen) ----------
  let curView = null;
  function showView(v, keepScroll) {
    if (!SECTIONS.includes(v)) v = "overview";
    document.querySelectorAll("#app > section.view").forEach(sec => { sec.hidden = sec.id !== v; });
    document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.dataset.sec === v));
    centerActiveChip(curView ? "smooth" : "auto");
    const sec = document.getElementById(v);
    charts.forEach(c => { if (sec.contains(c.el)) redraw(c); });
    if (v === "network") drawNet();
    if (!keepScroll) window.scrollTo(0, 0);
    if (curView !== v) animateIn(sec);
    curView = v;
  }
  function route(first) {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h || h[0] === "/") { showView(h.slice(1) || "overview"); return; }
    const el = document.getElementById(h);
    if (el) { const sec = el.closest("section.view"); showView(sec ? sec.id : "overview", true); const d = el.closest("details"); if (d) d.open = true; setTimeout(() => el.scrollIntoView({ block: "start" }), first ? 80 : 10); }
    else showView("overview");
  }
  window.addEventListener("hashchange", () => route(false));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function animateIn(sec) {
    sec.classList.remove("in"); void sec.offsetWidth; sec.classList.add("in");
    if (reduce) return;
    sec.querySelectorAll(".cu").forEach(el => {
      const to = el.dataset.to, dec = (to.split(/[.,]/)[1] || "").length, sep = to.includes(",") ? "," : ".", target = parseFloat(to.replace(",", "."));
      const t0 = performance.now(), dur = 900;
      const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = (target * e).toFixed(dec).replace(".", sep); if (p < 1) requestAnimationFrame(step); else el.textContent = to; };
      requestAnimationFrame(step);
    });
  }
  document.getElementById("langs").addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b) return; lang = b.dataset.lang; store.set("lang", lang); try { const u = new URL(location.href); u.searchParams.set("lang", lang); history.replaceState(null, "", u); } catch (er) {} render(); });
  const themes = ["auto", "light", "dark"]; let theme = store.get("theme") || "dark";
  const applyTheme = () => { if (theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", theme); document.getElementById("theme").textContent = theme === "auto" ? "◐" : theme === "light" ? "☀" : "☾"; };
  document.getElementById("theme").addEventListener("click", () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; store.set("theme", theme); applyTheme(); charts.forEach(redraw); drawNet(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { charts.forEach(redraw); drawNet(); });
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const txt = COPY.get(b.dataset.copy) || ""; try { await navigator.clipboard.writeText(txt); b.textContent = "✓"; setTimeout(() => (b.textContent = "⧉"), 1200); } catch (er) { prompt("", txt); }
  });
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { charts.forEach(redraw); drawNet(); }, 150); });
  applyTheme(); render();
})();
