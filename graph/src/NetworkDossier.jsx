import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Landmark, Building2, Briefcase, ShieldAlert, Scale, Gavel, Router, Wifi, Smartphone, Cable, Network, Globe, Share2, Globe2, History, Satellite, Circle } from "lucide-react";
const Icons = { Landmark, Building2, Briefcase, ShieldAlert, Scale, Gavel, Router, Wifi, Smartphone, Cable, Network, Globe, Share2, Globe2, History, Satellite, Circle };
import { Home, Search, Plus, Minus, RotateCcw, Tag, X, ExternalLink, Link2, CalendarDays, Activity, List, Network as NetIcon, Copy, Check } from "lucide-react";
import { NODES, EDGES, FACTIONS, REL } from "./data.js";
import { analyse } from "./analysis.js";

const UI = {
  title: { ru: "Досье: кто контролирует выход Кыргызстана в интернет", en: "Dossier: who controls Kyrgyzstan's way to the internet", ky: "Досье: Кыргызстандын интернетке чыгуусун ким көзөмөлдөйт" },
  search: { ru: "Поиск участника…", en: "Search a party…", ky: "Катышуучуну издөө…" },
  labels: { ru: "Подписи связей", en: "Edge labels", ky: "Байланыш белгилери" },
  reset: { ru: "Сбросить вид", en: "Reset view", ky: "Көрүнүштү баштапкы абалга" },
  role: { ru: "Роль", en: "Role", ky: "Ролу" },
  notes: { ru: "Заметки", en: "Research notes", ky: "Изилдөө жазуулары" },
  dates: { ru: "Ключевые даты", en: "Key dates", ky: "Негизги даталар" },
  sources: { ru: "Источники", en: "Sources", ky: "Булактар" },
  links: { ru: "Связи", en: "Connections", ky: "Байланыштар" },
  metrics: { ru: "Метрики сети", en: "Network metrics", ky: "Тармак метрикалары" },
  degree: { ru: "Соседей", en: "Neighbours", ky: "Кошуналар" },
  between: { ru: "Посредничество", en: "Betweenness", ky: "Ортомчулук" },
  community: { ru: "Сообщество", en: "Community", ky: "Жамаат" },
  hubOf: { ru: "ядро:", en: "hub:", ky: "өзөгү:" },
  rank: { ru: "Ключевые узлы (по посредничеству)", en: "Key brokers (by betweenness)", ky: "Негизги түйүндөр (ортомчулук боюнча)" },
  hint: { ru: "Нажмите на участника или связь. Колесо/щипок — масштаб, перетаскивание — сдвиг.", en: "Tap a party or a link. Wheel/pinch to zoom, drag to pan.", ky: "Катышуучуну же байланышты басыңыз. Дөңгөлөк/чымчуу — масштаб, сүйрөө — жылдыруу." },
  list: { ru: "Список", en: "List", ky: "Тизме" },
  graph: { ru: "Граф", en: "Graph", ky: "Граф" },
  copy: { ru: "Копировать с источниками", en: "Copy with sources", ky: "Булактары менен көчүрүү" },
  method: { ru: "Связи — из BGP (RIPEstat, RIPE Atlas) и официальных документов. Размер узла — центральность по посредничеству; сообщества — метод распространения меток.", en: "Links come from BGP (RIPEstat, RIPE Atlas) and official documents. Node size = betweenness centrality; communities = label propagation.", ky: "Байланыштар BGP (RIPEstat, RIPE Atlas) жана расмий документтерден. Түйүндүн өлчөмү — ортомчулук борборлуулугу; жамааттар — белги таратуу ыкмасы." },
  back: { ru: "На главную", en: "Back to the main page", ky: "Башкы бетке" },
  home: { ru: "Главная", en: "Home", ky: "Башкы бет" },
  none: { ru: "Ничего не найдено", en: "No matches", ky: "Эч нерсе табылган жок" },
  status: {
    official_text: { ru: "Официальный текст", en: "Official text", ky: "Расмий текст" }, official_press: { ru: "Официальное сообщение", en: "Official statement", ky: "Расмий билдирүү" },
    measured: { ru: "Измерено", en: "Measured", ky: "Өлчөнгөн" }, verified: { ru: "Проверено", en: "Verified", ky: "Текшерилген" }, media: { ru: "СМИ", en: "Media report", ky: "ЖМК" },
    inference: { ru: "Вывод", en: "Inference", ky: "Корутунду" }, unverified: { ru: "Не подтверждено", en: "Unverified", ky: "Тастыкталган эмес" },
  },
};

