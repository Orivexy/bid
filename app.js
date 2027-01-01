'use strict';
const KEY = 'practicaya-v2', KEY1 = 'practicaya-v1', COP = 'practicaya-copies';
const BID = 'https://www.empresaiformacio.org/sBid';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const aData = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const mes1 = (k, n = 1) => { const d = aData(k); d.setDate(d.getDate() + n); return iso(d); };
const avui = () => iso(new Date());
const esDia = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && iso(aData(k)) === k;
const ABS = ['aus', 'med', 'baixa'], NOM = {act: 'tAct', aus: 'tAus', med: 'tMed', baixa: 'tBaixa', fest: 'tFest'};
const ID = /^(_|C\d{1,3})$/;

/* ---------- Dades ---------- */
const IDIOMES = [['ca', 'Català', 'ca-ES'], ['es', 'Castellano', 'es-ES'], ['en', 'English', 'en-GB']];
const buit = () => ({v: 2, lang: '', vist: 0, conveni: {dossier: '', alumne: '', centre: '', empresa: '', tutorE: '', tutorC: '', correu: '', inici: '', fi: '', hores: 515, horesDia: 4, dies: [1, 2, 3, 4, 5]},
  pla: [], dies: {}, informes: {}, antics: [], esb: {}, hist: [], inc: [], exportat: ''});
const txt = (x, n = 5000) => typeof x === 'string' ? x.slice(0, n) : typeof x === 'number' ? String(x) : '';
const num = (x, a, b, def) => { const n = Number(x); return Number.isFinite(n) && n >= a && n <= b ? n : def; };
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const arr = x => Array.isArray(x) ? x : [];

function netDia(x) {
  const act = {};
  for (const [k, v] of Object.entries(obj(x.act))) { const m = num(v, 0, 1440, 0); if (ID.test(k) && m) act[k] = Math.round(m); }
  const sn = arr(x.sn).filter(k => ID.test(k) && k !== '_');
  return {sn: [...new Set(sn)], tipus: ['act', 'fest', ...ABS].includes(x.tipus) ? x.tipus : 'act', act, parcial: Math.round(num(x.parcial, 0, 1440, 0)), motiu: txt(x.motiu), mode: x.mode === 'tele' ? 'tele' : 'pres', obs: txt(x.obs), bid: !!x.bid, ts: num(x.ts, 0, 9e15, 0)};
}
function netInf(x) {
  const val = {};
  for (const [k, v] of Object.entries(obj(x.val))) if (ID.test(k) && /^[0-3]$/.test(v)) val[k] = String(v);
  return {de: esDia(x.de) ? x.de : '', a: esDia(x.a) ? x.a : '', val, obs: txt(x.obs), bid: !!x.bid, ts: num(x.ts, 0, 9e15, 0)};
}
// Reconstrueix les dades camp a camp: un fitxer estrany no pot trencar l'app.
function net(x) {
  if (!x || x.v !== 2 || typeof x.dies !== 'object' || !x.dies || typeof x.conveni !== 'object' || !x.conveni) throw new Error('format');
  const r = buit(), c = x.conveni;
  r.lang = IDIOMES.some(i => i[0] === x.lang) ? x.lang : '';
  r.vist = num(x.vist, 0, 9e15, 0);
  for (const k of ['dossier', 'alumne', 'centre', 'empresa', 'tutorE', 'tutorC', 'correu']) r.conveni[k] = txt(c[k], 200);
  for (const k of ['inici', 'fi']) r.conveni[k] = esDia(c[k]) ? c[k] : '';
  r.conveni.hores = num(c.hores, 1, 5000, 515); r.conveni.horesDia = num(c.horesDia, 1, 12, 4);
  r.conveni.dies = [...new Set(arr(c.dies).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
  if (!r.conveni.dies.length) r.conveni.dies = [1, 2, 3, 4, 5];
  const vist = new Set();
  for (const a of arr(x.pla)) if (a && ID.test(a.id) && a.id !== '_' && !vist.has(a.id)) { vist.add(a.id); r.pla.push({id: a.id, text: txt(a.text, 500), off: !!a.off, sn: !!a.sn}); }
  for (const [k, d] of Object.entries(x.dies)) if (esDia(k) && d) r.dies[k] = netDia(d);
  for (const [k, d] of Object.entries(obj(x.informes))) if (/^\d{1,3}$/.test(k) && d) r.informes[k] = netInf(d);
  for (const [k, d] of Object.entries(obj(x.esb))) { if (esDia(k) && d) r.esb[k] = netDia(d); else if (/^i\d{1,3}$/.test(k) && d) r.esb[k] = netInf(d); }
  r.antics = arr(x.antics).filter(Boolean).map(a => ({periode: txt(a.periode, 200), nota: txt(a.nota, 100), text: txt(a.text)}));
  r.hist = arr(x.hist).filter(h => h && num(h.ts, 1, 8e15, 0) && /^h_(dia|inf|bid|esb|inc|imp)$/.test(h.t)).slice(0, 200).map(h => ({ts: h.ts, t: h.t, ref: txt(h.ref, 60)}));
  r.inc = arr(x.inc).filter(h => h && num(h.ts, 1, 8e15, 0)).slice(0, 100).map(h => ({ts: h.ts, que: /^i[0-4]$/.test(h.que) ? h.que : 'i4', det: txt(h.det, 1000)}));
  r.exportat = esDia(x.exportat) ? x.exportat : '';
  return r;
}
// Dades de la primera versió: es converteixen i l'original no es toca.
function deV1(x) {
  if (!x || typeof x.acuerdo !== 'object' || !x.acuerdo || typeof x.dias !== 'object' || !x.dias) throw new Error('format');
  const r = buit(), a = x.acuerdo, dia = d => {
    const h = num(d.horas, 0, 24, 0);
    return d.ausencia ? {tipus: 'aus', motiu: txt(d.texto)} : {tipus: 'act', act: h ? {_: Math.round(h * 60)} : {}, mode: d.modo === 'Teletrabajo' ? 'tele' : 'pres', obs: txt(d.texto)};
  };
  Object.assign(r.conveni, {alumne: a.alumno, centre: a.centro, empresa: a.empresa, tutorE: a.tutor, inici: a.inicio, fi: a.fin, hores: a.horas});
  r.pla = txt(a.plan).split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 200).map((text, i) => ({id: 'C' + (i + 1), text}));
  let max = 4;
  for (const [k, d] of Object.entries(x.dias)) if (d) { r.dies[k] = dia(d); max = Math.max(max, Math.ceil(num(d.horas, 0, 12, 0))); }
  for (const [k, d] of Object.entries(obj(x.borradores))) if (d) r.esb[k] = dia(d);
  r.conveni.horesDia = max;
  r.antics = arr(x.valoraciones).filter(Boolean).map(v => ({periode: v.periodo, nota: v.nota, text: v.texto}));
  return net(r);
}
const llegeix = x => x && x.v === 2 ? net(x) : deV1(x);

let db = buit(), malmes = false;
function carrega() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw) db = net(JSON.parse(raw));
    else { const r1 = localStorage.getItem(KEY1); if (r1) { raw = r1; db = deV1(JSON.parse(r1)); } }
  } catch (e) { malmes = !!raw; }
}
carrega();

