'use strict';
const el = id => document.getElementById(id);
const names = ['Squat','Développé couché','Rowing haltère','Pompes','Soulevé de terre','Développé épaules','Fentes','Gainage'];
const key = 'fate.journal.v1';
const empty = () => ({active:[], sessions:[], end:0, rest:60});
function read(){return JSON.parse(localStorage.getItem(key)) || empty()}
let state = read();
function change(edit){
  try {const next=read(); edit(next); localStorage.setItem(key,JSON.stringify(next)); state=next; render();return true}
  catch {el('status').textContent="Enregistrement impossible. Vérifie le stockage du navigateur.";return false}
}
const date = value => new Date(value).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const describe = set => set.kg+' kg · '+set.n+(set.unit==='s'?' s':' rép.');
const history = () => state.sessions.flatMap(session=>session.sets);
function view(page) {
  for (const [section, tab] of [['work','train'], ['progress','stats']]) {
    el(section).hidden = page !== section;
    el(tab).setAttribute('aria-pressed', String(page === section));
  }
  el('status').textContent = '';
}

el('train').onclick=()=>view('work');el('stats').onclick=()=>view('progress');
names.forEach(name=>el('exercise').add(new Option(name,name)));
function recall(fill){
  const last=[...history(),...state.active].reverse().find(s=>s.name===el('exercise').value);
  el('previous').textContent=last?'Dernière série : '+describe(last):'Première série pour cet exercice.';
  if(fill){el('kg').value=last?.kg??0;el('unit').value=last?.unit??(el('exercise').value==='Gainage'?'s':'reps');el('amount').value=last?.n??(el('unit').value==='s'?30:8)}
  el('amountLabel').firstChild.textContent=el('unit').value==='s'?'Temps de travail (s)':'Répétitions';
}
el('exercise').onchange=()=>recall(true);el('unit').onchange=()=>recall(false);
el('form').onsubmit=e=>{e.preventDefault();const set={id:crypto.randomUUID(),name:el('exercise').value,kg:Number(el('kg').value),n:Number(el('amount').value),unit:el('unit').value};
 if(change(s=>{s.active.push(set);s.end=Date.now()+s.rest*1000})) {
   el('rows').lastElementChild.classList.add('just-added');
   el('status').textContent='Série enregistrée. Repos lancé.';
 }};
el('rest').onchange=()=>change(s=>{s.rest=Number(el('rest').value);s.end=0});
el('toggle').onclick=()=>change(s=>{s.end=s.end>Date.now()?0:Date.now()+s.rest*1000});
function clock(){const left=Math.max(0,Math.ceil((state.end-Date.now())/1000));const t=state.end?left:state.rest;el('clock').value=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');el('toggle').textContent=left?'Arrêter le repos':state.end?'Relancer le repos':'Lancer le repos'}
el('finish').onclick=()=>{if(change(s=>{if(s.active.length){s.sessions.push({at:Date.now(),sets:s.active});s.active=[];s.end=0;el('replayPanel').hidden=true}}))view('progress')};
function metric(set){return set.name+' · '+(set.unit==='s'?set.kg+' kg · durée':set.n+' rép. · charge')}
function plot(){
 const selection=el('metric').value;
 const points=state.sessions.flatMap(s=>{const sets=s.sets.filter(x=>metric(x)===selection);return sets.length?[{at:s.at,value:Math.max(...sets.map(x=>x.unit==='s'?x.n:x.kg)),unit:sets[0].unit==='s'?'s':'kg'}]:[]});
 const svg=el('chart');svg.replaceChildren();svg.style.display=points.length?'block':'none';
 el('points').textContent=points.length?points.map(p=>date(p.at)+' · '+p.value+' '+p.unit).join('   /   '):'Termine une séance pour voir ta première mesure.';
 if(!points.length)return;
 const max=Math.max(1,...points.map(p=>p.value));const coords=points.map((p,i)=>[12+576*i/Math.max(1,points.length-1),128-112*p.value/max]);
 function shape(tag,attrs){const node=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));svg.append(node)}
 shape('polyline',{points:coords.map(c=>c.join(',')).join(' '),fill:'none',stroke:'#607955','stroke-width':4});
 coords.forEach(([cx,cy])=>shape('circle',{cx,cy,r:5,fill:'#242a24'}));
}
el('metric').onchange=plot;
function render(){
 el('count').textContent = state.active.length;
 el('moveCount').textContent = new Set(state.active.map(set => set.name)).size;
 const volume = state.active.reduce((sum, set) => sum + (set.unit === 'reps' ? set.kg * set.n : 0), 0);
 el('volume').textContent = volume.toLocaleString('fr-FR');
 const rows=el('rows');rows.replaceChildren();if(!state.active.length)rows.textContent='Ta première série apparaîtra ici.';
 for(const set of state.active){const row=document.createElement('div');row.className='row';row.textContent=set.name+' · '+describe(set);
 const remove=document.createElement('button');remove.textContent='Retirer';remove.onclick=()=>change(s=>{s.active=s.active.filter(x=>x.id!==set.id)});row.append(remove);rows.append(row)}
 el('finish').disabled=!state.active.length;el('rest').value=state.rest;clock();recall(false);
 const prev=el('metric').value;el('metric').replaceChildren();for(const m of new Set(history().map(metric)))el('metric').add(new Option(m,m));if([...el('metric').options].some(o=>o.value===prev))el('metric').value=prev;plot();
 const total=state.sessions.length;el('reward').textContent=total?total+' séance(s) terminée(s) · '+(total>=10?'Jalon : 10 séances':'Jalon : première séance'):'Ton historique commence ici.';
 const last=state.sessions.at(-1);el('summary').textContent=last?'Séance du '+date(last.at)+' · '+last.sets.length+' série(s) · '+new Set(last.sets.map(x=>x.name)).size+' exercice(s).':'Aucune séance terminée.';el('share').disabled=!last;el('repeat').disabled=!last;
}
el('share').onclick=async()=>{const text='Fate — '+el('summary').textContent;try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);el('status').textContent='Bilan copié.'}}catch(e){if(e.name!=='AbortError')el('status').textContent='Tu peux copier le texte du bilan.'}};
el('today').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
window.addEventListener('storage',e=>{if(e.key===key){state=read();render()}});
render();recall(true);setInterval(clock,500);