const NODE_W = 196, NODE_H = 50;
const TIER_X = { state: -640, stateco: -210, private: 220, foreign: 650 };
const host = u => { try { return /^https?:/.test(u) ? new URL(u).host.replace(/^www\./, "") : u; } catch (e) { return u; } };

// Deterministic column layout: one column per faction, order inside a column
// chosen by barycentre of neighbours (a few sweeps) to reduce edge crossings.
function useLayout(nodes, edges) {
  return useMemo(() => {
    const ROW = 72, cols = {};
    nodes.forEach(n => (cols[n.f] = cols[n.f] || []).push(n.id));
    const nb = {}; nodes.forEach(n => (nb[n.id] = []));
    edges.forEach(e => { if (nb[e.from] && nb[e.to]) { nb[e.from].push(e.to); nb[e.to].push(e.from); } });
    const y = {};
    const place = () => Object.values(cols).forEach(list => list.forEach((id, i) => { y[id] = (i - (list.length - 1) / 2) * ROW; }));
    place();
    for (let sweep = 0; sweep < 6; sweep++) {
      Object.keys(cols).forEach(f => {
        const bary = id => { const ns = nb[id].filter(o => !cols[f].includes(o)); return ns.length ? ns.reduce((a, o) => a + y[o], 0) / ns.length : y[id]; };
        cols[f].sort((a, b) => bary(a) - bary(b) || a.localeCompare(b));
      });
      place();
    }
    return Object.fromEntries(nodes.map(n => [n.id, { x: TIER_X[n.f], y: y[n.id] }]));
  }, [nodes, edges]);
}

function Icon({ name, size = 16, color }) {
  const C = Icons[name] || Icons.Circle;
  return <C size={size} color={color} strokeWidth={2} aria-hidden="true" />;
}