const copies = () => { try { return arr(JSON.parse(localStorage.getItem(COP))).filter(c => c && esDia(c.d) && c.db); } catch (e) { return []; } };
function copiaDiaria() {
  try {
    const raw = localStorage.getItem(KEY), cs = copies();
    if (!raw || cs.some(c => c.d === avui())) return;
    localStorage.setItem(COP, JSON.stringify([{d: avui(), db: JSON.parse(raw)}, ...cs].slice(0, 5)));
  } catch (e) { /* la còpia és un extra: mai no ha d'impedir desar */ }
}
// Desa i comprova que realment ha quedat escrit.
function desa() {
  if (malmes) { digues(t('eLect'), true); return false; }
  try {
    copiaDiaria();
    const s = JSON.stringify(db);
    localStorage.setItem(KEY, s);
    if (localStorage.getItem(KEY) !== s) throw new Error('lectura');
    return true;
  } catch (e) { digues(t('eEspai'), true); return false; }
}
// Aplica un canvi; si no es pot desar, el desfà.
function canvia(fn, ok) {
  const abans = JSON.stringify(db);
  fn();
  if (desa()) { if (ok) digues(ok); return true; }
  db = JSON.parse(abans); return false;
}
const nota = (tip, ref) => { db.hist.unshift({ts: Date.now(), t: tip, ref}); db.hist.length = Math.min(db.hist.length, 200); };

