'use strict';
const KEY = 'practicaya-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const empty = () => ({acuerdo:{alumno:'',centro:'',empresa:'',tutor:'',inicio:'',fin:'',horas:515,plan:''}, dias:{}, borradores:{}, valoraciones:[]});

function valid(x){ return x && typeof x.acuerdo==='object' && x.acuerdo && typeof x.dias==='object' && x.dias && typeof x.borradores==='object' && Array.isArray(x.valoraciones); }

let db = empty(), loadError = '';
try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const x = JSON.parse(raw);
    if (valid(x)) db = x; else throw new Error('formato');
  }
} catch (e) {
  loadError = 'No pude leer tus datos guardados. No se sobrescriben: importa una copia.';
}

let tab = 'dias', sel = iso(new Date()), month = new Date();

function say(t, bad){ const m=$('#msg'); m.textContent=t; m.style.color=bad?'#dc2626':'#16a34a'; }
function save(ok){
  if (loadError) { say(loadError, true); return false; }
  try { localStorage.setItem(KEY, JSON.stringify(db)); if(ok) say(ok); return true; }
  catch (e) { say('Sin espacio o almacenamiento bloqueado. Exporta una copia.', true); return false; }
}
const total = () => Object.values(db.dias).reduce((a,d)=>a+(d.ausencia?0:Number(d.horas)||0),0);

const views = {
  dias(){
    const y=month.getFullYear(), m=month.getMonth(), first=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate();
    let cells = ['L','M','X','J','V','S','D'].map(d=>`<b>${d}</b>`).join('') + '<span></span>'.repeat(first);
    const today=iso(new Date()), a=db.acuerdo;
    for(let i=1;i<=n;i++){
      const k=iso(new Date(y,m,i)), d=db.dias[k], wd=new Date(y,m,i).getDay();
      const pend=!d && a.inicio && k>=a.inicio && k<=today && (!a.fin||k<=a.fin) && wd%6!==0;
      cells+=`<button data-day="${k}" class="${d?(d.ausencia?'aus':'ok'):pend?'pend':''} ${k===sel?'sel':''}">${i}</button>`;
    }
    const d = db.borradores[sel] || db.dias[sel] || {horas:4,modo:'Presencial',texto:'',ausencia:false};
    return `<div class="card"><b>${total()} de ${esc(a.horas)} h</b><progress max="${Number(a.horas)||1}" value="${total()}"></progress></div>
    <div class="card"><div class="row"><button data-m="-1">‹</button><b>${month.toLocaleDateString('es',{month:'long',year:'numeric'})}</b><button data-m="1">›</button></div>
    <div class="cal">${cells}</div><p class="mu">Verde: hecho. Naranja: ausencia. Borde rojo: pendiente.</p></div>
    <form class="card" id="f-dia"><b>${esc(sel)}</b> ${db.borradores[sel]?'<span class="mu">(borrador sin guardar)</span>':''}
    <label>Tipo</label><select name="ausencia"><option value="">Actividad</option><option value="1" ${d.ausencia?'selected':''}>Ausencia</option></select>
    <label>Horas</label><input name="horas" type="number" min="0" max="8" step="0.25" value="${esc(d.horas)}">
    <label>Modalidad</label><select name="modo">${['Presencial','Teletrabajo'].map(o=>`<option ${d.modo===o?'selected':''}>${o}</option>`).join('')}</select>
    <label>Actividad o motivo</label><textarea name="texto" rows="4">${esc(d.texto)}</textarea>
    <div class="row"><button class="p">Guardar</button><button type="button" id="copy">Copiar día anterior</button><button type="button" id="del">Borrar</button></div></form>`;
  },
  acuerdo(){
    const a=db.acuerdo, f=(k,l,t='text')=>`<label>${l}</label><input name="${k}" type="${t}" value="${esc(a[k])}">`;
    return `<form class="card" id="f-acu">${f('alumno','Alumno')}${f('centro','Centro')}${f('empresa','Empresa')}${f('tutor','Tutor de empresa')}${f('inicio','Inicio','date')}${f('fin','Fin','date')}${f('horas','Horas totales','number')}
    <label>Plan de actividades</label><textarea name="plan" rows="5">${esc(a.plan)}</textarea><div class="row"><button class="p">Guardar</button></div></form>`;
  },
  dossier(){
    const a=db.acuerdo, rows=Object.keys(db.dias).sort().map(k=>{const d=db.dias[k];return `<tr><td>${esc(k)}</td><td>${d.ausencia?'Ausencia':esc(d.horas)+' h'}</td><td>${d.ausencia?'':esc(d.modo)}</td><td>${esc(d.texto)}</td></tr>`}).join('');
    return `<div class="card"><h2>Dossier de prácticas</h2><p>${esc(a.alumno)} · ${esc(a.centro)}<br>${esc(a.empresa)} · Tutor: ${esc(a.tutor)}<br><b>${total()} de ${esc(a.horas)} h</b></p>
    <table><tr><th>Fecha</th><th>Horas</th><th>Modalidad</th><th>Detalle</th></tr>${rows}</table>
    <h3>Informes periódicos</h3>${db.valoraciones.map(v=>`<p><b>${esc(v.periodo)}</b> · ${esc(v.nota)}<br>${esc(v.texto)}</p>`).join('')}</div>
    <form class="card noprint" id="f-val"><label>Periodo</label><input name="periodo" placeholder="Enero 2027" required>
    <label>Valoración</label><select name="nota"><option>Excelente</option><option>Bien</option><option>Suficiente</option><option>A mejorar</option></select>
    <label>Comentario</label><textarea name="texto" rows="3"></textarea><div class="row"><button class="p">Añadir informe</button></div></form>
    <div class="row noprint"><button id="print" class="p">Imprimir / PDF</button><button id="csv">Descargar CSV</button></div>`;
  },
  ayuda(){
    return `<div class="card"><p>Tus datos viven en este navegador.</p><p>Sin cuenta ni contraseña.</p><p>Funciona sin conexión tras abrirla.</p><p class="mu">No oficial. No envía nada a sBid.</p></div>
    <div class="card"><b>Copia de seguridad</b><div class="row"><button class="p" id="exp">Exportar</button></div><label>Importar copia</label><input type="file" id="imp" accept=".json">
    </div><div class="card"><b>¿Algo falla?</b><div class="row"><button id="diag">Copiar diagnóstico</button></div><p class="mu">Sin datos personales.</p></div>`;
  }
};

