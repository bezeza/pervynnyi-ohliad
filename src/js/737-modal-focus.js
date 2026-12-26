/* ===== 0.9.3.201: у відкритому вікні Tab не виходить на сторінку позаду; Escape закриває вікно відновлення =====
   Список вікон — модальні накладки без власного утримання фокуса. Меню «Профіль» і «Вигляд» не модальні. */
function topModal(){
  const all = [...document.querySelectorAll('body > .pgate-ov, body > #h24ImportDlg, body > .packsheet')].filter(x=>!x.hidden);
  return all[all.length - 1] || null;
}
function modalFocusable(m){
  return [...m.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
    .filter(el=>!el.closest('[hidden]'));
}
document.addEventListener('keydown', e=>{
  const m = topModal(); if (!m) return;
  if (e.key === 'Escape' && m.matches('.packsheet:not(.cmdk)') && !e.defaultPrevented){
    const b = m.querySelector('.nshead button'); if (b){ e.preventDefault(); b.click(); } return;
  }
  if (e.key !== 'Tab') return;
  const items = modalFocusable(m); if (!items.length) return;
  const i = items.indexOf(document.activeElement);
  if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === items.length - 1)){
    e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus();
  }
});