const routines = {
  body: ['Squat', 'Pompes', 'Gainage', 'Fentes'],
  weights: ['Squat', 'Rowing haltère', 'Développé épaules', 'Fentes', 'Gainage'],
  gym: ['Squat', 'Développé couché', 'Rowing haltère', 'Soulevé de terre', 'Gainage']
};

function showSuggestions() {
  const minutes = Number(el('duration').value);
  const moves = routines[el('equipment').value].slice(0, minutes === 15 ? 3 : 5);
  const rounds = minutes === 45 ? 3 : 2;
  const list = el('suggestions');
  list.replaceChildren();
  for (const name of moves) {
    const row = document.createElement('div');
    row.className = 'row';
    row.textContent = name + ' · ' + rounds + ' séries';
    const choose = document.createElement('button');
    choose.textContent = 'Choisir';
    choose.setAttribute('aria-label', 'Choisir ' + name);
    choose.onclick = () => {
      el('exercise').value = name;
      recall(true);
      if (el('equipment').value === 'body') el('kg').value = 0;
      el('exercise').focus();
    };
    row.append(choose);
    list.append(row);
  }
}
el('duration').onchange = showSuggestions;
el('equipment').onchange = showSuggestions;
showSuggestions();

for (const button of document.querySelectorAll('.stepper button')) {
  button.onclick = () => {
    const input = el(button.dataset.field);
    if (button.dataset.step === '1') input.stepUp();
    else input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
}

el('repeat').onclick = () => {
  const list = el('replayRows');
  list.replaceChildren();
  for (const [index, set] of state.sessions.at(-1).sets.entries()) {
    const row = document.createElement('div');
    row.className = 'row';
    row.textContent = (index + 1) + '. ' + set.name + ' · ' + describe(set);
    const choose = document.createElement('button');
    choose.textContent = 'Reprendre';
    choose.onclick = () => {
      el('exercise').value = set.name;
      el('kg').value = set.kg;
      el('amount').value = set.n;
      el('unit').value = set.unit;
      recall(false);
      el('kg').focus();
    };
    row.append(choose);
    list.append(row);
  }
  view('work');
  el('replayPanel').hidden = false;
  el('replayPanel').scrollIntoView({block:'start'});
};
el('closeReplay').onclick = () => { el('replayPanel').hidden = true; };


const entryPrefix = 'fate.fae.entry.';
function notebook() {
  return Object.keys(localStorage).filter(key => key.startsWith(entryPrefix))
    .map(key => JSON.parse(localStorage.getItem(key))).sort((a,b) => a.time - b.time);
}
function renderNotebook() {
  const list = el('entries');
  list.replaceChildren();
  const entries = notebook();
  if (!entries.length) list.textContent = 'Tes notes et tes échanges apparaîtront ici.';
  for (const entry of entries.reverse()) {
    const row = document.createElement('section');
    row.className = 'journal-entry';
    const title = document.createElement('strong');
    title.textContent = (entry.answer ? 'Échange avec Fae' : 'Note privée') + ' · ' + new Date(entry.time).toLocaleString('fr-FR');
    const question = document.createElement('p');
    question.textContent = entry.question;
    row.append(title, question);
    if (entry.answer) {
      const answer = document.createElement('blockquote');
      answer.textContent = entry.answer;
      row.append(answer);
    }
    const remove = document.createElement('button');
    remove.textContent = 'Supprimer';
    remove.onclick = () => {
      if (confirm('Supprimer cette entrée du carnet sur cet appareil ?')) {
        localStorage.removeItem(entryPrefix + entry.id);
        renderNotebook();
      }
    };
    row.append(remove);
    list.append(row);
  }
}
function keepEntry(question, answer = '') {
  const id = crypto.randomUUID();
  localStorage.setItem(entryPrefix + id, JSON.stringify({id, time:Date.now(), question, answer}));
  renderNotebook();
}
window.addEventListener('storage', event => {
  if (el('fae').open && (!event.key || event.key.startsWith(entryPrefix))) renderNotebook();
});
for (const topic of document.querySelectorAll('[data-prompt]')) {
  topic.onclick = () => { el('question').value = topic.dataset.prompt; el('question').focus(); };
}
el('saveNote').onclick = () => {
  const question = el('question').value.trim();
  if (!question) { el('question').focus(); return; }
  try {
    keepEntry(question);
    el('question').value = '';
    el('faeStatus').textContent = 'Note enregistrée sur cet appareil.';
  } catch { el('faeStatus').textContent = 'Stockage indisponible. Copie ta note pour la conserver.'; }
};
el('ask').onsubmit = async event => {
  event.preventDefault();
  const question = el('question').value.trim();
  if (!question || el('sendQuestion').disabled) return;
  el('sendQuestion').disabled = true;
  el('faeStatus').textContent = 'Fae prépare sa réponse…';
  try {
    if (location.protocol === 'file:') throw new Error();
    const history = notebook().filter(entry => entry.answer).slice(-2)
      .map(entry => ({question:entry.question, answer:entry.answer.slice(0,3200)}));
    const response = await fetch('/api/fae', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({question, history})});
    const result = await response.json();
    if (!response.ok) { el('faeStatus').textContent = result.error; return; }
    try { keepEntry(question, result.answer); }
    catch { el('faeStatus').textContent = 'Réponse non enregistrée : ' + result.answer; return; }
    if (el('question').value.trim() === question) el('question').value = '';
    el('faeStatus').textContent = 'Réponse ajoutée au carnet.';
  } catch { el('faeStatus').textContent = 'Fae est indisponible. Vérifie le serveur local ou garde ton texte comme note privée.'; }
  finally { el('sendQuestion').disabled = false; }
};