function render(){
  $('#nav').innerHTML=[['dias','Días'],['acuerdo','Acuerdo'],['dossier','Dossier'],['ayuda','Ayuda']].map(([k,l])=>`<button data-tab="${k}" aria-current="${k===tab}">${l}</button>`).join('');
  $('#view').innerHTML=views[tab]();
  $('#net').textContent=navigator.onLine?'En línea':'Sin conexión';
}

function download(name, text, type){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
const form = f => Object.fromEntries(new FormData(f));

document.addEventListener('click', e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.tab){ tab=b.dataset.tab; say(''); render(); }
  else if(b.dataset.day){ sel=b.dataset.day; say(''); render(); }
  else if(b.dataset.m){ month=new Date(month.getFullYear(), month.getMonth()+Number(b.dataset.m), 1); render(); }
  else if(b.id==='copy'){
    const k=Object.keys(db.dias).filter(k=>k<sel&&!db.dias[k].ausencia).sort().pop();
    if(!k) return say('No hay día anterior.', true);
    db.borradores[sel]={...db.dias[k]}; save('Copiado. Revisa y guarda.'); render();
  }
  else if(b.id==='del'){ if(confirm('¿Borrar este día?')){ delete db.dias[sel]; delete db.borradores[sel]; save('Borrado.'); render(); } }
  else if(b.id==='print') print();
  else if(b.id==='csv'){
    const q=v=>{let s=String(v??''); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};
    download('practicas.csv', '\ufeff'+[['Fecha','Tipo','Horas','Modalidad','Detalle'],...Object.keys(db.dias).sort().map(k=>{const d=db.dias[k];return [k,d.ausencia?'Ausencia':'Actividad',d.ausencia?0:d.horas,d.modo,d.texto]})].map(r=>r.map(q).join(';')).join('\r\n'), 'text/csv');
  }
  else if(b.id==='exp') download(`practicaya-${iso(new Date())}.json`, JSON.stringify(db,null,2), 'application/json');
  else if(b.id==='diag') navigator.clipboard.writeText(`PracticaYa v1 | ${navigator.userAgent} | online=${navigator.onLine} | dias=${Object.keys(db.dias).length}`).then(()=>say('Copiado.'),()=>say('No pude copiar.', true));
});

document.addEventListener('input', e=>{
  const f=e.target.closest('#f-dia'); if(!f) return;
  const v=form(f); v.ausencia=!!v.ausencia; db.borradores[sel]=v; save('Borrador guardado.');
});

document.addEventListener('submit', e=>{
  e.preventDefault(); const f=e.target, v=form(f);
  if(f.id==='f-dia'){
    v.ausencia=!!v.ausencia; const h=Number(v.horas), a=db.acuerdo;
    if(!v.ausencia && !(h>0&&h<=8)) return say('Horas: entre 0,25 y 8.', true);
    if(!v.texto.trim()) return say('Falta la actividad o motivo.', true);
    if((a.inicio&&sel<a.inicio)||(a.fin&&sel>a.fin)) return say('Fecha fuera del acuerdo.', true);
    const prevD=db.dias[sel], prevB=db.borradores[sel];
    db.dias[sel]=v; delete db.borradores[sel];
    if(!save('Guardado ✓')){ prevD?db.dias[sel]=prevD:delete db.dias[sel]; db.borradores[sel]=prevB||v; return; }
  } else if(f.id==='f-acu'){
    if(v.inicio&&v.fin&&v.fin<v.inicio) return say('El fin es anterior al inicio.', true);
    db.acuerdo=v; if(!save('Acuerdo guardado ✓')) return;
  } else if(f.id==='f-val'){ db.valoraciones.push(v); if(!save('Informe añadido ✓')) return; }
  render();
});

document.addEventListener('change', async e=>{
  if(e.target.id!=='imp'||!e.target.files[0]) return;
  try{
    const x=JSON.parse(await e.target.files[0].text());
    if(!valid(x)) throw 0;
    if(!confirm('¿Sustituir tus datos actuales?')) return;
    const prev=db, prevErr=loadError; db=x; loadError='';
    if(!save('Copia importada ✓')){ db=prev; loadError=prevErr; return; }
    render();
  }catch(_){ say('Archivo no válido.', true); }
});

addEventListener('online',()=>$('#net').textContent='En línea');
addEventListener('offline',()=>$('#net').textContent='Sin conexión');
render();
if(loadError) say(loadError, true);
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
