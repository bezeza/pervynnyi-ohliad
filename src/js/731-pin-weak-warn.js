/* ===== 0.9.3.179: слабкий PIN — попередження (без блокування) і чесний опис ліміту спроб =====
   Мінімум 6 символів лишається (старі PIN не змінюються). Короткий або лише цифровий PIN легко підібрати перебором
   зашифрованої копії, тому під полем нового PIN з’являється попередження. Нічого не блокуємо. */
const PIN_WEAK_MSG = 'Слабкий PIN: короткий або лише з цифр PIN легко підібрати перебором, якщо файл копії потрапить до чужих рук. Рекомендуємо 8 і більше символів або довший PIN з літерами. Можна зберегти й так.';
const PIN_HONEST_NOTE = 'Про ліміт спроб: після 5 хибних вводів програма робить паузу. Ліміт зберігається в налаштуваннях цього браузера, тому він захищає від випадкового підбору в програмі, але не від того, хто має доступ до файлів браузера чи до скопійованої папки з даними. Головний захист — довгий PIN (8 і більше символів).';
function pinIsWeak(p){ return typeof p === 'string' && (p.length < 8 || (/^\d+$/.test(p) && p.length < 10)); }
function pinWeakHook(){
  const p1 = document.querySelectorAll('input[autocomplete="new-password"]')[0];
  if (!p1 || p1.dataset.weakHook) return;
  p1.dataset.weakHook = '1';
  const hint = h('p', {class:'chips-hint pin-weak', role:'status', hidden:''}, PIN_WEAK_MSG);
  p1.insertAdjacentElement('afterend', hint);
  p1.addEventListener('input', ()=>{ hint.hidden = !(p1.value && pinIsWeak(p1.value)); });
}
{ const d0 = pinSetDialog; pinSetDialog = function(mode){
  const r = d0.apply(this, arguments);
  try{ pinWeakHook(); }catch(e){}
  return r; }; }
{ const w0 = drawPin; drawPin = function(){
  const r = w0.apply(this, arguments);
  try{ if (pinBox && !pinBox.querySelector('.pin-honest')) pinBox.append(h('p', {class:'chips-hint pin-honest'}, PIN_HONEST_NOTE)); }catch(e){}
  return r; }; }