/* ---------- Textos ---------- */
const lang = () => db.lang || (/^ca/i.test(navigator.language || 'ca') ? 'ca' : /^es/i.test(navigator.language) ? 'es' : 'en');
const nLang = () => IDIOMES.findIndex(i => i[0] === lang());
const t = (k, v = {}) => TXT[k][nLang()].replace(/\{(\w)\}/g, (_, x) => v[x] ?? '');
const loc = () => IDIOMES[nLang()][2];
const dLlarga = k => aData(k).toLocaleDateString(loc(), {day: 'numeric', month: 'long', year: 'numeric'});
const dCurta = k => aData(k).toLocaleDateString(loc(), {day: '2-digit', month: '2-digit', year: 'numeric'});
const dHora = ts => new Date(ts).toLocaleString(loc(), {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'});
const hm = m => `${Math.floor(m / 60)} h ${m % 60} min`;
const rellotge = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;

/* ---------- Càlculs ---------- */
const minuts = d => d && d.tipus === 'act' ? Object.values(d.act).reduce((a, b) => a + b, 0) : 0;
const total = () => Object.values(db.dies).reduce((a, d) => a + minuts(d), 0);
const toca = k => { const c = db.conveni; return !!c.inici && k >= c.inici && (!c.fi || k <= c.fi) && c.dies.includes(aData(k).getDay()); };
const falta = k => !db.dies[k] && k <= avui() && toca(k);
function diesPendents() {
  const r = [], c = db.conveni; if (!c.inici) return r;
  const fi = c.fi && c.fi < avui() ? c.fi : avui();
  for (let k = c.inici, n = 0; k <= fi && n < 1500; k = mes1(k), n++) if (falta(k)) r.push(k);
  return r;
}
// Un informe cada 15 dies de pràctiques i l'últim dia de l'estada.
function periodes() {
  const c = db.conveni, r = []; if (!c.inici) return r;
  const fi = c.fi || avui(); let dies = [];
  for (let k = c.inici, n = 0; k <= fi && n < 1500; k = mes1(k), n++) {
    if (toca(k) && db.dies[k]?.tipus !== 'fest') dies.push(k);
    if (dies.length === 15) { r.push({n: r.length + 1, de: dies[0], a: k}); dies = []; }
  }
  if (c.fi && dies.length) r.push({n: r.length + 1, de: dies[0], a: dies[dies.length - 1]});
  return r;
}
const infPendents = ps => ps.filter(p => p.a <= avui() && !db.informes[p.n]);
const nomAct = id => id === '_' ? t('horesFetes') : (db.pla.find(a => a.id === id)?.text || id);
const perPassar = () => [
  ...Object.keys(db.dies).filter(k => !db.dies[k].bid && db.dies[k].tipus !== 'fest').sort().map(k => ({k, tit: `${t('dia')} · ${dCurta(k)}`, text: textDia(k)})),
  ...Object.keys(db.informes).filter(n => !db.informes[n].bid).map(n => ({k: 'i' + n, tit: `${t('informe')} · ${dCurta(db.informes[n].de)} – ${dCurta(db.informes[n].a)}`, text: textInf(n)}))];
function detall(d) {
  if (d.tipus === 'fest') return [t('tFest')].concat(d.obs || []);
  if (ABS.includes(d.tipus)) return [t(NOM[d.tipus]) + (d.motiu ? ': ' + d.motiu : '')].concat(d.obs || []);
  const r = Object.entries(d.act).map(([id, m]) => `${id === '_' ? '' : id + '. '}${nomAct(id)}: ${hm(m)}`);
  for (const id of d.sn) r.push(`${id}. ${nomAct(id)}: ${t('siP')}`);
  if (d.parcial) r.push(`${t('parcial').replace(/ \(.*/, '')}: ${hm(d.parcial)}${d.motiu ? ' · ' + d.motiu : ''}`);
  return r.concat(d.obs || []);
}
const textDia = k => [dLlarga(k), ...(db.dies[k].tipus === 'act' ? [t(db.dies[k].mode)] : []), ...detall(db.dies[k])].join('\n');
const textInf = n => { const i = db.informes[n]; return [`${dCurta(i.de)} – ${dCurta(i.a)}`, ...Object.entries(i.val).map(([id, v]) => `${id === '_' ? t('valora') : id + '. ' + nomAct(id)}: ${t('v' + v)}`), i.obs].filter(Boolean).join('\n'); };

/* ---------- Pantalles ---------- */
let mes = new Date(), pest = {avisos: 0, usuari: 0}, temps = 0;
const ico = {
  agenda: '<path d="M4 5.5h16V20H4z"/><path class="ple" d="M4 5.5h16V10H4z"/><path d="M8 3v3M16 3v3"/><path class="punts" d="M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01"/>', avisos: '<path class="ple" d="M3 5.5h18v13H3z"/><path class="tapa" d="m3.5 6.5 8.5 6 8.5-6"/>',
  usuari: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c2-4 9-4 11 0"/>', menu: '<path d="M4 4h16v16H4zM8 9h.01M11 9h6M8 12h.01M11 12h6M8 15h.01M11 15h6"/>'};
const opc = (v, x, l) => `<option value="${esc(v)}"${String(v) === String(x) ? ' selected' : ''}>${esc(l)}</option>`;
function selMin(nom, v, lab) {
  const mx = db.conveni.horesDia * 60, ms = []; for (let m = 15; m <= mx; m += 15) ms.push(m);
  if (v && !ms.includes(v)) ms.push(v);
  return `<select id="${nom}" name="${nom}"${lab ? ` aria-label="${esc(lab)}"` : ''}>${opc(0, v || 0, t('tria'))}${ms.sort((a, b) => a - b).map(m => opc(m, v, rellotge(m))).join('')}</select>`;
}
const camp = (k, v, tip = 'text', extra = '') => `<label for="${k}">${t(k)}</label><input id="${k}" name="${k}" type="${tip}" value="${esc(v)}" ${extra}>`;
const tabs = (qui, ns) => `<div class="tabs" role="tablist">${ns.map((n, i) => `<button role="tab" data-pest="${qui}" data-i="${i}" aria-selected="${pest[qui] === i}">${t(n)}</button>`).join('')}</div>`;
const fila = (h, a, b) => `<li class="go"><a href="#${h}"><span><b>${esc(a)}</b><small>${esc(b)}</small></span></a></li>`;
const missatge = (de, data, tema, cos) => `<span><b>${esc(de)}</b><time>${esc(data)}</time></span><strong>${esc(tema)}</strong><small>${esc(cos)}</small>`;
const nou = (h, ...m) => `<li class="mis nou"><a href="#${h}">${missatge(...m)}</a></li>`;
const fletxa = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15.5 4-8 8 8 8"/></svg>';
const mal = () => malmes ? `<div class="avis mal"><p>${t('eLect')}</p><a class="b2" href="#copia">${t('copia')}</a></div>` : '';

const ampla = matchMedia('(min-width:900px)');
let diaSel = avui();
const ico2 = {inc: '<path d="M12 4 2.5 20h19zM12 10v4M12 17h.01"/>', bid: '<path d="M4 12h14M13 6l6 6-6 6"/>', pla: '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>', dossier: '<path d="M3 6h7l2 2h9v11H3z"/>', copia: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>', ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.700M12 17h.01"/>'};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// El mateix menú al lateral de l'ordinador i a la pestanya Menú del mòbil.
const triaIdioma = () => `<div class="lng" role="group" aria-label="${t('idioma')}">${IDIOMES.map(([k, n]) => `<button data-lang="${k}" lang="${k}" aria-pressed="${k === lang()}">${n}</button>`).join('')}</div>`;
const menuLlista = act => `<ul class="fosc">${[['agenda', 'agenda', ico.agenda], ['avisos', 'missatgeria', ico.avisos], ['usuari', 'usuari', ico.usuari], ...['bid', 'inc', 'pla', 'dossier', 'copia', 'ajuda'].map(k => [k, k, ico2[k]])].map(([h, n, i]) => `<li><a href="#${h}"${h === act ? ' aria-current="page"' : ''}>${svg(i)}${t(n)}</a></li>`).join('')}</ul>`;
const nDos = () => db.conveni.dossier ? ` (${db.conveni.dossier})` : '';
// Pantalla d'ordinador: tasques, missatges i calendari alhora.
function tauler() {
  const hui = avui(), ps = periodes(), set = mes1(hui, -7), tot = [];
  for (const k of diesPendents()) tot.push({k, h: 'dia/' + k, n: t('dia'), e: !!db.esb[k]});
  for (const p of infPendents(ps)) tot.push({k: p.a, h: 'informe/' + p.n, n: t('informe'), inf: true, e: !!db.esb['i' + p.n]});
  tot.sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
  const llista = xs => `<ul>${xs.slice(0, 8).map(x => `<li><a href="#${x.h}"${x.inf || x.k < set ? ' class="tard"' : ''}>${dCurta(x.k)}: ${x.n}${esc(nDos())}${x.e ? ` · ${t('cEsb')}` : ''}</a></li>`).join('') || `<li class="buit">${t('capTasca')}</li>`}${xs.length > 8 ? `<li class="buit">${t('iMes', {a: xs.length - 8})}</li>` : ''}</ul>`;
  const abans = tot.filter(x => x.k < hui), ara = tot.filter(x => x.k === hui), np = perPassar().length;
  const nots = [...np ? [['bid', t('aBid', {a: np})]] : [], ...calCopia() ? [['copia', t('aCopia')]] : [], ...db.conveni.inici ? [] : [['usuari', t('configurar')]]];
  const mis = db.hist.filter(x => x.ts > db.vist), fets = total(), obj = db.conveni.hores * 60;
  const y = mes.getFullYear(), m = mes.getMonth(), off = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
  let cel = '';
  for (let i = 0; i < 42; i++) {
    const n = i - off + 1; if (n < 1 || n > nd) { cel += '<span></span>'; continue; }
    const k = iso(new Date(y, m, n)), r = db.dies[k], inf = infPendents(ps).some(p => p.a === k), tard = falta(k) || inf;
    const c = tard ? 'g-pend g-tard' : r ? 'g-' + r.tipus : toca(k) ? 'g-pend' : '', et = tard ? 'gTard' : r ? {act: 'gFet', aus: 'gAus', med: 'gMed', baixa: 'gBaixa', fest: 'gFest'}[r.tipus] : toca(k) ? 'gPend' : '';
    cel += `<button class="${c}${k === hui ? ' hui' : ''}${k === diaSel ? ' sel' : ''}" data-sel="${k}" aria-pressed="${k === diaSel}" aria-label="${esc(dLlarga(k) + (et ? ', ' + t(et) : ''))}">${n}</button>`;
  }
  const d = db.dies[diaSel], pi = ps.find(p => p.a === diaSel && (p.a <= hui || db.informes[p.n])), fora = (db.conveni.inici && diaSel < db.conveni.inici) || (db.conveni.fi && diaSel > db.conveni.fi), fut = diaSel > hui;
  const llarg = k => { const s = aData(k).toLocaleDateString(loc(), {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}); return esc(s[0].toUpperCase() + s.slice(1)); };
  return {tit: t('agenda'), marca: true, html: `${mal()}<div class="data">${llarg(hui)}</div><div class="tauler"><div>
    <section class="tg"><h2>${t('tasques')}</h2><div class="cos"><details open><summary>${t('tPend')} <b>${abans.length}</b></summary>${llista(abans)}</details><details${ara.length ? ' open' : ''}><summary>${t('tAvui')} <b>${ara.length}</b></summary>${llista(ara)}</details></div>
      <footer><button class="bl" data-a="llista" data-i="0">${t('tasques')}</button>${!db.dies[hui] && !fora && (!db.conveni.inici || toca(hui)) ? `<button class="bl" data-a="regAvui">${t('regAvui')}</button>` : ''}</footer></section>
    <section class="tg"><h2>${t('notif')} <b>${nots.length}</b><span class="sep"></span>${t('missatges')} <b>${mis.length}</b>${mis.length ? ` <button class="gris" data-a="neteja">${t('netejar')}</button>` : ''}</h2><div class="cos"><ul class="blau">${nots.map(([h, s]) => `<li><a href="#${h}"><strong>${esc(s)}</strong></a></li>`).join('')}${mis.slice(0, 4).map(x => `<li>${dCurta(iso(new Date(x.ts)))}: <strong>${t(x.t)}${esDia(x.ref) ? ' · ' + dCurta(x.ref) : x.t === 'h_inc' ? ' · ' + t(x.ref) : ''}</strong></li>`).join('')}${nots.length + mis.length ? '' : `<li>${t('capNot')}</li>`}</ul></div>
      <footer><button class="bl" data-a="llista" data-i="0">${t('notif')}</button><button class="bl" data-a="llista" data-i="1">${t('missatges')}</button></footer></section></div>
    <div><section class="tg"><h2>${t('calendari')}</h2><div class="cos"><div class="cw"><div class="cm"><button data-mes="-12" aria-label="${t('anyAnt')}">◀◀</button><button data-mes="-1" aria-label="${t('mesAnt')}">◀</button><strong>${esc(mes.toLocaleDateString(loc(), {month: 'long'}))} ${y}</strong><button data-mes="1" aria-label="${t('mesSeg')}">▶</button><button data-mes="12" aria-label="${t('anySeg')}">▶▶</button></div>
      <div class="cd">${[...Array(7)].map((_, i) => `<i>${esc(new Date(2024, 0, 1 + i).toLocaleDateString(loc(), {weekday: 'short'}).replace('.', ''))}</i>`).join('')}${cel}</div></div>
      <div class="lle">${[['act', 'gFet'], ['baixa', 'gBaixa'], ['fest', 'gFest'], ['pend', 'gPend'], ['pend g-tard', 'gTard'], ['med', 'gMed'], ['aus', 'gAus']].map(([c, n]) => `<span><i class="g-${c}"></i>${t(n)}</span>`).join('')}</div>
      <div class="ds"><h3>${llarg(diaSel)} <b>${(d ? 1 : 0) + (pi ? 1 : 0)}</b></h3><div>${d ? `<p>${detall(d).map(esc).join('<br>')}</p>` : `<p>${fora || !toca(diaSel) ? t('senseTasca') : fut ? t('encara') : t('lFalta').replace(/^./, c => c.toUpperCase())}</p>`}<div class="fila">${d || (!fut && !fora) ? `<button class="bl" data-ves="dia/${diaSel}">${d ? t('obrir') : t('omplirDia')}</button>` : ''}${pi ? `<button class="bl" data-ves="informe/${pi.n}">${t('informe')}</button>` : ''}${!d && !fora ? `<button class="gris" data-a="festiu">${t('marcaFest')}</button>` : ''}</div></div></div>
      <div class="hores"><span>${t('hFetes')}: ${t('deHores', {a: hm(fets), b: hm(obj)})}</span><span>${fets >= obj ? t('fetes') : t('queden', {a: hm(obj - fets)})}</span></div><progress max="${obj}" value="${Math.min(fets, obj)}" aria-label="${t('horesTot')}"></progress></div></section></div></div>`};
}

const V = {
  agenda() {
    if (ampla.matches) return tauler();
    const y = mes.getFullYear(), m = mes.getMonth(), off = (new Date(y, m, 1).getDay() + 6) % 7, n = 42;
    const ps = periodes(), fets = total(), obj = db.conveni.hores * 60, hui = avui();
    const cap = [...Array(7)].map((_, i) => `<i>${esc(new Date(2024, 0, 1 + i).toLocaleDateString(loc(), {weekday: 'short'}).replace('.', ''))}.</i>`).join('');
    let cel = '';
    for (let i = 0; i < n; i++) {
      const d = new Date(y, m, 1 - off + i), k = iso(d), r = db.dies[k], inf = ps.find(p => p.a === k), ch = [], et = [dLlarga(k)];
      const posa = (c, s, l) => { ch.push(`<span class="chip ${c}">${s}</span>`); et.push(l); };
      if (r) r.tipus === 'act' ? posa('act', t('dia'), `${t('lAct')}, ${hm(minuts(r))}`) : ABS.includes(r.tipus) ? posa(r.tipus, r.tipus === 'baixa' ? t('tBaixa') : t('lAus').replace(/^./, c => c.toUpperCase()), t(NOM[r.tipus])) : posa('fest', t('tFest').split(' ')[0], t('lFest'));
      if (db.esb[k]) posa('esb', t('cEsb'), t('lEsb')); else if (falta(k)) posa('falta', t('cFalta'), t('lFalta'));
      if (inf) db.informes[inf.n] ? posa('inf', t('informe'), t('lInf')) : k <= hui && posa('falta', t('informe'), t('lInfFalta'));
      cel += `<button class="dia${d.getMonth() !== m ? ' fora' : ''}${k === hui ? ' avui' : ''}" data-dia="${k}" aria-label="${esc(et.join(', '))}"${k === hui ? ' aria-current="date"' : ''}><span>${d.getDate()}</span>${ch.join('')}</button>`;
    }
    return {tit: t('agenda'), marca: true, html: `${mal()}
      <div class="mes"><button data-mes="-1" aria-label="${t('mesAnt')}">${fletxa}</button><strong>${esc(mes.toLocaleDateString(loc(), {month: 'long'}))} ${y}</strong><button class="seg" data-mes="1" aria-label="${t('mesSeg')}">${fletxa}</button></div>
      <div class="cal">${cap}${cel}</div>${!db.dies[hui] && (!db.conveni.inici || toca(hui)) ? `<button class="bt reg" data-a="regAvui">${t('regAvui')}</button>` : ''}${db.conveni.inici ? '' : `<div class="avis"><p>${t('comenca')}</p><button class="b2" data-a="configura">${t('configurar')}</button></div>`}
      <div class="hores"><span>${t('deHores', {a: hm(fets), b: hm(obj)})}</span><span>${fets >= obj ? t('fetes') : t('queden', {a: hm(obj - fets)})}</span></div><progress max="${obj}" value="${Math.min(fets, obj)}" aria-label="${t('horesTot')}"></progress><p class="mu">${t('llegenda')}</p>${y === new Date().getFullYear() && m === new Date().getMonth() ? '' : `<button class="b2" data-a="avui">${t('anarAvui')}</button>`}`};
  },
  dia(k) {
    if (!esDia(k)) return V.agenda();
    const c = db.conveni, base = {tit: t('dia'), sub: dLlarga(k), torna: 'agenda'};
    if (!db.dies[k] && k > avui()) return {...base, html: `<p>${t('eFutur', {a: dLlarga(k)})}</p>`};
    if (!db.dies[k] && ((c.inici && k < c.inici) || (c.fi && k > c.fi))) return {...base, html: `<p>${t('eFora', {a: c.inici ? dCurta(c.inici) : '…', b: c.fi ? dCurta(c.fi) : '…'})}</p><a class="b2" href="#usuari">${t('estada')}</a>`};
    const e = db.esb[k], d = e || db.dies[k] || netDia({}), acts = db.pla.filter(a => !a.sn && (!a.off || d.act[a.id])), sns = db.pla.filter(a => a.sn && (!a.off || d.sn.includes(a.id)));
    const ids = acts.length ? acts.map(a => a.id) : []; if (!acts.length || d.act._) ids.push('_');
    return {...base, html: `<form id="f-dia" data-k="${k}" novalidate>${db.dies[k]?.bid ? `<div class="avis">${t('bidCanvi')}</div>` : ''}
      <div data-si="act"><div class="tot"><h2>${t('hores')}</h2><span id="suma"></span></div>
      ${ids.map(id => id === '_' ? `<label for="_">${t('horesFetes')}</label>${selMin('_', d.act._)}` : `<div class="codi"><b>${id}.</b><label for="${id}">${esc(nomAct(id))}</label>${selMin(id, d.act[id])}</div>`).join('')}
      ${sns.map(a => `<fieldset class="sn"><legend>${a.id}. ${esc(a.text)}</legend><div class="ops">${[['1', 'siP'], ['', 'noP']].map(([v, l]) => `<label class="op"><input type="radio" name="sn_${a.id}" value="${v}"${d.sn.includes(a.id) === !!v ? ' checked' : ''}>${t(l)}</label>`).join('')}</div></fieldset>`).join('')}
      <label for="mode">${t('modalitat')}</label><select id="mode" name="mode">${opc('pres', d.mode, t('pres'))}${opc('tele', d.mode, t('tele'))}</select></div>
      <h2>${t('absencies')}</h2><label for="tipus">${t('totalA')}</label><select id="tipus" name="tipus">${opc('act', d.tipus, t('tria'))}${['med', 'baixa', 'fest', 'aus'].map(x => opc(x, d.tipus, t(NOM[x]))).join('')}</select>
      <div data-si="act"><label for="parcial">${t('parcialA')}</label>${selMin('parcial', d.parcial)}</div>
      <div data-si="motiu"><label for="motiu">${t('motiu')}</label><input id="motiu" name="motiu" maxlength="5000" value="${esc(d.motiu)}"></div>
      <h2><label for="obs">${t('obs')}</label></h2><textarea id="obs" name="obs" maxlength="5000" placeholder="${t('escriu')}">${esc(d.obs)}</textarea>
      <p class="estat" id="estat">${e ? t('esbPend') : db.dies[k]?.ts ? t('diaDesat', {a: dHora(db.dies[k].ts)}) : t('autosave')}</p><p class="err" id="err" role="alert"></p>
      <button class="bt">${t('completar')}</button><div class="fila"><button type="button" class="b2" data-a="copiaDia">${t('copiarAnt')}</button>${db.dies[k] || e ? `<button type="button" class="b2 perill" data-a="esborra" data-k="${k}">${t('esborrar')}</button>` : ''}</div></form>`};
  },
  informe(n) {
    const p = periodes().find(x => x.n === Number(n)), g = db.informes[n], base = {tit: t('informe'), torna: 'agenda'};
    if (!p && !g) return {...base, html: `<p>${t('eNoInf')}</p>`};
    const de = g?.de || p.de, a = g?.a || p.a, c = db.conveni, d = db.esb['i' + n] || g || netInf({}), sum = {};
    for (const k in db.dies) if (k >= de && k <= a && db.dies[k].tipus === 'act') for (const [id, m] of Object.entries(db.dies[k].act)) sum[id] = (sum[id] || 0) + m;
    if (!Object.keys(sum).length) sum._ = 0;
    const fal = g ? [] : diesPendents().filter(k => k >= de && k <= a);
    return {...base, sub: dLlarga(a), html: `<dl><dt>${t('periode')}:</dt><dd>${dLlarga(de)} / ${dLlarga(a)}</dd><dt>${t('alumne')}:</dt><dd>${esc(c.alumne || t('sense'))}</dd><dt>${t('centre')}:</dt><dd>${esc(c.centre || t('sense'))}</dd></dl>
      ${a > avui() && !g ? `<p>${t('eFutur', {a: dLlarga(a)})}</p>` : fal.length ? `<div class="avis mal"><p>${t('eDiesInf', {a: fal.length})}</p><a class="b2" href="#dia/${fal[0]}">${t('omplir', {a: dCurta(fal[0])})}</a></div>` : `
      <form id="f-inf" data-n="${n}" data-de="${de}" data-fi="${a}" novalidate>${Object.keys(sum).sort().map(id => `<h2>${id === '_' ? t('hores') : esc(nomAct(id))}</h2><div class="dreta">${hm(sum[id])}</div><div class="lab">${t('alumne')}:</div><select name="${id}" aria-label="${t('valora')}: ${esc(nomAct(id))}">${opc('', d.val[id] ?? '', t('tria'))}${[0, 1, 2, 3].map(v => opc(v, d.val[id] ?? '', t('v' + v))).join('')}</select>`).join('')}
      <label class="cursiva" for="obs">${t('obsInf')}</label><textarea id="obs" name="obs" maxlength="5000" placeholder="${t('escriu')}">${esc(d.obs)}</textarea><p class="estat" id="estat">${db.esb['i' + n] ? t('esbPend') : g?.ts ? t('diaDesat', {a: dHora(g.ts)}) : t('autosave')}</p><p class="err" id="err" role="alert"></p>
      <button class="bt">${t('completar')}</button>${g || db.esb['i' + n] ? `<div class="fila"><button type="button" class="b2 perill" data-a="esborra" data-k="i${n}">${t('esborrarInf')}</button></div>` : ''}</form>`}`};
  },
  avisos() {
    let h = '';
    if (pest.avisos) h = db.hist.map(x => `<li class="mis">${missatge(t(x.t), dCurta(iso(new Date(x.ts))), esDia(x.ref) ? dLlarga(x.ref) : x.t === 'h_inc' ? t(x.ref) : x.ref, dHora(x.ts))}</li>`).join('') || `<li>${t('capHist')}</li>`;
    else {
      const dp = diesPendents(), nb = perPassar().length;
      h += Object.keys(db.esb).sort().map(k => nou(k[0] === 'i' ? 'informe/' + k.slice(1) : 'dia/' + k, t('aEsb'), k[0] === 'i' ? '' : dCurta(k), k[0] === 'i' ? t('informe') : `${t('dia')}: ${dLlarga(k)}`, t('mEsb'))).join('');
      h += infPendents(periodes()).map(p => nou('informe/' + p.n, t('avisDe'), dCurta(p.a), `${t('informe')}: ${dCurta(p.de)} – ${dCurta(p.a)}`, t('mInf'))).join('');
      h += dp.filter(k => !db.esb[k]).slice(-10).reverse().map(k => nou('dia/' + k, t('avisDe'), dCurta(k), `${t('dia')}: ${dLlarga(k)}`, t('mDia'))).join('');
      if (dp.length > 10) h += `<li><small>${t('mesDies', {a: dp.length - 10})}</small></li>`;
      if (nb) h += nou('bid', 'BID', '', t('aBid', {a: nb}), t('aBid2'));
      if (calCopia()) h += nou('copia', t('copia'), '', t('aCopia'), t('aCopia2'));
      h = h || `<li>${t('capAvis')}</li>`;
    }
    return {tit: t('avisos'), html: `${mal()}${tabs('avisos', ['pendents', 'historial'])}<ul class="ll">${h}</ul>`};
  },
  usuari() {
    const c = db.conveni, i = pest.usuari;
    const cos = i === 0 ? `${camp('alumne', c.alumne, 'text', 'autocomplete="name"').replace(`>${t('alumne')}<`, `>${t('nom')}<`)}<label for="lang">${t('idioma')}</label><select id="lang" name="lang">${IDIOMES.map(i => opc(i[0], lang(), i[1])).join('')}</select><p class="mu">${t('senseCompte')}</p>`
      : i === 1 ? `${camp('empresa', c.empresa)}${camp('tutorE', c.tutorE)}<div class="dos"><div>${camp('inici', c.inici, 'date')}</div><div>${camp('fi', c.fi, 'date')}</div><div>${camp('hores', c.hores, 'number', 'min="1" inputmode="numeric"').replace(`>${t('hores')}<`, `>${t('horesTot')}<`)}</div><div>${camp('horesDia', c.horesDia, 'number', 'min="1" max="12" step="0.25" inputmode="decimal"')}</div></div>
        <fieldset><legend>${t('diesSet')}</legend><div class="ops">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="op"><input type="checkbox" name="dies" value="${d}"${c.dies.includes(d) ? ' checked' : ''}>${esc(new Date(2024, 0, d || 7).toLocaleDateString(loc(), {weekday: 'short'}))}</label>`).join('')}</div></fieldset>`
      : `${camp('numDos', c.dossier)}${camp('centre', c.centre)}${camp('tutorC', c.tutorC)}${camp('correu', c.correu, 'email', 'autocapitalize="none"')}`;
    return {tit: t('usuari'), html: `${tabs('usuari', ['usuari', 'personal', 'centreD'])}<form id="f-usu" novalidate>${cos}<p class="err" id="err" role="alert"></p><button class="bt">${t('desar')}</button></form>`};
  },
  menu: () => ({tit: t('menu'), html: menuLlista('menu') + triaIdioma()}),
  pla: () => ({tit: t('pla'), torna: 'menu', html: `<p>${t('plaTxt')}</p><form id="f-pla" novalidate><div id="acts">${db.pla.filter(a => !a.off).map(a => filaPla(a.id, a.text, a.sn)).join('')}</div><div class="fila"><button type="button" class="b2" data-a="afegir">${t('afegir')}</button></div><button class="bt">${t('desar')}</button></form>`}),
  bid() {
    const ps = perPassar(), fets = [...Object.keys(db.dies).filter(k => db.dies[k].bid).sort().reverse(), ...Object.keys(db.informes).filter(n => db.informes[n].bid).map(n => 'i' + n)];
    return {tit: t('bid'), torna: 'menu', html: `<p>${t('bidTxt')}</p><a class="b2" href="${BID}" target="_blank" rel="noopener noreferrer">${t('bidObrir')}</a>
      <ul class="ll">${ps.map(x => `<li><b>${esc(x.tit)}</b><small>${esc(x.text.split('\n').slice(1).join(' · '))}</small><div class="fila"><button class="b2" data-a="copiaTxt" data-k="${x.k}">${t('copiar')}</button><button class="b2" data-a="bid" data-k="${x.k}">${t('jaBid')}</button></div></li>`).join('') || `<li>${t('bidCap')}</li>`}</ul>
      ${fets.length ? `<details><summary>${t('bidPassats', {a: fets.length})}</summary><ul class="ll">${fets.map(k => `<li><b>${k[0] === 'i' ? t('informe') + ' · ' + dCurta(db.informes[k.slice(1)].a) : dLlarga(k)}</b><div class="fila"><button class="b2" data-a="nobid" data-k="${k}">${t('desfer')}</button></div></li>`).join('')}</ul></details>` : ''}`};
  },
  inc: () => ({tit: t('inc'), torna: 'menu', html: `<p>${t('incTxt')}</p><form id="f-inc" novalidate><label for="que">${t('incQue')}</label><select id="que" name="que">${[0, 1, 2, 3, 4].map(i => opc('i' + i, '', t('i' + i))).join('')}</select><label for="det">${t('incDet')}</label><textarea id="det" name="det" maxlength="1000" placeholder="${t('escriu')}"></textarea><button class="bt">${t('incAnotar')}</button></form>
    <ul class="ll">${db.inc.map((x, i) => `<li><b>${t(x.que)}</b><small>${dHora(x.ts)}${x.det ? ' · ' + esc(x.det) : ''}</small><div class="fila"><a class="b2" href="${esc(correu(x))}">${t('enviar')}</a><button class="b2" data-a="copiaInc" data-i="${i}">${t('copiar')}</button></div></li>`).join('') || `<li>${t('incCap')}</li>`}</ul>`}),
  dossier() {
    const c = db.conveni, ks = Object.keys(db.dies).sort();
    return {tit: t('dossier'), torna: 'menu', html: `<div class="fila no-print"><button class="b2" data-a="imprimeix">${t('imprimir')}</button><button class="b2" data-a="csv">${t('csv')}</button></div>
      <p>${[['alumne', c.alumne], ['centre', c.centre], ['tutorC', c.tutorC], ['empresa', c.empresa], ['tutorE', c.tutorE]].map(([k, v]) => `${t(k)}: ${esc(v || t('sense'))}`).join('<br>')}<br><b>${t('deHores', {a: hm(total()), b: hm(c.hores * 60)})}</b></p>
      ${ks.length ? `<div class="tw"><table><thead><tr><th>${t('data')}</th><th>${t('hores')}</th><th>${t('detall')}</th></tr></thead><tbody>${ks.map(k => `<tr><td>${dCurta(k)}</td><td>${hm(minuts(db.dies[k]))}</td><td>${db.dies[k].tipus === 'act' ? t(db.dies[k].mode) + '<br>' : ''}${detall(db.dies[k]).map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div>` : `<p>${t('buit')}</p>`}
      ${Object.keys(db.informes).length || db.antics.length ? `<h2>${t('informes')}</h2>` : ''}${Object.keys(db.informes).map(n => `<p>${textInf(n).split('\n').map(esc).join('<br>')}</p>`).join('')}${db.antics.map(a => `<p>${esc(a.periode)} · ${esc(a.nota)}<br>${esc(a.text)}</p>`).join('')}<p class="mu">${t('noOficial')}</p>`};
  },
  copia: () => ({tit: t('copia'), torna: 'menu', html: `<p>${t('copiaTxt')}</p>${db.exportat ? `<p class="mu">${t('ultCopia', {a: dCurta(db.exportat)})}</p>` : ''}${malmes ? '' : `<button class="bt" data-a="exporta">${t('exportar')}</button>`}<label for="imp">${t('importar')}</label><input type="file" id="imp" accept=".json,application/json"><h2>${t('autos')}</h2><p class="mu">${t('autosTxt')}</p>
    <ul class="ll">${copies().map((x, i) => `<li><b>${dLlarga(x.d)}</b><small>${t('diesReg', {a: Object.keys(obj(x.db.dies)).length})}</small><div class="fila"><button class="b2" data-a="recupera" data-i="${i}">${t('recuperar')}</button></div></li>`).join('') || `<li>${t('autosCap')}</li>`}</ul>`}),
  ajuda: () => ({tit: t('ajuda'), torna: 'menu', html: [1, 2, 3, 4].map(i => `<h2>${t('q' + i)}</h2><p>${t('r' + i)}</p>`).join('')})
};
const filaPla = (id, text, sn) => `<div class="pla"><b>${id}.</b><input name="${id}" maxlength="500" value="${esc(text)}" aria-label="${id}"><select name="t_${id}" aria-label="${t('comOmple')}: ${id}">${opc('', sn ? '1' : '', t('hores'))}${opc('1', sn ? '1' : '', t('sn'))}</select><button type="button" data-a="treu" aria-label="${esc(t('treure', {a: id}))}">×</button></div>`;
function calCopia() {
  if (!Object.keys(db.dies).length) return false;
  return !db.exportat ? Object.keys(db.dies).length >= 5 : mes1(db.exportat, 14) <= avui();
}
const msgInc = x => t('incMsg', {a: dHora(x.ts), b: t(x.que).toLowerCase(), c: x.det ? ` (${x.det})` : '', d: perPassar().map(p => p.tit).join(', ') || t('cap'), e: db.conveni.alumne});
const correu = x => `mailto:${encodeURIComponent(db.conveni.correu)}?subject=${encodeURIComponent(t('incAss'))}&body=${encodeURIComponent(msgInc(x))}`;

const ruta = () => { const [v, p] = location.hash.slice(1).split('/'); return Object.hasOwn(V, v) ? [v, p] : ['agenda']; };
function pinta(amunt) {
  const [v, p] = ruta(), x = V[v](p), sec = {avisos: 'avisos', usuari: 'usuari'}[v] || (x.torna === 'menu' || v === 'menu' ? 'menu' : 'agenda');
  const na = Object.keys(db.esb).length + infPendents(periodes()).length + diesPendents().filter(k => !db.esb[k]).length;
  document.documentElement.lang = lang(); document.title = `${x.tit} · PracticaYa, ${t('lema').toLowerCase().replace('sbid', 'sBid')}`;
  $('#lat').innerHTML = `<div class="qui"><span>${t('alumnat')}</span><a href="#usuari">${svg(ico.usuari)}${esc(db.conveni.alumne || t('usuari'))}</a></div>${menuLlista(v === 'dia' || v === 'informe' ? 'agenda' : v)}${triaIdioma()}`;
  $('#cap').innerHTML = `<button class="ham" data-a="lateral" aria-label="${t('amaga')}" aria-expanded="${!document.body.classList.contains('tancat')}">${svg('<path d="M4 5h16M4 10h10M4 15h16M4 20h10"/>')}</button><span class="molla">${t('inici0')} /</span>${x.torna ? `<button class="back" data-a="torna" data-h="${x.torna}" aria-label="${t('tornar')}">${fletxa}</button>` : ''}<div><h1>${x.tit}</h1>${x.sub ? `<p>${esc(x.sub)}</p>` : ''}</div><span class="net">${x.marca ? `<span>${t('noOf')}</span>` : ''}<span id="net">${navigator.onLine ? '' : t('offline')}</span></span>`;
  $('#view').innerHTML = x.html;
  $('#nav').innerHTML = ['agenda', 'avisos', 'usuari', 'menu'].map(k => `<a href="#${k}"${k === sec ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>${t(k)}${k === 'avisos' && na ? `<b>${na > 99 ? '99+' : na}</b>` : ''}</a>`).join('');
  if (amunt) $('#view').scrollTop = 0;
  if ($('#f-dia')) ajusta();
}
const ves = h => { if (location.hash === '#' + h) pinta(true); else location.hash = h; };
function digues(s, dolent) {
  const m = $('#msg'); clearTimeout(temps); m.textContent = s; m.className = dolent ? 'mal' : '';
  temps = setTimeout(() => { m.textContent = ''; }, dolent ? 9000 : 3500);
}
function dialeg(html) { const d = $('#dlg'); d.innerHTML = html; d.showModal(); return d; }
const pregunta = (s, si) => new Promise(ok => {
  const d = dialeg(`<p id="dlg-t">${esc(s)}</p><div class="fila"><button class="b2" value="0">${t('cancel')}</button><button class="b2 perill" value="1">${esc(si)}</button></div>`);
  d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
  d.onclose = () => { d.onclick = d.onclose = null; ok(d.returnValue === '1'); d.returnValue = ''; };
});

/* ---------- Formularis ---------- */
function llegeixDia(f) {
  const v = new FormData(f), act = {};
  for (const [k, x] of v) if (ID.test(k) && Number(x)) act[k] = Number(x);
  return netDia({tipus: v.get('tipus'), sn: [...v].filter(([k, x]) => k.startsWith('sn_') && x).map(([k]) => k.slice(3)), act, parcial: v.get('parcial'), motiu: v.get('motiu'), mode: v.get('mode'), obs: v.get('obs')});
}
function llegeixInf(f) {
  const v = new FormData(f), val = {};
  for (const [k, x] of v) if (ID.test(k) && x !== '') val[k] = x;
  return netInf({de: f.dataset.de, a: f.dataset.fi, val, obs: v.get('obs')});
}
function ajusta() {
  const f = $('#f-dia'), d = llegeixDia(f);
  for (const x of f.querySelectorAll('[data-si=act]')) x.inert = d.tipus !== 'act';
  $('[data-si=motiu]', f).hidden = !(ABS.includes(d.tipus) || (d.tipus === 'act' && d.parcial));
  $('#suma').textContent = t('deHores', {a: hm(minuts(d)), b: hm(db.conveni.horesDia * 60)});
}
function error(s, el) { $('#err').textContent = s; if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } else $('#err').scrollIntoView({block: 'center'}); }

document.addEventListener('input', e => {
  const f = e.target.form; if (!f || !['f-dia', 'f-inf'].includes(f.id)) return;
  e.target.removeAttribute('aria-invalid'); $('#err').textContent = '';
  if (f.id === 'f-dia') { ajusta(); db.esb[f.dataset.k] = llegeixDia(f); } else db.esb['i' + f.dataset.n] = llegeixInf(f);
  if (desa()) $('#estat').textContent = t('esbDesat', {a: new Date().toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit'})});
});

document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = new FormData(f);
  if (f.id === 'f-dia') {
    const d = llegeixDia(f), k = f.dataset.k, mx = db.conveni.horesDia * 60;
    if (d.tipus === 'act') {
      if (!minuts(d)) return error(t('eHores'), $('[data-si=act] select', f));
      if (minuts(d) + d.parcial > mx) return error(t('eMax', {a: hm(minuts(d) + d.parcial), b: hm(mx)}));
      if (!d.parcial) d.motiu = '';
    } else { d.act = {}; d.sn = []; d.parcial = 0; if (d.tipus === 'fest') d.motiu = ''; }
    if ((ABS.includes(d.tipus) || d.parcial) && !d.motiu.trim()) return error(t('eMotiu'), $('#motiu'));
    d.ts = Date.now();
    if (canvia(() => { db.dies[k] = d; delete db.esb[k]; nota('h_dia', k); }, t('okDia'))) ves('agenda');
  } else if (f.id === 'f-inf') {
    const d = llegeixInf(f), n = f.dataset.n, buida = [...f.querySelectorAll('select')].find(s => !s.value);
    if (buida) return error(t('eVal'), buida);
    d.ts = Date.now();
    if (canvia(() => { db.informes[n] = d; delete db.esb['i' + n]; nota('h_inf', `${d.de} – ${d.a}`); }, t('okInf'))) ves('agenda');
  } else if (f.id === 'f-usu') {
    const c = {}; for (const k of ['alumne', 'empresa', 'tutorE', 'inici', 'fi', 'centre', 'tutorC', 'correu']) if (v.has(k)) c[k] = v.get(k).trim();
    if (v.has('numDos')) c.dossier = v.get('numDos').trim();
    if (v.has('hores')) {
      c.hores = Number(v.get('hores')); c.horesDia = Number(v.get('horesDia')); c.dies = v.getAll('dies').map(Number);
      if (c.inici && c.fi && c.fi < c.inici) return error(t('eDates'), $('#fi'));
      if (!(c.hores > 0 && c.hores <= 5000 && c.horesDia >= 1 && c.horesDia <= 12)) return error(t('eNum'), $('#hores'));
      if (!c.dies.length) delete c.dies;
    }
    if (canvia(() => { Object.assign(db.conveni, c); if (v.has('lang')) db.lang = v.get('lang'); })) { pinta(); digues(t('okDesat')); }
  } else if (f.id === 'f-pla') {
    const nous = [...v].filter(([k, x]) => ID.test(k) && x.trim()).map(([id, x]) => ({id, text: x.trim(), off: false, sn: !!v.get('t_' + id)})), usats = new Set();
    for (const d of [...Object.values(db.dies), ...Object.values(db.esb)]) for (const id of [...Object.keys(d.act || {}), ...(d.sn || [])]) usats.add(id);
    const fora = db.pla.filter(a => usats.has(a.id) && !nous.some(x => x.id === a.id)).map(a => ({...a, off: true}));
    if (canvia(() => { db.pla = [...nous, ...fora]; }, t('okDesat'))) ves('menu');
  } else if (f.id === 'f-inc') {
    if (canvia(() => { db.inc.unshift({ts: Date.now(), que: v.get('que'), det: v.get('det').trim()}); nota('h_inc', v.get('que')); }, t('incOk'))) pinta();
  }
});

/* ---------- Accions ---------- */
function baixa(nom, s, tip) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type: tip})); a.download = nom;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function alPorta(s) { try { await navigator.clipboard.writeText(s); digues(t('copiatP')); } catch (e) { dialeg(`<h2 id="dlg-t">${t('copiar')}</h2><textarea readonly>${esc(s)}</textarea><p class="mu">${t('eCopiar')}</p><form method="dialog"><button class="bt">${t('tancar')}</button></form>`); } }
async function substitueix(x) {
  let nou; try { nou = llegeix(x); } catch (e) { return digues(t('eFitxer'), true); }
  if (!await pregunta(t('cRec', {a: Object.keys(nou.dies).length}), t('siRec'))) return;
  const eraMal = malmes, abans = db;
  // Guarda el que hi havia, encara que estigui malmès, abans de substituir-ho.
  try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(KEY + '-abans', raw); } catch (e) { /* sense espai: es continua */ }
  malmes = false; db = nou; nota('h_imp', avui());
  if (desa()) { digues(t('okRec')); ves('agenda'); } else { malmes = eraMal; db = abans; }
}
const marca = (k, si) => { const r = k[0] === 'i' ? db.informes[k.slice(1)] : db.dies[k]; if (r && canvia(() => { r.bid = si; if (si) nota('h_bid', k[0] === 'i' ? `${r.de} – ${r.a}` : k); })) pinta(); };
const A = {
  lateral: b => b.setAttribute('aria-expanded', String(!document.body.classList.toggle('tancat'))),
  llista: b => { pest.avisos = Number(b.dataset.i); ves('avisos'); },
  neteja: () => { if (canvia(() => { db.vist = Date.now(); })) pinta(); },
  festiu: () => { const k = diaSel; if (canvia(() => { db.dies[k] = {...netDia({tipus: 'fest'}), ts: Date.now()}; delete db.esb[k]; nota('h_dia', k); }, t('okFest'))) pinta(); },
  regAvui: () => ves('dia/' + avui()), torna: b => ves(b.dataset.h), avui: () => { mes = new Date(); pinta(); }, configura: () => { pest.usuari = 1; ves('usuari'); },
  copiaDia() {
    const k = $('#f-dia').dataset.k, ant = Object.keys(db.dies).filter(x => x < k && db.dies[x].tipus === 'act').sort().pop();
    if (!ant) return digues(t('eCapAnt'), true);
    if (canvia(() => { db.esb[k] = {...structuredClone(db.dies[ant]), bid: false, ts: 0}; }, t('okCopia'))) pinta();
  },
  async esborra(b) {
    const k = b.dataset.k; if (!await pregunta(t('cEsborrar'), t('si'))) return;
    if (canvia(() => { if (k[0] === 'i') delete db.informes[k.slice(1)]; else delete db.dies[k]; delete db.esb[k]; nota('h_esb', k[0] === 'i' ? t('informe') : k); }, t('okEsb'))) ves('agenda');
  },
  afegir() {
    const usats = [...db.pla.map(a => a.id), ...[...document.querySelectorAll('#acts input')].map(i => i.name)].map(s => Number(s.slice(1))), id = 'C' + (Math.max(0, ...usats) + 1);
    $('#acts').insertAdjacentHTML('beforeend', filaPla(id, '')); $('#acts').lastElementChild.querySelector('input').focus();
  },
  treu: b => b.closest('.pla').remove(),
  bid: b => marca(b.dataset.k, true), nobid: b => marca(b.dataset.k, false),
  copiaTxt: b => alPorta(b.dataset.k[0] === 'i' ? textInf(b.dataset.k.slice(1)) : textDia(b.dataset.k)), copiaInc: b => alPorta(msgInc(db.inc[b.dataset.i])),
  imprimeix: () => print(),
  csv() {
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const fs = Object.keys(db.dies).sort().map(k => { const d = db.dies[k]; return [k, t(NOM[d.tipus]), String(minuts(d) / 60).replace('.', ','), d.tipus === 'act' ? t(d.mode) : '', detall(d).join(' | '), d.bid ? t('jaBid') : '']; });
    baixa('practiques.csv', '\ufeff' + [[t('data'), t('tipus'), t('hores'), t('modalitat'), t('detall'), 'BID'], ...fs].map(r => r.map(q).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  },
  exporta() { if (canvia(() => { db.exportat = avui(); })) { baixa(`practicaya-${avui()}.json`, JSON.stringify(db, null, 2), 'application/json'); pinta(); } },
  recupera: b => substitueix(copies()[b.dataset.i]?.db)
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a) A[d.a](b);
  else if (d.mes) { mes = new Date(mes.getFullYear(), mes.getMonth() + Number(d.mes), 1); pinta(); $(`[data-mes="${d.mes}"]`).focus(); }
  else if (d.pest) { pest[d.pest] = Number(d.i); pinta(); $(`[data-i="${d.i}"]`).focus(); }
  else if (d.ves) { if ($('#dlg').open) $('#dlg').close(); ves(d.ves); }
  else if (d.lang) { if (canvia(() => { db.lang = d.lang; })) { pinta(); digues(t('okDesat')); const x = [...document.querySelectorAll(`[data-lang="${d.lang}"]`)].find(e => e.offsetParent); if (x) x.focus(); } }
  else if (d.sel) { diaSel = d.sel; pinta(); $(`[data-sel="${d.sel}"]`).focus(); }
  else if (d.dia) {
    const k = d.dia, p = periodes().find(x => x.a === k);
    if (!p || (k > avui() && !db.informes[p.n])) return ves('dia/' + k);
    const r = db.dies[k];
    dialeg(`<button class="x" data-a="tanca" aria-label="${t('tancar')}">×</button><div class="set">${esc(aData(k).toLocaleDateString(loc(), {weekday: 'long'}))}</div><h2 id="dlg-t">${esc(aData(k).toLocaleDateString(loc(), {day: 'numeric', month: 'long'}))}</h2><button class="chip ${r ? r.tipus : 'falta'}" data-ves="dia/${k}">${t('delDossier', {a: t('dia'), b: dCurta(k)})}</button><button class="chip ${db.informes[p.n] ? 'inf' : 'falta'}" data-ves="informe/${p.n}">${t('delDossier', {a: t('informe'), b: dCurta(k)})}</button>`);
  }
});
A.tanca = () => $('#dlg').close();
$('#dlg').addEventListener('click', e => { if (e.target === e.currentTarget) { e.currentTarget.returnValue = ''; e.currentTarget.close(); } });
document.addEventListener('change', async e => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  let x = null; try { x = JSON.parse(await e.target.files[0].text()); } catch (er) { /* es tracta com a fitxer no vàlid */ }
  e.target.value = ''; substitueix(x);
});
addEventListener('hashchange', () => { if ($('#dlg').open) $('#dlg').close(); pinta(true); $('#view').focus({preventScroll: true}); });
for (const ev of ['online', 'offline']) addEventListener(ev, () => { const n = $('#net'); if (n) n.textContent = navigator.onLine ? '' : t('offline'); });
// Una altra pestanya ha desat: es prenen les seves dades per no trepitjar-les.
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { db = net(JSON.parse(e.newValue)); malmes = false; if (!$('#view form')) pinta(); } catch (er) { /* es conserva el que hi ha en memòria */ } });
ampla.addEventListener('change', () => { if (!$('#view form')) pinta(); });
let diaObert = avui();
document.addEventListener('visibilitychange', () => { if (!document.hidden && diaObert !== avui()) { diaObert = avui(); if (!$('#view form')) pinta(); } });

pinta();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