export default function NetworkDossier({ lang: initialLang = "ru", backHref = "index.html", height = "100vh", initialFocus = null }) {
  const [lang, setLang] = useState(initialLang);
  const L = useCallback(o => (o && (o[lang] || o.ru || o.en)) || "", [lang]);
  const [active, setActive] = useState(() => new Set(Object.keys(FACTIONS)));
  const [query, setQuery] = useState("");
  const [showLabels, setShowLabels] = useState(false);
  const [hover, setHover] = useState(null);
  const [sel, setSel] = useState(null); // {type:'node'|'edge', id}
  const [view, setView] = useState({ x: 0, y: 0, k: 0.8 });
  const [mode, setMode] = useState("graph");
  const [copied, setCopied] = useState(false);
  const svgRef = useRef(null), wrapRef = useRef(null);

  const pos = useLayout(NODES, EDGES);
  const metrics = useMemo(() => analyse(NODES, EDGES), []);
  const byId = useMemo(() => Object.fromEntries(NODES.map(n => [n.id, n])), []);

  const visibleNodes = NODES.filter(n => active.has(n.f));
  const vis = new Set(visibleNodes.map(n => n.id));
  const visibleEdges = EDGES.filter(e => vis.has(e.from) && vis.has(e.to));

  const focusId = sel && sel.type === "node" ? sel.id : hover;
  const focusEdge = sel && sel.type === "edge" ? EDGES.find(e => e.id === sel.id) : null;
  const near = useMemo(() => {
    if (focusEdge) return new Set([focusEdge.from, focusEdge.to]);
    if (!focusId) return null;
    const s = new Set([focusId]); EDGES.forEach(e => { if (e.from === focusId) s.add(e.to); if (e.to === focusId) s.add(e.from); }); return s;
  }, [focusId, focusEdge]);
  const q = query.trim().toLowerCase();
  const matches = q ? NODES.filter(n => [n.name.ru, n.name.en, n.name.ky, String(n.asn || "")].some(s => s && s.toLowerCase().includes(q))) : [];

  // ---------- fit / zoom ----------
  const fit = useCallback(() => {
    const el = wrapRef.current; if (!el) return;
    const w = el.clientWidth, h = el.clientHeight;
    const xs = NODES.map(n => pos[n.id].x), ys = NODES.map(n => pos[n.id].y);
    const minX = Math.min(...xs) - NODE_W / 2 - 30, maxX = Math.max(...xs) + NODE_W / 2 + 30, minY = Math.min(...ys) - 60, maxY = Math.max(...ys) + 60;
    if (w < 640) { const k = 0.55, p = pos.elcat; setView({ k, x: w / 2 - p.x * k, y: h * 0.5 + 30 }); return; }
    const k = Math.min(1.2, Math.max(0.25, Math.min(w / (maxX - minX), (h - 110) / (maxY - minY))));
    setView({ k, x: w / 2 - k * (minX + maxX) / 2, y: 60 + (h - 60) / 2 - k * (minY + maxY) / 2 });
  }, [pos]);
  useEffect(() => { fit(); const r = () => fit(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, [fit]);
  const zoomAt = (factor, cx, cy) => setView(v => { const k = Math.min(3, Math.max(0.2, v.k * factor)); const f = k / v.k; return { k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f }; });
  const zoomBtn = f => { const el = wrapRef.current; zoomAt(f, el.clientWidth / 2, el.clientHeight / 2); };
  const centerOn = id => { const el = wrapRef.current; const p = pos[id]; setView(v => { const k = Math.max(v.k, 0.9); const narrow = el.clientWidth < 1024, kk = narrow ? Math.max(v.k, el.clientWidth < 640 ? 0.7 : 0.85) : k; return { k: kk, x: el.clientWidth / 2 - (narrow ? 0 : 180) - p.x * kk, y: (narrow ? (160 + el.clientHeight * 0.38) / 2 : el.clientHeight / 2) - p.y * kk }; }); };

  // pointer pan + pinch
  const ptrs = useRef(new Map()), drag = useRef(null);
  const onPointerDown = e => {
    if (e.target.closest("[data-hit]")) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, dist: null };
  };
  const onPointerMove = e => {
    if (!ptrs.current.has(e.pointerId) || !drag.current) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...ptrs.current.values()];
    if (pts.length === 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const r = svgRef.current.getBoundingClientRect();
      if (drag.current.dist) zoomAt(d / drag.current.dist, (pts[0].x + pts[1].x) / 2 - r.left, (pts[0].y + pts[1].y) / 2 - r.top);
      drag.current.dist = d; drag.current.moved = true; return;
    }
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
    setView(v => ({ ...v, x: drag.current.vx + dx, y: drag.current.vy + dy }));
  };
  const onPointerUp = e => {
    ptrs.current.delete(e.pointerId);
    if (drag.current && !drag.current.moved && !e.target.closest("[data-hit]")) setSel(null);
    if (ptrs.current.size === 0) drag.current = null; else if (drag.current) { const p = [...ptrs.current.values()][0]; drag.current = { x: p.x, y: p.y, vx: view.x, vy: view.y, moved: true, dist: null }; }
  };
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const wh = e => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); };
    el.addEventListener("wheel", wh, { passive: false });
    return () => el.removeEventListener("wheel", wh);
  }, [mode]);
  useEffect(() => { if (initialFocus && byId[initialFocus]) { setSel({ type: "node", id: initialFocus }); setTimeout(() => centerOn(initialFocus), 0); } }, []);
  useEffect(() => { const k = e => { if (e.key === "Escape") setSel(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);

  const pick = (type, id) => { setSel({ type, id }); if (type === "node") centerOn(id); try { const u = new URL(location.href); if (type === "node") u.searchParams.set("focus", id); else u.searchParams.delete("focus"); history.replaceState(null, "", u); } catch (e) {} };
  const setLanguage = l => { setLang(l); try { localStorage.setItem("lang", l); const u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(null, "", u); } catch (e) {} };
  useEffect(() => { document.documentElement.lang = lang; document.title = L(UI.title); }, [lang, L]);

  // ---------- edges geometry ----------
  const pairIndex = useMemo(() => {
    const m = new Map(), idx = {};
    EDGES.forEach(e => { const k = [e.from, e.to].sort().join("|"); const n = m.get(k) || 0; idx[e.id] = n; m.set(k, n + 1); });
    return idx;
  }, []);
  const edgePath = e => {
    const a = pos[e.from], b = pos[e.to];
    const dir = b.x >= a.x ? 1 : -1;
    const sx = a.x + dir * NODE_W / 2, tx = b.x - dir * (NODE_W / 2 + 6);
    const off = (pairIndex[e.id] || 0) * 26;
    const sy = a.y + off * 0.3, ty = b.y + off * 0.3;
    let c1x, c2x, c1y = sy, c2y = ty;
    if (Math.abs(b.x - a.x) < NODE_W) { // same column: loop out to the side
      const side = a.x > 0 ? 1 : -1; const lx = Math.max(a.x, b.x) * (side > 0 ? 1 : 0) + Math.min(a.x, b.x) * (side < 0 ? 1 : 0);
      const ex = lx + side * (NODE_W / 2 + 70 + off);
      const s2 = a.x + side * NODE_W / 2, t2 = b.x + side * (NODE_W / 2 + 6);
      return { d: `M${s2},${sy} C${ex},${sy} ${ex},${ty} ${t2},${ty}`, mx: ex - side * 18, my: (sy + ty) / 2 };
    }
    const dx = Math.abs(tx - sx) * 0.5; c1x = sx + dir * dx; c2x = tx - dir * dx;
    const t = 0.5, mt = 1 - t;
    const mx = mt ** 3 * sx + 3 * mt ** 2 * t * c1x + 3 * mt * t ** 2 * c2x + t ** 3 * tx, my = mt ** 3 * sy + 3 * mt ** 2 * t * c1y + 3 * mt * t ** 2 * c2y + t ** 3 * ty + off * 0.4;
    return { d: `M${sx},${sy} C${c1x},${c1y + off} ${c2x},${c2y + off} ${tx},${ty}`, mx, my };
  };

  const radiusFor = id => 15 + 9 * Math.sqrt(metrics.bc.get(id) / metrics.maxBc);
  const statusChip = s => s && (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink-600 bg-ink-800 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
      <span className={"h-1.5 w-1.5 rounded-full " + ({ official_text: "bg-emerald-400", verified: "bg-emerald-400", measured: "bg-cyan-400", official_press: "bg-amber-400", media: "bg-slate-400", inference: "bg-amber-500", unverified: "bg-red-400" }[s] || "bg-slate-400")} />
      {L(UI.status[s])}
    </span>
  );
  const Sources = ({ src }) => (
    <ul className="space-y-1.5">
      {[...new Set(src || [])].map(u => (
        <li key={u}><a href={/^https?:/.test(u) ? u : u} target="_blank" rel="noopener noreferrer"
          className="group flex items-start gap-2 rounded-md border border-ink-700 bg-ink-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-cyan-500/60 hover:text-cyan-300">
          <ExternalLink size={12} className="mt-0.5 shrink-0 opacity-60 group-hover:opacity-100" /><span className="break-all">{host(u)}<span className="text-slate-500">{/^https?:/.test(u) ? " · " + u.replace(/^https?:\/\/[^/]+/, "").slice(0, 48) : ""}</span></span></a></li>
      ))}
    </ul>
  );
  const copyText = (title, body, src) => {
    const txt = [title, body, L(UI.sources) + ": " + [...new Set(src)].join(" ; "), location.href.split("#")[0]].filter(Boolean).join("\n");
    navigator.clipboard && navigator.clipboard.writeText(txt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200); });
  };

  // ---------- dossier panel ----------
  const panel = (() => {
    if (!sel) return null;
    if (sel.type === "node") {
      const n = byId[sel.id], fc = FACTIONS[n.f];
      const conns = EDGES.filter(e => e.from === n.id || e.to === n.id);
      const com = metrics.community.get(n.id);
      const body = n.notes.map(L).join(" ");
      return (
        <>
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px]" style={{ borderColor: fc.color, background: fc.color + "1A" }}><Icon name={n.icon} size={20} color={fc.color} /></div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: fc.color }}>{L(fc.label)}{n.asn ? " · AS" + n.asn : ""}</div>
              <h2 className="font-display text-2xl font-bold uppercase leading-tight tracking-wide text-white">{L(n.name)}</h2>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">{statusChip(n.status)}</div>
          <Section icon={<Activity size={13} />} title={L(UI.role)}><p className="text-sm text-slate-200">{L(n.role)}</p></Section>
          {n.notes.length > 0 && <Section icon={<List size={13} />} title={L(UI.notes)}><ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-slate-300">{n.notes.map((x, i) => <li key={i}>{L(x)}</li>)}</ul></Section>}
          {n.dates.length > 0 && <Section icon={<CalendarDays size={13} />} title={L(UI.dates)}><div className="flex flex-wrap gap-1.5">{n.dates.map(d => <span key={d} className="rounded border border-ink-600 bg-ink-900 px-2 py-0.5 font-mono text-xs text-amber-300">{d}</span>)}</div></Section>}
          <Section icon={<NetIcon size={13} />} title={L(UI.metrics)}>
            <dl className="grid grid-cols-3 gap-2 font-mono text-xs">
              <Metric k={L(UI.degree)} v={metrics.degree.get(n.id)} /><Metric k={L(UI.between)} v={metrics.bc.get(n.id).toFixed(3)} />
              <Metric k={L(UI.community)} v={"#" + (com.index + 1)} sub={L(UI.hubOf) + " " + L(byId[com.hub].name)} />
            </dl>
          </Section>
          <Section icon={<Link2 size={13} />} title={L(UI.links) + " · " + conns.length}>
            <ul className="space-y-1">
              {conns.map(e => { const other = byId[e.from === n.id ? e.to : e.from]; const out = e.from === n.id; return (
                <li key={e.id}><button onClick={() => pick("edge", e.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-300 hover:bg-ink-800">
                  <span className="font-mono text-[10px] uppercase" style={{ color: REL[e.rel].color }}>{out ? "→" : "←"} {L(e.label)}</span>
                  <span className="ml-auto truncate text-slate-200">{L(other.name)}</span></button></li>); })}
            </ul>
          </Section>
          <Section title={L(UI.sources)}><Sources src={n.src} /></Section>
          <CopyBtn onClick={() => copyText(L(n.name) + " — " + L(n.role), body, n.src)} copied={copied} label={L(UI.copy)} />
        </>
      );
    }
    const e = EDGES.find(x => x.id === sel.id), a = byId[e.from], b = byId[e.to], r = REL[e.rel];
    return (
      <>
        <div className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: r.color }}>{L(r.label)}</div>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase leading-tight tracking-wide text-white">{L(e.label)}</h2>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <button onClick={() => pick("node", a.id)} className="rounded-full border-[1.5px] px-2.5 py-1 font-display uppercase tracking-wide text-white hover:bg-ink-800" style={{ borderColor: FACTIONS[a.f].color }}>{L(a.name)}</button>
          <span className="font-mono text-slate-500">→</span>
          <button onClick={() => pick("node", b.id)} className="rounded-full border-[1.5px] px-2.5 py-1 font-display uppercase tracking-wide text-white hover:bg-ink-800" style={{ borderColor: FACTIONS[b.f].color }}>{L(b.name)}</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">{statusChip(e.status)}{e.date && <span className="rounded border border-ink-600 bg-ink-900 px-2 py-0.5 font-mono text-xs text-amber-300">{e.date}</span>}</div>
        <Section icon={<List size={13} />} title={L(UI.notes)}><p className="text-sm leading-relaxed text-slate-300">{L(e.note)}</p></Section>
        <Section title={L(UI.sources)}><Sources src={e.src} /></Section>
        <CopyBtn onClick={() => copyText(L(a.name) + " → " + L(b.name) + ": " + L(e.label), L(e.note), e.src)} copied={copied} label={L(UI.copy)} />
      </>
    );
  })();

  // ---------- render ----------
  return (
    <div className="dossier-canvas dossier-noise relative w-full overflow-hidden font-body text-slate-200" style={{ height }}>
      {/* toolbar */}
      <div className="absolute left-0 right-0 top-0 z-20 p-2 sm:p-3">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 rounded-2xl border border-ink-700 bg-ink-900/85 p-2 shadow-2xl shadow-black/40 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <a href={backHref + "?lang=" + lang} title={L(UI.back)} aria-label={L(UI.back)} className="flex shrink-0 items-center gap-1.5 rounded-full border border-ink-600 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-500/60 hover:text-white"><Home size={14} /><span className="hidden sm:inline">{L(UI.home)}</span></a>
            <h1 className="min-w-0 flex-1 truncate font-display text-sm font-bold uppercase tracking-[0.08em] text-white sm:text-base">{L(UI.title)}</h1>
            <div className="flex shrink-0 rounded-full border border-ink-600 p-0.5 font-mono text-[11px]">
              {["ru", "ky", "en"].map(l => <button key={l} onClick={() => setLanguage(l)} aria-pressed={lang === l} className={"rounded-full px-2 py-0.5 uppercase " + (lang === l ? "bg-white text-ink-950" : "text-slate-400 hover:text-white")}>{l}</button>)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && matches[0]) { pick("node", matches[0].id); setQuery(""); } }}
                placeholder={L(UI.search)} aria-label={L(UI.search)}
                className="w-full rounded-lg border border-ink-600 bg-ink-950 py-1.5 pl-8 pr-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none" />
              {q && <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-xl">
                {matches.length ? matches.map(n => <button key={n.id} onClick={() => { pick("node", n.id); setQuery(""); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-ink-800">
                  <span className="h-2 w-2 rounded-full" style={{ background: FACTIONS[n.f].color }} /><span className="text-white">{L(n.name)}</span><span className="ml-auto truncate font-mono text-[10px] text-slate-500">{L(n.role)}</span></button>)
                  : <div className="px-2 py-1.5 font-mono text-xs text-slate-500">{L(UI.none)}</div>}
              </div>}
            </div>
            <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
              {Object.entries(FACTIONS).map(([k, f]) => { const on = active.has(k); return (
                <button key={k} onClick={() => setActive(s => { const n = new Set(s); on ? n.delete(k) : n.add(k); return n.size ? n : s; })} aria-pressed={on}
                  className={"flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition " + (on ? "text-white" : "text-slate-500 opacity-60")}
                  style={{ borderColor: on ? f.color : "#3A4152", background: on ? f.color + "1F" : "transparent" }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: f.color }} />{L(f.label)}</button>); })}
            </div>
            <button onClick={() => setShowLabels(s => !s)} aria-pressed={showLabels} title={L(UI.labels)} className={"flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] uppercase " + (showLabels ? "border-cyan-500/70 text-cyan-300" : "border-ink-600 text-slate-400")}><Tag size={12} />{L(UI.labels)}</button>
            <button onClick={() => setMode(m => m === "graph" ? "list" : "graph")} className="flex shrink-0 items-center gap-1 rounded-lg border border-ink-600 px-2 py-1 font-mono text-[10px] uppercase text-slate-300 hover:text-white">{mode === "graph" ? <List size={12} /> : <NetIcon size={12} />}{mode === "graph" ? L(UI.list) : L(UI.graph)}</button>
          </div>
        </div>
      </div>

      {mode === "graph" ? (
        <div ref={wrapRef} className="absolute inset-0">
          <svg ref={svgRef} className="h-full w-full touch-none select-none" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} role="img" aria-label={L(UI.title)}>
            <defs>
              {Object.entries(REL).map(([k, r]) => <marker key={k} id={"arrow-" + k} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={r.color} /></marker>)}
              <filter id="nshadow" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.45" /></filter>
            </defs>
            <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
              {/* column captions */}
              {Object.entries(TIER_X).map(([f, x]) => active.has(f) && <text key={f} x={x} y={Math.min(...NODES.filter(n => n.f === f).map(n => pos[n.id].y)) - 52} textAnchor="middle" className="font-mono" fontSize="11" letterSpacing="3" fill={FACTIONS[f].color} opacity="0.75">{L(FACTIONS[f].label).toUpperCase()}</text>)}
              {visibleEdges.map(e => {
                const g = edgePath(e), r = REL[e.rel];
                const on = focusEdge ? focusEdge.id === e.id : focusId ? (e.from === focusId || e.to === focusId) : true;
                const dimmed = (focusId || focusEdge) && !on;
                const label = L(e.label);
                const lw = Math.min(190, 14 + label.length * 6.1);
                return (
                  <g key={e.id} className="edge-g" opacity={dimmed ? 0.2 : 1} data-hit="1" onClick={() => pick("edge", e.id)} style={{ cursor: "pointer" }}>
                    <path d={g.d} fill="none" stroke="transparent" strokeWidth="14" />
                    <path d={g.d} fill="none" stroke={r.color} strokeOpacity={on && (focusId || focusEdge) ? 0.95 : 0.5} strokeWidth={e.rel === "bypass" ? 2.2 : 1.5} strokeDasharray={e.rel === "historical" ? "5 5" : e.rel === "partner" ? "2 4" : undefined} markerEnd={`url(#arrow-${e.rel})`} />
                    {(showLabels ? !dimmed : ((focusId || focusEdge) && on)) && <g transform={`translate(${g.mx},${g.my})`}>
                      <rect x={-lw / 2} y={-9} width={lw} height={18} rx={9} fill="#0F1115" stroke={r.color} strokeOpacity="0.7" strokeWidth="1" />
                      <text textAnchor="middle" y="3.5" fontSize="9.5" className="font-mono" fill="#E2E8F0">{label.length > 30 ? label.slice(0, 29) + "…" : label}</text>
                    </g>}
                  </g>
                );
              })}
              {visibleNodes.map(n => {
                const p = pos[n.id], f = FACTIONS[n.f], r = radiusFor(n.id);
                const dimmed = near && !near.has(n.id), isSel = sel && sel.type === "node" && sel.id === n.id, isMatch = q && matches.some(m => m.id === n.id);
                const role = L(n.role);
                return (
                  <g key={n.id} className="node-g" opacity={dimmed ? 0.2 : 1} transform={`translate(${p.x - NODE_W / 2},${p.y - NODE_H / 2})`} data-hit="1"
                    tabIndex={0} role="button" aria-label={L(n.name) + ". " + role}
                    onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
                    onClick={() => pick("node", n.id)} onKeyDown={ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick("node", n.id); } }}>
                    <rect width={NODE_W} height={NODE_H} rx={NODE_H / 2} fill="#161A22" stroke={f.color} strokeWidth={isSel || isMatch ? 2.5 : 1.5} filter="url(#nshadow)" />
                    {(isSel || isMatch) && <rect x={-4} y={-4} width={NODE_W + 8} height={NODE_H + 8} rx={(NODE_H + 8) / 2} fill="none" stroke={f.color} strokeOpacity="0.35" strokeWidth="4" />}
                    <circle cx={NODE_H / 2} cy={NODE_H / 2} r={r} fill={f.color + "22"} stroke={f.color} strokeWidth="1.5" />
                    <g transform={`translate(${NODE_H / 2 - 8},${NODE_H / 2 - 8})`}><Icon name={n.icon} size={16} color={f.color} /></g>
                    <text x={NODE_H + 8} y={21} className="font-display" fontWeight="700" fontSize="13.5" letterSpacing="0.6" fill="#FFFFFF">{(L(n.name).length > 22 ? L(n.name).slice(0, 21) + "…" : L(n.name)).toUpperCase()}</text>
                    <text x={NODE_H + 8} y={37} fontSize="10" fill="#94A3B8" className="font-body">{role.length > 30 ? role.slice(0, 29) + "…" : role}</text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* zoom controls */}
          <div className="absolute bottom-3 left-3 z-10 flex flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-900/90 shadow-xl backdrop-blur">
            <button onClick={() => zoomBtn(1.25)} aria-label="Zoom in" className="grid h-9 w-9 place-items-center hover:bg-ink-800"><Plus size={16} /></button>
            <button onClick={() => zoomBtn(0.8)} aria-label="Zoom out" className="grid h-9 w-9 place-items-center border-t border-ink-700 hover:bg-ink-800"><Minus size={16} /></button>
            <button onClick={() => { setSel(null); fit(); }} aria-label={L(UI.reset)} title={L(UI.reset)} className="grid h-9 w-9 place-items-center border-t border-ink-700 hover:bg-ink-800"><RotateCcw size={15} /></button>
          </div>
          {/* legend + key brokers */}
          <div className="pointer-events-none absolute bottom-3 left-16 right-3 z-10 hidden items-end justify-between gap-3 md:flex">
            <div className="pointer-events-auto rounded-xl border border-ink-700 bg-ink-900/85 px-3 py-2 backdrop-blur">
              <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                {Object.entries(REL).map(([k, r]) => <span key={k} className="flex items-center gap-1.5"><svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={r.color} strokeWidth="2" strokeDasharray={k === "historical" ? "4 3" : k === "partner" ? "2 3" : undefined} /></svg>{L(r.label)}</span>)}
              </div>
              <p className="mt-1 max-w-xl text-[10px] leading-snug text-slate-500">{L(UI.method)}</p>
            </div>
            {!sel && <div className="pointer-events-auto rounded-xl border border-ink-700 bg-ink-900/85 px-3 py-2 backdrop-blur">
              <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">{L(UI.rank)}</div>
              <ol className="space-y-0.5">{metrics.ranked.slice(0, 5).map((id, i) => <li key={id}><button onClick={() => pick("node", id)} className="flex w-full items-center gap-2 text-left text-xs hover:text-white">
                <span className="font-mono text-slate-500">{i + 1}</span><span className="h-2 w-2 rounded-full" style={{ background: FACTIONS[byId[id].f].color }} /><span className="font-display uppercase tracking-wide">{L(byId[id].name)}</span>
                <span className="ml-auto pl-3 font-mono text-[10px] text-slate-500">{metrics.bc.get(id).toFixed(2)}</span></button></li>)}</ol>
            </div>}
          </div>
          {!sel && <div className="pointer-events-none absolute bottom-3 right-3 z-10 max-w-[60%] rounded-lg bg-ink-900/80 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 md:hidden">{L(UI.hint)}</div>}
        </div>
      ) : (
        <div className="absolute inset-0 overflow-auto px-3 pb-10 pt-36 sm:pt-32">
          <div className="mx-auto max-w-4xl space-y-6">
            {Object.entries(FACTIONS).filter(([k]) => active.has(k)).map(([k, f]) => (
              <section key={k}>
                <h2 className="mb-2 font-display text-lg font-bold uppercase tracking-wider" style={{ color: f.color }}>{L(f.label)}</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {NODES.filter(n => n.f === k).map(n => (
                    <button key={n.id} onClick={() => setSel({ type: "node", id: n.id })} className="flex items-center gap-3 rounded-2xl border-[1.5px] bg-ink-900 p-3 text-left hover:bg-ink-800" style={{ borderColor: f.color + "99" }}>
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: f.color + "22" }}><Icon name={n.icon} size={16} color={f.color} /></div>
                      <div className="min-w-0"><div className="font-display font-bold uppercase tracking-wide text-white">{L(n.name)}</div><div className="truncate text-xs text-slate-400">{L(n.role)}</div></div>
                      <span className="ml-auto font-mono text-[10px] text-slate-500">{metrics.degree.get(n.id)}↔</span>
                    </button>))}
                </div>
              </section>))}
          </div>
        </div>
      )}

      {/* slide-over dossier */}
      <aside aria-hidden={!sel} className={"slide absolute z-30 overflow-y-auto border-ink-700 bg-ink-900/95 p-5 shadow-2xl shadow-black/60 backdrop-blur-xl transition-transform duration-300 ease-out " +
        "inset-x-0 bottom-0 max-h-[62%] rounded-t-3xl border-t lg:inset-x-auto lg:bottom-0 lg:right-0 lg:top-0 lg:max-h-none lg:w-[400px] lg:rounded-none lg:border-l lg:border-t-0 " +
        (sel ? "translate-y-0 lg:translate-x-0" : "translate-y-full lg:translate-x-full lg:translate-y-0")}>
        <button onClick={() => setSel(null)} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-ink-600 text-slate-400 hover:text-white"><X size={15} /></button>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-600 lg:hidden" />
        {panel}
      </aside>
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 flex items-center gap-1.5 border-b border-ink-700 pb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">{icon}{title}</h3>
      {children}
    </section>
  );
}
function Metric({ k, v, sub }) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950 p-2">
      <dt className="text-[9px] uppercase tracking-wider text-slate-500">{k}</dt>
      <dd className="mt-0.5 text-base font-semibold text-white">{v}</dd>
      {sub && <dd className="truncate text-[9px] text-slate-500">{sub}</dd>}
    </div>
  );
}
function CopyBtn({ onClick, copied, label }) {
  return (
    <button onClick={onClick} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-ink-600 py-2 font-mono text-[11px] uppercase tracking-wider text-slate-300 hover:border-cyan-500/60 hover:text-white">
      {copied ? <Check size={13} /> : <Copy size={13} />}{label}
    </button>
  );
}
