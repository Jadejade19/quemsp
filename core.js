"use strict";
// Appli MSP autonome : socle (stockage, routeur, fenêtres, chargement des fichiers).
// La progression MSP garde la même clé que le module MSP de l'appli d'anatomie (« revanat-msp-v1 ») :
// sur le même site (jadejade19.github.io), les deux applis partagent donc les mêmes réussites.
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = s => document.querySelector(s);
const norm = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const todayKey = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const K_MSP = "revanat-msp-v1"; let MSPP = load(K_MSP, {});
const K_SET = "appli-msp-reglages"; const SET = Object.assign({ len: 20 }, load(K_SET, {}));
const K_DAILY = "appli-msp-jour"; const DAILY = load(K_DAILY, {});
const ACT = {};

// Pas de ménagerie ni de bébés dans cette appli : les récompenses sont dans l'appli d'anatomie.
const KIDS = [], ANIMAL_BY_ID = {}, ART = { HSTAGES: [] };

// ---------- Progression partagée entre les applis (clé « kine_shared_progress ») ----------
// msp : { bonnes, total, parJour: { "AAAA-MM-JJ": { bonnes, total } } } ; on ne touche jamais aux autres parties (ortho…).
const K_SHARED = "kine_shared_progress";
function sharedAdd(good) {
  const S = load(K_SHARED, {}) || {}; const m = S.msp = S.msp || { bonnes: 0, total: 0, parJour: {} };
  m.parJour = m.parJour || {}; const d = todayKey(), j = m.parJour[d] = m.parJour[d] || { bonnes: 0, total: 0 };
  m.total = (m.total || 0) + 1; j.total++; if (good) { m.bonnes = (m.bonnes || 0) + 1; j.bonnes++; }
  m.maj = Date.now(); save(K_SHARED, S);
}

