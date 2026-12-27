/* ===== 0.9.3.207 · вікно першого запуску: встановити програму й обрати папку даних =====
   Показується один раз, після знайомства, лише там, де папка даних можлива (Chrome/Edge на комп’ютері) і ще не обрана.
   «Пізніше» нічого не блокує: нагадування «Папка даних не підключена» лишається (608-folder-banner). */
let setupPrompt = null, setupTimer = null;
addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); setupPrompt = e; setupDraw(); });
addEventListener('appinstalled', ()=>{ setupPrompt = null; setupDraw(true); });
const setupSeen = () => { try{ return localStorage.getItem('po.setup') === '1'; }catch(e){ return true; } };
const setupNeeded = () => !setupSeen() && fsSupported() && !FS.dir;
const setupStandalone = () => !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
function setupDraw(installed){
  const dlg = document.getElementById('setupDlg'); if (!dlg) return;
  const inst = dlg.querySelector('[data-step="install"]'), dir = dlg.querySelector('[data-step="folder"]');
  inst.innerHTML = ''; dir.innerHTML = '';
  if (installed || setupStandalone()) inst.append(h('p', {class:'chips-hint'}, '✓ Програму встановлено.'));
  else if (location.protocol === 'file:') inst.append(h('p', {class:'chips-hint'}, 'Ви відкрили файл програми — встановлювати не потрібно.'));
  else if (setupPrompt) inst.append(h('button', {type:'button', class:'btn', 'data-do':'install', onclick:async ()=>{
    const p = setupPrompt; setupPrompt = null;
    try{ await p.prompt(); }catch(e){}
    setupDraw();
  }}, 'Встановити програму на комп’ютер'));
  else inst.append(h('p', {class:'chips-hint'}, 'Щоб встановити: меню браузера (⋮) → «Встановити застосунок» (в Edge — «Програми»). Якщо такого пункту немає, вона вже встановлена або браузер цього не вміє.'));
  if (FS.dir) dir.append(h('p', {class:'chips-hint'}, `✓ Дані зберігатимуться в папці «${FS.dir.name}».`));
  else dir.append(h('p', {class:'chips-hint'}, `Зараз пацієнти є лише в цьому браузері: очищення браузера їх видалить. Оберіть місце (наприклад, «Документи») — там з’явиться папка «${FS_DIR}», і все копіюватиметься туди саме.`),
    h('button', {type:'button', class:'btn primary', 'data-do':'folder', style:'margin-top:8px', onclick:async ()=>{ await fsPick(); setupDraw(); }}, 'Обрати папку для даних'));
  dlg.querySelector('[data-do="close"]').textContent = FS.dir ? 'Готово' : 'Пізніше';
}
function setupClose(){ const d = document.getElementById('setupDlg'); if (d) d.remove(); try{ localStorage.setItem('po.setup', '1'); }catch(e){} }
function setupOpen(){
  if (document.getElementById('setupDlg')) return;
  const dlg = h('div', {id:'setupDlg', class:'navsheet packsheet', role:'dialog', 'aria-modal':'true', 'aria-label':'Встановлення і зберігання даних'},
    h('div', {class:'nvbox'},
      h('h3', {}, 'Ще два кроки'),
      h('h4', {}, '1. Програма'), h('div', {'data-step':'install'}),
      h('h4', {}, '2. Де зберігати дані'), h('div', {'data-step':'folder'}),
      h('div', {class:'acts2', style:'margin-top:14px'}, h('button', {type:'button', class:'more', 'data-do':'close', onclick:setupClose}, 'Пізніше'))));
  dlg.addEventListener('keydown', e=>{ if (e.key === 'Escape') setupClose(); });
  document.body.append(dlg); setupDraw();
  const b = dlg.querySelector('[data-do="folder"], [data-do="close"]'); if (b) b.focus();
}
/* чекаємо, доки закриються інші вікна першого запуску, і вирішуємо один раз */
setupTimer = setInterval(()=>{
  if (document.querySelector('.packsheet, .pgate-ov')) return;
  clearInterval(setupTimer);
  if (setupNeeded()) setupOpen();
}, 1200);
