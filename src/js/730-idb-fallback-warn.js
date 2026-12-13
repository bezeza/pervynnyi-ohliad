/* ===== 0.9.3.178: запасний режим без IndexedDB — попередження, що дані пацієнтів лежать відкрито =====
   Коли сховище IndexedDB недоступне, база пацієнтів пишеться в localStorage без шифрування (170-patients-db.js).
   Раніше це не було видно. Тепер одноразове повідомлення і рядок стану внизу говорять про це прямо.
   Лише повідомлення: нічого не блокуємо. */
let PLAIN_FALLBACK = false;
const PLAIN_WARN_TEXT = 'Без шифрування: сховище браузера недоступне, дані пацієнтів зберігаються відкрито. Збережіть копію у файл.';
function plainFallbackMark(){
  if (PLAIN_FALLBACK || IDB.ok) return;
  PLAIN_FALLBACK = true;
  try{ toast(PLAIN_WARN_TEXT, 8000); }catch(e){}
  try{ v2stLater(); }catch(e){}
}
{ const s0 = saveStore; saveStore = function(st){
  const r = s0.apply(this, arguments);
  try{ if (r) plainFallbackMark(); }catch(e){}
  return r; }; }
{ const d0 = v2stDraw; v2stDraw = function(){
  const r = d0.apply(this, arguments);
  try{ if (V2ST.bar) V2ST.bar.querySelectorAll('.st-warn').forEach(n=>n.remove()); if (PLAIN_FALLBACK && !IDB.ok && V2ST.bar && !V2ST.bar.hidden) V2ST.bar.append(h('span', {class:'st-warn'}, PLAIN_WARN_TEXT)); }catch(e){}
  return r; }; }
/* без IndexedDB пацієнта можуть не зберігати одразу: перевіряємо після старту */
setTimeout(()=>{ if (!IDB.ok){ PLAIN_FALLBACK = true; try{ v2stLater(); }catch(e){} } }, 4000);