const PACKS = {};
function loadPack(p) {
  return PACKS[p] || (PACKS[p] = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = p + ".js";
    s.onload = res; s.onerror = () => { delete PACKS[p]; rej(new Error("fichier indisponible : " + p)); };
    document.head.appendChild(s);
  }));
}
function toast(html, kind = "") { document.querySelectorAll(".toast").forEach(x => x.remove()); const t = document.createElement("div"); t.className = "toast " + kind; t.setAttribute("role", "status"); t.innerHTML = html; document.body.appendChild(t); setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3100); }
function modal(html) { document.querySelector(".modal")?.remove(); const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="mbox" role="dialog" aria-modal="true">${html}</div>`; m.addEventListener("click", e => { if (e.target === m) m.remove(); }); document.body.appendChild(m); m.querySelector("button")?.focus(); }
function route() { return (location.hash || "#/msp").replace(/^#\/?/, "").split("/").map(x => { try { return decodeURIComponent(x); } catch { return x; } }); }

let LAST = "", BOOT_ERR = "";
function render() {
  let r = route(); if (r[0] !== "msp" && r[0] !== "reglages") { r = ["msp"]; }
  let html, title = "Révisions MSP"; const y = window.scrollY, same = LAST === location.hash;
  try {
    if (r[0] === "reglages") { title = "Réglages"; html = viewSettings(); }
    else if (window.MSPV) { const v = MSPV.view(r.slice(1)); title = v.title || title; html = v.html; }
    else html = BOOT_ERR ? `<section class="card"><p class="warn">${esc(BOOT_ERR)}</p></section>` : `<div class="card">Chargement des fiches, QCM et cas… <span class="small">(il faut une connexion internet la première fois)</span></div>`;
  } catch (e) { console.error(e); html = `<div class="card">Erreur : ${esc(e.message)} <a href="#/msp">Accueil</a></div>`; }
  $("#app").innerHTML = html; $("#title").textContent = title;
  document.querySelectorAll(".bottom-nav a").forEach(a => a.classList.toggle("active", a.dataset.n === (r[0] === "reglages" ? "reglages" : r[1] === "pathos" ? "pathos" : r[1] === "protocoles" ? "protocoles" : r[1] === "mix" ? "mix" : !r[1] ? "msp" : "")));
  LAST = location.hash; window.scrollTo(0, same ? y : 0);
}

function viewSettings() {
  const S = (load(K_SHARED, {}) || {}).msp || { bonnes: 0, total: 0 };
  const nOk = Object.keys(MSPP).filter(k => k.startsWith("msp:") && MSPP[k].r).length;
  return `<section class="card"><h2>⚙️ Réglages</h2>
    <p><b>Nombre de questions par série</b> : <output id="lenOut">${SET.len >= 100 ? "Tous" : SET.len}</output></p>
    <input type="range" min="5" max="100" step="5" value="${SET.len}" data-set="len" style="width:100%"></section>
    <section class="card"><h3>📈 Ma progression</h3><p>${nOk} QCM MSP réussis la dernière fois qu'ils ont été posés.</p>
    <p class="small">Depuis cette appli : ${S.bonnes || 0} bonnes réponses sur ${S.total || 0}. Elles sont transmises à l'appli d'anatomie (XP et récompenses), qui est sur le même site.</p>
    <div class="actions"><button data-act="exportP">💾 Sauvegarder ma progression (fichier)</button><label class="btn">📂 Restaurer une sauvegarde<input type="file" id="impF" accept=".json,application/json" hidden></label></div>
    <p class="small">La progression est enregistrée dans ce navigateur. Sur un autre téléphone ou ordinateur, fais une sauvegarde ici puis restaure-la là-bas.</p></section>
    <section class="card"><h3>ℹ️ À propos</h3><p class="small">Contenu tiré de tes cours MSP (comptes rendus 2026-27, cours des profs, synthèses d'étudiants), chaque information avec sa source. Les incohérences repérées sont dans « ⚠️ Remarques MSP ». Rien n'est inventé ; les cas « inventés » (pour s'entraîner) sont signalés comme tels.</p></section>`;
}
Object.assign(ACT, {
  closeM: () => document.querySelector(".modal")?.remove(),
  exportP: () => {
    const data = { app: "appli-msp", version: 1, exportedAt: new Date().toISOString(), msp: MSPP, reglages: SET };
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    a.download = `progression-msp-${todayKey()}.json`; document.body.appendChild(a); a.click(); a.remove();
  }
});
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || !ACT[el.dataset.act] || el.disabled) return;
  e.preventDefault(); ACT[el.dataset.act](el);
});
document.addEventListener("input", e => {
  if (e.target.dataset && e.target.dataset.set === "len") { SET.len = Number(e.target.value); save(K_SET, SET); const o = document.getElementById("lenOut"); if (o) o.textContent = SET.len >= 100 ? "Tous" : SET.len; }
});
document.addEventListener("change", e => {
  if (e.target.id !== "impF" || !e.target.files[0]) return;
  e.target.files[0].text().then(t => { const d = JSON.parse(t); const m = d.msp || (d.app === "revisions-anat" ? d.msp : null); if (!m) throw new Error("pas de progression MSP dans ce fichier");
    MSPP = Object.assign(MSPP, m); save(K_MSP, MSPP); toast("Progression restaurée ✔", "ok"); render(); }).catch(err => toast("Fichier illisible : " + esc(err.message)));
});
window.addEventListener("hashchange", render);

// Chargement : données (3 gros fichiers, dans l'ordre), puis vues, puis compléments
(function boot() {
  render();
  ["msp-donnees-1", "msp-donnees-2", "msp-donnees-3", "msp", "msp-plus"].reduce((p, f) => p.then(() => loadPack(f)), Promise.resolve())
    .then(render).catch(e => { BOOT_ERR = "L'appli n'a pas pu se charger (" + e.message + "). Vérifie ta connexion internet puis recharge la page."; render(); });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
