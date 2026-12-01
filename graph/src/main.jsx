import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import NetworkDossier from "./NetworkDossier.jsx";

const params = new URLSearchParams(location.search);
let lang = params.get("lang");
try { lang = lang || localStorage.getItem("lang"); } catch (e) {}
if (!["ru", "en", "ky"].includes(lang)) lang = "ru";

const el = document.getElementById("dossier-root");
createRoot(el).render(<NetworkDossier lang={lang} backHref={el.dataset.back || "index.html"} height={el.dataset.height || "100dvh"} initialFocus={params.get("focus")} />);
