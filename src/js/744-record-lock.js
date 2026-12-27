/* ===== 0.9.3.216 · блокування запису пацієнта від змін =====
   Замкнений запис не перезаписується (головний захист — у savePatient), поля форми й текст документа не редагуються,
   видалити пацієнта не можна. Друк і копіювання працюють. Знімає замок сам лікар, двома натисканнями.
   Позначка — st[id].locked (час блокування), тож іде в копії й папку даних разом із пацієнтом. */
const lkAt = id => { const p = id && loadStore()[id]; return p && p.locked ? p.locked : 0; };
const lkBar = h('div', {id:'lkBar', class:'lk-bar', role:'status', hidden:''});
function lkApply(){
  const at = lkAt(PID), out = document.getElementById('out'), panels = document.getElementById('panels');
  if (lkBar.dataset.at === String(at)) return;
  lkBar.dataset.at = String(at);
  document.body.classList.toggle('lk-on', !!at);
  panels.toggleAttribute('inert', !!at); out.setAttribute('contenteditable', at ? 'false' : 'true');
  lkBar.hidden = !at; lkBar.innerHTML = '';
  if (at){
    const b = h('button', {type:'button', class:'btn sm', 'data-lk':'off', onclick:()=>{ if (!b.dataset.arm){ b.dataset.arm = '1'; b.textContent = 'Точно розблокувати?'; setTimeout(()=>{ delete b.dataset.arm; b.textContent = 'Розблокувати'; }, 3000); return; } lkSet(false); }}, 'Розблокувати');
    lkBar.append(h('span', {}, '🔒 Запис заблоковано ' + new Date(at).toLocaleString('uk-UA', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'}) + '. Зміни не зберігаються; друк і копіювання працюють.'), b);
  }
  lkNav(); lkStick();
}
/* смуга лишається на виду при гортанні: під закріпленою панеллю документів */
function lkStick(){
  if (lkBar.hidden) return;
  const d = document.querySelector('.docbar'), cs = d && getComputedStyle(d);
  lkBar.style.top = (cs && cs.position === 'sticky' ? (parseFloat(cs.top) || 0) + d.offsetHeight : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pth')) || 0)) + 'px';
}
window.addEventListener('resize', lkStick); window.addEventListener('scroll', lkStick, {passive:true});
function lkSet(on){
  if (on && !savePatient(true)){ toast('Щоб заблокувати запис, спершу впишіть ПІБ пацієнта'); return false; }
  if (!on) clearTimeout(saveTimer);
  const st = loadStore(); if (!PID || !st[PID]) return false;
  const now = Date.now(), p = Object.assign({}, st[PID], {updated: now});
  if (on) p.locked = now; else delete p.locked;
  st[PID] = p;
  if (!saveStore(st)){ toast('Не вдалося зберегти: браузер заборонив сховище або воно переповнене', 5000); return false; }
  /* знявши замок, повертаємо на екран збережений запис: те, що набрали під замком, у нього не потрапляє */
  if (!on){ lkBar.dataset.at = ''; restore(p.snap); }
  lkBar.dataset.at = ''; lkApply();
  toast(on ? 'Запис заблоковано від змін' : 'Запис розблоковано');
  return true;
}
const lkToggle = () => { if (lkAt(PID)) toast('Запис уже заблоковано — кнопка «Розблокувати» вгорі форми'); else lkSet(true); };
{ const panels = document.getElementById('panels'); panels.before(lkBar); }
/* дії поза формою, що переписали б її на екрані (а після розблокування зміни мовчки зникли б), під замком не виконуються */
const lkStop = () => { if (!lkAt(PID)) return false; toast('Запис заблоковано — спершу розблокуйте його', 3000); return true; };
const lkGuard = f => function(){ return lkStop() ? undefined : f.apply(this, arguments); };
applyPreset = lkGuard(applyPreset); undoLast = lkGuard(undoLast); redoLast = lkGuard(redoLast); jfApply = lkGuard(jfApply);
{ const n = document.getElementById('allNorm'); if (n) n.onclick = lkGuard(n.onclick); }
{ const x0 = lexInsert; lexInsert = function(){ return lexLast && lexLast.closest('#panels') && lkStop() ? false : x0.apply(this, arguments); }; }
/* журнали, призначення, результати: під замком не записуються — кажемо про це, а не мовчимо */
{ const x0 = savePatient; let told = '';
  savePatient = function(){
    if (!lkAt(PID)) return x0.apply(this, arguments);
    const was = loadStore()[PID].snap, sig = s => JSON.stringify([s.rx || [], s.res || [], s.diaries || []]), now = sig({rx:RX, res:RES, diaries:DIARIES});
    if (now !== sig(was) && now !== told){ told = now; toast('Запис заблоковано — ця зміна не зберігається', 4000); }
    markSaved(true); return true;
  }; }
{ const x0 = delPatient; delPatient = function(id){ if (lkAt(id)){ toast('Запис заблоковано — спершу розблокуйте його'); return; } return x0.apply(this, arguments); }; }
/* лист діагнозів відкривається й друкується, але під замком не змінюється — про це кажемо одразу */
{ const x0 = vdxSet; vdxSet = function(){ if (lkAt(PID)){ toast('Запис заблоковано — зміни в листі не зберігаються', 3500); return; } return x0.apply(this, arguments); }; }
{ const x0 = restore; restore = function(){ const r = x0.apply(this, arguments); lkApply(); return r; }; }
{ const x0 = newPatient; newPatient = function(){ const r = x0.apply(this, arguments); lkApply(); return r; }; }
onUpdate('744-record-lock', ()=>lkApply());
function lkNav(){
  const box = document.getElementById('tabs'); if (!box) return;
  const gr = [...box.querySelectorAll('.tgrp')].find(x=>{ const l = x.querySelector('.tgl'); return l && l.textContent === 'Інструменти'; });
  let b = document.getElementById('tab_lock');
  if (!gr){ if (b) b.remove(); return; }
  if (!b) b = h('button', {type:'button', class:'tab-act', role:'tab', 'aria-selected':'false', id:'tab_lock', 'data-ic':'🔒', title:'Заборонити зміни в записі цього пацієнта', onclick:()=>lkToggle()}, '🔒 Заблокувати запис');
  if (b.parentElement !== gr) gr.append(b);
}
{ const x0 = layoutTabs; layoutTabs = function(){ const r = x0.apply(this, arguments); try{ lkNav(); }catch(e){} return r; }; }
{ const x0 = searchItems; searchItems = function(){ const L = x0.apply(this, arguments);
  L.push({k:'Дія', t:'Заблокувати запис від змін', s:'замок блокування захист запису', go:()=>lkToggle()}); return L; }; }
{ const x0 = openActs; openActs = function(){ const r = x0.apply(this, arguments);
  try{ const sh = document.querySelector('.actsheet'), list = sh && sh.querySelectorAll('.as-list')[0];
    if (list && !list.querySelector('.as-lock')) list.append(h('button', {type:'button', class:'btn as-lock', onclick:()=>{ sh.remove(); document.body.style.overflow = ''; lkToggle(); }}, '🔒 Заблокувати запис'));
  }catch(e){}
  return r; }; }
lkApply();
