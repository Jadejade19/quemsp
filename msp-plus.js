"use strict";
// Compléments de l'appli MSP autonome (chargé après msp.js) :
// - 🧭 Cas pas à pas : tu écris ton anamnèse, tes bilans, tes objectifs et ton traitement, puis tu compares au corrigé du cas ;
// - ⏱️ Protocoles et délais : tous les chapitres de protocole, phases, délais post-op, consolidation, reprise… réunis ;
// - 🧭 Bilan → objectifs → traitement pour chaque pathologie ;
// - ✅ QCM mélangés (plusieurs pathologies, par domaine) ;
// - 🔎 Recherche dans les fiches, chapitres, cas et QCM ;
// - 📄 Lecture d'un chapitre seul (#/msp/chap/<fiche>/<chapitre>).
// Tout le contenu affiché vient des fiches (MSPDATA) : rien n'est ajouté ici.
(function () {
  const M = window.MSPDATA, V = window.MSPV; if (!M || !V) return;
  const P = id => M.PATHOS[id];
  const ALL = () => Object.values(M.PATHOS).filter(p => p.cell);
  const back = (h, l) => `<a class="mback" href="${h}">‹ ${esc(l)}</a>`;
  const cellOf = id => M.CELLS.find(c => c.id === id) || { ico: "", nom: id };
  const strip = h => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  const ST = [["○", "Non ouvert"], ["👀", "Lu"], ["📗", "Appris"], ["🏆", "Maîtrisé"]];
  const stM = k => MSPP["st:" + k] || 0;
  const stPick = k => `<div class="chips mstp">${ST.map(([i, l], n) => `<button data-act="mspSt" data-k="${k}" data-v="${n}" class="${stM(k) === n ? "on" : ""}">${i} ${l}</button>`).join("")}</div>`;
  const CSS = `<style id="mpluscss">.pl-note{width:100%;min-height:90px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card,#fff);color:inherit;font:inherit;box-sizing:border-box}.pl-cor{border-left:4px solid var(--accent,#6b4fd8);padding:4px 0 4px 12px;margin:10px 0}.pl-it{margin:6px 0}.pl-ok{color:#1e8e3e}.pl-ko{color:#c62828}.pl-mid{opacity:.85}.pl-h{margin:14px 0 4px;font-weight:800}.pl-q{width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card,#fff);color:inherit;font:inherit;box-sizing:border-box}.pl-snip{font-size:.85rem;opacity:.85}.pl-snip mark{background:#ffe58a;color:#222;border-radius:3px}.pl-step{font-size:.8rem;font-weight:700;opacity:.7;text-transform:uppercase;letter-spacing:.03em}</style>`;
  document.head.insertAdjacentHTML("beforeend", CSS); const css = () => "";

  // ---------------------------------------------------------------- Notes personnelles (cas pas à pas)
  const K_NOTES = "appli-msp-notes"; const NOTES = load(K_NOTES, {});
  document.addEventListener("input", e => { const el = e.target; if (!el.dataset || !el.dataset.note) return; NOTES[el.dataset.note] = el.value; save(K_NOTES, NOTES); });

  // ---------------------------------------------------------------- Chapitre seul
  function chap(p, sid) {
    const s = p.pro.find(x => x.id === sid); if (!s) return `<div class="card">Chapitre introuvable.</div>`;
    const n = p.qcm.filter(q => q.part === s.id).length;
    return `${back("#/msp/p/" + p.id, p.court)}<section class="card"><p class="small">${cellOf(p.cell).ico} ${esc(p.titre)}</p><h2>${esc(s.titre)}</h2><div class="mtxt">${s.html}</div>
      <details class="msrc"><summary>📚 Sources</summary><ul>${[...new Set(s.src || [])].map(k => M.SRC[k] ? `<li><b>${esc(M.SRC[k].k)}</b> · ${esc(M.SRC[k].t)}</li>` : "").join("")}</ul></details>
      <div class="actions">${n ? `<button class="primary" data-act="mspQ" data-p="${p.id}" data-part="${s.id}" data-pool="all">✅ QCM de ce chapitre (${n})</button>` : ""}<a class="btn" href="#/msp/p/${p.id}/pro">🎓 Tous les chapitres</a></div></section>`;
  }
  const chapRow = (p, s, extra) => `<a class="mrow" href="#/msp/chap/${p.id}/${s.id}"><span><b>${esc(s.titre)}</b><br><span class="small">${cellOf(p.cell).ico} ${esc(p.court)}${extra ? " · " + extra : ""}</span></span><span class="go">›</span></a>`;

  // ---------------------------------------------------------------- Protocoles et délais
  const RE_T = /protocole|délai|post-op|postop|phase|consolidation|reprise|appui|chronolog|calendrier|rééducation|ligamentoplastie|ostéosynthèse|prothèse|fracture/i;
  const RE_H = /\bJ\s?\+?\s?\d+|\b\d+\s?(?:à\s?\d+\s?)?(?:semaines|sem\b|mois)\b|\bS\d+\b/i;
  const PF = { cell: "", all: false, q: "" };
  function protoList() {
    const q = norm(PF.q), out = [];
    for (const p of ALL()) { if (PF.cell && p.cell !== PF.cell) continue;
      for (const s of p.pro) { const t = RE_T.test(s.titre), h = !t && PF.all && RE_H.test(s.html); if (!t && !h) continue;
        if (q && !norm(p.titre + " " + p.court + " " + s.titre + " " + strip(s.html)).includes(q)) continue; out.push([p, s, h]); } }
    return out;
  }
  function protocoles() {
    const L = protoList(), by = {}; L.forEach(x => (by[x[0].cell] ||= []).push(x));
    const chip = (k, v, lab, on) => `<button data-act="plF" data-k="${k}" data-v="${v}" class="${on ? "on" : ""}">${lab}</button>`;
    return css() + `${back("#/msp", "MSP")}<section class="card"><h2>⏱️ Protocoles et délais</h2>
      <p class="small">Tous les chapitres de tes fiches qui parlent de protocole, de phases, de délais post-opératoires, de consolidation, d'appui ou de reprise. Le contenu est celui des fiches (sources en bas de chaque chapitre). Si deux sources donnent des délais différents, c'est signalé dans le chapitre ou dans « ⚠️ Remarques MSP ».</p>
      <input type="search" id="plq" class="pl-q" placeholder="Filtrer : PTH, LCA, appui, J21, semaines…" value="${esc(PF.q)}">
      <div class="chips">${chip("cell", "", "Tous les domaines", !PF.cell)}${M.CELLS.map(c => chip("cell", c.id, c.ico + " " + c.nom, PF.cell === c.id)).join("")}</div>
      <div class="chips">${chip("all", "", PF.all ? "➕ Avec les chapitres qui citent des délais (J+, semaines, mois) : oui" : "➕ Ajouter les chapitres qui citent des délais (J+, semaines, mois)", PF.all)}</div></section>
      <section class="card" id="pllist">${protoBody(by, L.length)}</section>`;
  }
  const protoBody = (by, n) => n ? M.CELLS.filter(c => by[c.id]).map(c => `<p class="pl-h">${c.ico} ${esc(c.nom)} (${by[c.id].length})</p>${by[c.id].map(([p, s, h]) => chapRow(p, s, h ? "cite des délais" : "")).join("")}`).join("") : `<p>Aucun chapitre avec ces filtres.</p>`;

  // ---------------------------------------------------------------- Bilan → objectifs → traitement (par pathologie)
  const RB = [
    ["🔍 Bilan, examen, diagnostic kiné", /bilan|examen|évaluation|diagnostic kin|anamn|tests?\b|échelle|signes|clinique/i],
    ["🎯 Objectifs", /objectif/i],
    ["🛠️ Traitement et rééducation", /traitement|rééducation|prise en charge|technique|exercice|séance|kiné|conseil|éducation|prévention/i],
    ["⏱️ Protocoles, phases et délais", RE_T]
  ];
  function raisonnement(p) {
    const used = new Set(), groups = RB.map(([t, re]) => [t, p.pro.filter(s => re.test(s.titre))]);
    groups.forEach(([, L]) => L.forEach(s => used.add(s.id)));
    const rest = p.pro.filter(s => !used.has(s.id)), cas = p.cas || [];
    return css() + `${back("#/msp/p/" + p.id, p.court)}<section class="card"><h2>🧭 ${esc(p.court)} : face au patient</h2><p class="small">Les chapitres de la fiche rangés dans l'ordre de l'examen : bilan, objectifs, traitement, protocoles et délais. Un chapitre peut apparaître dans plusieurs rubriques.</p>
      ${cas.length ? `<a class="btn primary" href="#/msp/pas-a-pas/${p.id}">🩺 S'entraîner sur ses ${cas.length} cas pas à pas</a>` : ""}</section>
      ${groups.map(([t, L]) => `<section class="card"><h3>${t}</h3>${L.length ? L.map(s => chapRow(p, s)).join("") : `<p class="small">Pas de chapitre intitulé ainsi dans cette fiche : regarde les autres chapitres ci-dessous.</p>`}</section>`).join("")}
      ${rest.length ? `<section class="card"><h3>📖 Autres chapitres</h3>${rest.map(s => chapRow(p, s)).join("")}</section>` : ""}
      <section class="card"><h3>⚡ L'essentiel</h3><ul class="mres">${p.resume.map(x => `<li>${x}</li>`).join("")}</ul></section>`;
  }

  // ---------------------------------------------------------------- Cas pas à pas
  const CF = { cell: "", o: "" };
  function papList(pid) {
    const tag = c => c.origine === "invente" ? `<span class="mtag inv">inventé</span>` : `<span class="mtag">cours</span>`;
    const row = (p, c) => `<a class="mrow" href="#/msp/pap/${p.id}/${c.id}"><span>${tag(c)} ${esc(c.titre)}<br><span class="small">${esc(p.court)} · ${c.etapes.length} étapes · ${ST[stM("c:" + c.id)][0]} ${ST[stM("c:" + c.id)][1]}</span></span><span class="go">›</span></a>`;
    const intro = `<section class="card"><h2>🧭 Cas pas à pas</h2><p class="small">Pour chaque étape (anamnèse, bilans, objectifs, traitement), écris d'abord ta réponse comme devant le jury, puis découvre le corrigé du cas : questions indispensables, bilans dans l'ordre et leurs résultats, objectifs et traitements justes ou à éviter, avec les explications des profs. Tes notes restent enregistrées.</p><p class="small">Pour être noté avec un chrono : 🎓 Examen blanc.</p></section>`;
    if (pid && P(pid)) { const p = P(pid); return `${back("#/msp/p/" + pid, p.court)}${intro}<section class="card"><h3>${esc(p.titre)}</h3>${p.cas.map(c => row(p, c)).join("") || "<p>Pas de cas dans cette fiche.</p>"}</section>`; }
    const chip = (k, v, lab, on) => `<button data-act="plC" data-k="${k}" data-v="${v}" class="${on ? "on" : ""}">${lab}</button>`;
    return `${back("#/msp", "MSP")}${intro}<section class="card"><div class="chips">${chip("cell", "", "Tous les domaines", !CF.cell)}${M.CELLS.map(c => chip("cell", c.id, c.ico + " " + c.nom, CF.cell === c.id)).join("")}</div>
      <div class="chips">${chip("o", "", "Tous les cas", !CF.o)}${chip("o", "cours", "📘 Cas de cours", CF.o === "cours")}${chip("o", "invente", "🧪 Cas inventés", CF.o === "invente")}</div>
      <div class="actions"><button class="primary" data-act="plRand">🎲 Un cas au hasard</button></div></section>
      ${M.CELLS.filter(c => !CF.cell || c.id === CF.cell).map(C => { const L = C.pathos.map(P).filter(Boolean).flatMap(p => p.cas.filter(c => !CF.o || c.origine === CF.o).map(c => [p, c])); return L.length ? `<details class="card fold" ${CF.cell ? "open" : ""}><summary>${C.ico} ${esc(C.nom)} <span class="small">${L.length} cas</span></summary>${L.map(([p, c]) => row(p, c)).join("")}</details>` : ""; }).join("")}`;
  }
  const PAP = { cid: null, open: {} };
  const promptOf = e => e.type === "anamnese" ? "Quelles questions poses-tu, et dans quel ordre ?" : e.type === "bilans" ? "Quels bilans fais-tu, dans quel ordre, et qu'en attends-tu ?" : e.consigne || "Ta réponse :";
  const kindOf = e => e.type === "anamnese" ? "Anamnèse" : e.type === "bilans" ? "Bilans" : e.type === "lecture" ? "Informations" : (e.titre || "Raisonnement");
  function corrige(e) {
    if (e.type === "anamnese") {
      const g = n => e.items.filter(it => it.p === n);
      const li = (it, cls) => `<div class="pl-it ${cls}"><b>${esc(it.q)}</b><br>${esc(it.r)}</div>`;
      return `<p class="pl-h pl-ok">✔ Questions indispensables (${g(1).length})</p>${g(1).map(it => li(it, "")).join("")}
        ${g(2).length ? `<p class="pl-h">➕ Utiles</p>${g(2).map(it => li(it, "pl-mid")).join("")}` : ""}
        ${g(3).length ? `<p class="pl-h pl-ko">✘ Inutiles ici</p>${g(3).map(it => li(it, "pl-mid")).join("")}` : ""}`;
    }
    if (e.type === "bilans") {
      const ok = e.items.filter(x => x.ok), ko = e.items.filter(x => !x.ok);
      return `<p class="pl-h pl-ok">✔ Bilans à faire, dans l'ordre conseillé</p><ol>${(e.ordre || ok.map(x => x.b)).map(b => { const it = e.items.find(x => x.b === b) || { b, r: "" }; return `<li class="pl-it"><b>${esc(it.b)}</b>${it.r ? `<br>${esc(it.r)}` : ""}${it.tests ? `<br>${it.tests.filter(t => M.TESTS[t]).map(t => `<a class="btn sm" href="#/msp/test/${t}">🧪 ${esc(M.TESTS[t].nom)}</a>`).join(" ")}` : ""}</li>`; }).join("")}</ol>
        ${ko.length ? `<p class="pl-h pl-ko">✘ Pas indiqués ici</p>${ko.map(it => `<div class="pl-it pl-mid"><b>${esc(it.b)}</b>${it.r ? `<br>${esc(it.r)}` : ""}</div>`).join("")}` : ""}`;
    }
    if (e.type === "choix") {
      const ok = e.items.filter(x => x.ok), ko = e.items.filter(x => !x.ok);
      return `<p class="pl-h pl-ok">✔ Justes</p>${ok.map(it => `<div class="pl-it">• <b>${esc(it.t)}</b>${it.why ? `<br><span class="small">${esc(it.why)}</span>` : ""}</div>`).join("")}
        ${ko.length ? `<p class="pl-h pl-ko">✘ À éviter</p>${ko.map(it => `<div class="pl-it pl-mid">• ${esc(it.t)}${it.why ? `<br><span class="small">${esc(it.why)}</span>` : ""}</div>`).join("")}` : ""}
        ${e.src && M.SRC[e.src] ? `<p class="small">📚 ${esc(M.SRC[e.src].t)}</p>` : ""}`;
    }
    return "";
  }
  function pap(p, c) {
    if (PAP.cid !== c.id) { PAP.cid = c.id; PAP.open = {}; }
    if (!stM("c:" + c.id)) { MSPP["st:c:" + c.id] = 1; save(K_MSP, MSPP); }
    const steps = c.etapes.map((e, i) => {
      const key = c.id + ":" + i, open = PAP.open[i];
      if (e.type === "lecture") return `<section class="card"><p class="pl-step">Étape ${i + 1} · ${esc(kindOf(e))}</p><h3>${esc(e.titre)}</h3><div class="mtxt">${e.html}</div></section>`;
      return `<section class="card"><p class="pl-step">Étape ${i + 1} · ${esc(kindOf(e))}</p><h3>${esc(e.titre || kindOf(e))}</h3><p>${esc(promptOf(e))}</p>
        <textarea class="pl-note" data-note="${key}" placeholder="Écris ta réponse ici avant de regarder le corrigé…">${esc(NOTES[key] || "")}</textarea>
        ${open ? `<div class="pl-cor">${corrige(e)}</div>` : `<div class="actions"><button class="primary" data-act="plOpen" data-i="${i}">👁 Voir le corrigé</button></div>`}</section>`;
    }).join("");
    const pid = p.id;
    return css() + `${back("#/msp/pas-a-pas/" + pid, "Cas pas à pas")}<section class="card"><h2>${esc(c.titre)}</h2><p>${esc(c.fiche)}</p><p class="small">${c.origine === "invente" ? "🧪 Cas inventé à partir de tes supports (prudence)" : "📘 Cas de cours"} · fiche <a href="#/msp/p/${pid}">${esc(p.court)}</a> · <a href="#/msp/raisonnement/${pid}">🧭 bilan → objectifs → traitement</a></p>
      <div class="actions"><button data-act="plAll">👁 Tout dévoiler</button><a class="btn" href="#/msp/cas/${pid}/${c.id}">🎯 Version notée (simulation)</a></div></section>
      ${steps}<section class="card"><h3>Ce cas, tu le maîtrises ?</h3>${stPick("c:" + c.id)}
      <details class="msrc"><summary>📚 Sources</summary><ul>${[].concat(c.src || []).map(k => M.SRC[k] ? `<li><b>${esc(M.SRC[k].k)}</b> · ${esc(M.SRC[k].t)}</li>` : "").join("")}</ul></details>
      <div class="actions"><button data-act="plRand">🎲 Cas suivant au hasard</button><button data-act="plClear" data-c="${c.id}">🧹 Effacer mes notes de ce cas</button></div></section>`;
  }

  // ---------------------------------------------------------------- QCM mélangés
  const XF = { cells: [], pool: "all" };
  function mixBuild() {
    const L = ALL().filter(p => !XF.cells.length || XF.cells.includes(p.cell));
    const qcm = L.flatMap(p => p.qcm.map(q => { const s = p.pro.find(x => x.id === q.part); return Object.assign({}, q, { id: p.id + "~" + q.id, _p: p.id, _q: q.id, _court: p.court, _sec: s ? s.titre : "", part: "" }); }));
    M.PATHOS.mix = { id: "mix", court: "QCM mélangés", titre: "QCM mélangés", pro: [], qcm, cas: [], resume: [], patients: [] };
    return qcm;
  }
  function mix() {
    const qcm = mixBuild(), st = q => { const r = MSPP[`msp:${q._p}:${q._q}`]; return !r ? "todo" : r.r ? "ok" : "ko"; };
    const n = k => k === "all" ? qcm.length : qcm.filter(q => st(q) === k).length;
    const chip = (v, lab, on) => `<button data-act="plX" data-v="${v}" class="${on ? "on" : ""}">${lab}</button>`;
    return `${back("#/msp", "MSP")}<section class="card"><h2>✅ QCM mélangés</h2><p class="small">Des questions de plusieurs pathologies, comme à l'examen. Les réussites comptent pour chaque fiche. Nombre de questions par série : ${SET.len >= 100 ? "toutes" : SET.len} (modifiable dans ⚙️ Réglages).</p>
      <p><b>Domaines</b> <span class="small">(plusieurs choix possibles)</span></p><div class="chips">${chip("", "Tous", !XF.cells.length)}${M.CELLS.map(c => chip(c.id, c.ico + " " + c.nom, XF.cells.includes(c.id))).join("")}</div>
      <div class="pools">${[["ko", "Échecs", "Les QCM ratés la dernière fois"], ["todo", "Pas encore interrogées", "Jamais faits"], ["ok", "Déjà eu bon", "Pour consolider"], ["all", "Tout", "Dans un ordre aléatoire"]].map(([k, l, h]) => `<button class="pool ${k === "all" ? "todo" : k}" data-act="mspQ" data-p="mix" data-part="" data-pool="${k}" ${n(k) ? "" : "disabled"}><span class="n">${n(k)}</span><span class="t"><b>${l}</b><span class="small">${h}</span></span><span class="go">›</span></button>`).join("")}</div></section>`;
  }

  // ---------------------------------------------------------------- Recherche
  const RF = { q: "" };
  function hl(t, w) { const n = norm(t), i = n.indexOf(w); if (i < 0) return esc(t.slice(0, 200)); const a = Math.max(0, i - 90); return (a ? "…" : "") + esc(t.slice(a, i)) + "<mark>" + esc(t.slice(i, i + w.length)) + "</mark>" + esc(t.slice(i + w.length, i + w.length + 160)) + "…"; }
  function searchRes() {
    const words = norm(RF.q).split(/\s+/).filter(w => w.length > 1); if (!words.length) return "";
    const has = t => { const n = norm(t); return words.every(w => n.includes(w)); };
    const F = [], C = [], T = []; let nq = 0;
    for (const p of ALL()) {
      if (has(p.titre + " " + p.court)) F.push(`<a class="mrow" href="#/msp/p/${p.id}"><span><b>📄 ${esc(p.titre)}</b></span><span class="go">›</span></a>`);
      for (const s of p.pro) { const t = strip(s.html); if (has(s.titre + " " + t)) F.push(`<a class="mrow" href="#/msp/chap/${p.id}/${s.id}"><span><b>${esc(s.titre)}</b> <span class="small">· ${esc(p.court)}</span><br><span class="pl-snip">${hl(t, words[0])}</span></span><span class="go">›</span></a>`); }
      for (const c of p.cas) { const t = c.titre + " " + c.fiche + " " + c.etapes.map(e => strip(e.html) + " " + (e.items || []).map(i => [i.q, i.r, i.b, i.t, i.why].join(" ")).join(" ")).join(" "); if (has(t)) C.push(`<a class="mrow" href="#/msp/pap/${p.id}/${c.id}"><span><b>🩺 ${esc(c.titre)}</b> <span class="small">· ${esc(p.court)}</span></span><span class="go">›</span></a>`); }
      nq += p.qcm.filter(q => has(q.q + " " + q.a.join(" ") + " " + (q.expl || ""))).length;
    }
    for (const [k, t] of Object.entries(M.TESTS)) if (has(t.nom + " " + t.but + " " + t.diag)) T.push(`<a class="mrow" href="#/msp/test/${k}"><span>🧪 ${esc(t.nom)}</span><span class="go">›</span></a>`);
    return `<section class="card"><h3>Fiches et chapitres (${F.length})</h3>${F.slice(0, 120).join("") || "<p class='small'>Rien.</p>"}</section>
      <section class="card"><h3>Cas cliniques (${C.length})</h3>${C.slice(0, 80).join("") || "<p class='small'>Rien.</p>"}</section>
      <section class="card"><h3>Tests et échelles (${T.length})</h3>${T.join("") || "<p class='small'>Rien.</p>"}</section>
      <section class="card"><p>${nq} QCM contiennent ces mots.</p></section>`;
  }
  const recherche = () => css() + `${back("#/msp", "MSP")}<section class="card"><h2>🔎 Rechercher dans les fiches</h2><p class="small">Cherche dans toutes les fiches, tous les chapitres, cas cliniques et tests. Plusieurs mots = tous présents.</p>
    <div class="actions"><input type="search" id="plsq" class="pl-q" style="flex:1" placeholder="ex. Lachman, drainage autogène, appui partiel, Uhthoff…" value="${esc(RF.q)}"><button class="primary" data-act="plS">Chercher</button></div></section><div id="plsres">${searchRes()}</div>`;

  // ---------------------------------------------------------------- Branchement
  const view0 = V.view;
  window.MSPV = Object.assign({}, V, { view(r) {
    const [a, b, c] = r || [];
    if (a === "protocoles") return { title: "Protocoles et délais", html: protocoles() };
    if (a === "pas-a-pas") return { title: "Cas pas à pas", html: papList(b) };
    if (a === "pap" && P(b)) { const x = P(b).cas.find(k => k.id === c); if (x) return { title: "Cas pas à pas", html: pap(P(b), x) }; }
    if (a === "raisonnement" && P(b)) return { title: P(b).court, html: raisonnement(P(b)) };
    if (a === "chap" && P(b)) return { title: P(b).court, html: chap(P(b), c) };
    if (a === "mix" || (a === "p" && b === "mix")) return { title: "QCM mélangés", html: mix() };
    if (a === "recherche") return { title: "Recherche", html: recherche() };
    if (a === "bebes" || a === "cours" || a === "cherche" || a === "doc") return view0([]);
    const res = view0(r);
    if (a === "cas" && P(b) && c) res.html = res.html.replace(/(<\/h2>)/, `$1<p><a class="btn sm" href="#/msp/pap/${b}/${c}">🧭 Faire ce cas pas à pas (corrigé détaillé)</a></p>`);
    if (a === "p" && P(b) && c === "cas") res.html = res.html.replace(/(<a class="mback"[^>]*>[^<]*<\/a>)/, `$1<section class="card"><a class="btn primary" href="#/msp/pas-a-pas/${b}">🧭 Ces cas en mode pas à pas (tu écris, puis corrigé)</a></section>`);
    return res;
  } });

  Object.assign(ACT, {
    plF: el => { const k = el.dataset.k; if (k === "all") PF.all = !PF.all; else PF[k] = el.dataset.v; render(); },
    plC: el => { CF[el.dataset.k] = el.dataset.v; render(); },
    plX: el => { const v = el.dataset.v; XF.cells = !v ? [] : XF.cells.includes(v) ? XF.cells.filter(x => x !== v) : [...XF.cells, v]; render(); },
    plOpen: el => { PAP.open[+el.dataset.i] = true; render(); },
    plAll: () => { const r = route(), p = P(r[2]), c = p && p.cas.find(k => k.id === r[3]); if (c) c.etapes.forEach((e, i) => PAP.open[i] = true); render(); },
    plClear: el => { Object.keys(NOTES).filter(k => k.startsWith(el.dataset.c + ":")).forEach(k => delete NOTES[k]); save(K_NOTES, NOTES); PAP.open = {}; render(); },
    plRand: () => { const L = ALL().filter(p => !CF.cell || p.cell === CF.cell).flatMap(p => p.cas.filter(c => !CF.o || c.origine === CF.o).map(c => [p, c])); if (!L.length) return toast("Aucun cas avec ces filtres.");
      const [p, c] = L[Math.floor(Math.random() * L.length)]; PAP.cid = null; location.hash = `#/msp/pap/${p.id}/${c.id}`; },
    plS: () => { RF.q = ($("#plsq") || {}).value || ""; const el = document.getElementById("plsres"); if (el) el.innerHTML = searchRes(); else render(); }
  });
  document.addEventListener("input", e => { if (e.target && e.target.id === "plq") { PF.q = e.target.value; const L = protoList(), by = {}; L.forEach(x => (by[x[0].cell] ||= []).push(x)); const el = document.getElementById("pllist"); if (el) el.innerHTML = protoBody(by, L.length); } });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "plsq") ACT.plS(); });
  mixBuild();
})();