const bubble = el('faeBubble');
const positionKey = 'fate.fae.position';
let position;
try { position = JSON.parse(localStorage.getItem(positionKey)); } catch {}
function placeBubble(x, y) {
  const maxX = Math.max(8, document.documentElement.clientWidth - bubble.offsetWidth - 8);
  const maxY = Math.max(8, window.innerHeight - bubble.offsetHeight - 8);
  const left = Math.min(maxX, Math.max(8, x));
  const top = Math.min(maxY, Math.max(8, y));
  Object.assign(bubble.style, {left:left+'px', top:top+'px', right:'auto', bottom:'auto'});
  return {x:left/maxX, y:top/maxY};
}
function restoreBubble() {
  if (Number.isFinite(position?.x) && Number.isFinite(position?.y)) {
    placeBubble(position.x * (document.documentElement.clientWidth - bubble.offsetWidth - 8),
      position.y * (window.innerHeight - bubble.offsetHeight - 8));
  }
}
restoreBubble();
window.addEventListener('resize', restoreBubble);
let drag;
let moved = false;
bubble.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  const box = bubble.getBoundingClientRect();
  moved = false;
  drag = {id:event.pointerId, x:event.clientX, y:event.clientY, left:box.left, top:box.top};
  bubble.setPointerCapture(event.pointerId);
};
bubble.onpointermove = event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
  if (!moved && Math.hypot(dx,dy) < 6) return;
  moved = true;
  position = placeBubble(drag.left + dx, drag.top + dy);
};
bubble.onlostpointercapture = () => {
  drag = null;
  if (moved) { try { localStorage.setItem(positionKey, JSON.stringify(position)); } catch {} }
};
bubble.onclick = event => {
  if (moved && event.detail) { moved = false; return; }
  renderNotebook();
  el('fae').showModal();
};
el('closeFae').onclick = () => el('fae').close();

applyTheme();
systemTheme.addEventListener('change', applyTheme);
el('themeSwitch').onclick = () => {
  preferredTheme = document.documentElement.dataset.theme === 'night' ? 'day' : 'night';
  try { localStorage.setItem('fate.theme', preferredTheme); } catch {}
  applyTheme();
};
window.addEventListener('storage', event => {
  if (event.key === 'fate.theme' || event.key === null) {
    preferredTheme = event.newValue;
    applyTheme();
  }
});
