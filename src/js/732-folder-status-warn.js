/* ===== 0.9.3.181: папку даних не підключено — видно в рядку стану, а не лише в смузі, яку можна відкласти =====
   Смуга «Пізніше» (608-folder-banner.js) ховається до завтра, і тоді пацієнти лишаються лише в цьому браузері без жодного нагадування.
   Тут рядок стану внизу щоразу показує попередження і кнопку «Підключити папку», поки папку не підключено.
   Лише показ: нічого не блокує і нічого не зберігає. */
const FOLDER_WARN_TEXT = 'Дані лише в цьому браузері';
function folderWarnOn(){
  try{ return fsSupported() && lsGet('po.welcome', '') !== '' && (!FS.dir || !FS.ok); }catch(e){ return false; }
}
function folderWarnPaint(){
  if (!V2ST.bar) return;
  V2ST.bar.querySelectorAll('.st-folder').forEach(n=>n.remove());
  if (V2ST.bar.hidden || !folderWarnOn()) return;
  V2ST.bar.append(h('span', {class:'st-folder'}, h('span', {}, FOLDER_WARN_TEXT),
    h('button', {type:'button', class:'st-go', onclick:()=>fsPick()}, 'Підключити папку')));
}
{ const d0 = v2stDraw; v2stDraw = function(){
  const r = d0.apply(this, arguments);
  try{ folderWarnPaint(); }catch(e){}
  return r; }; }
{ const f0 = fsRender; fsRender = function(){
  const r = f0.apply(this, arguments);
  try{ v2stLater(); }catch(e){}
  return r; }; }
