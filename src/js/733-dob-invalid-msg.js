/* ===== 0.9.3.182: неправильна дата народження — видно текст під полем, а не лише рамка =====
   683-ui-patient.js уже ставить червону рамку і aria-invalid, але лікар бачить лише порожній вік.
   Тут під полем з маскою з'являється пояснення причини. Вік при цьому не розраховується (як і раніше).
   Окремий слухач на полі; наявний обробник не міняємо. */
function dobMsgText(t){
  const dg = (t.value || '').replace(/\D/g, '');
  if (dg.length !== 8) return '';
  const dd = +dg.slice(0, 2), mm = +dg.slice(2, 4), yy = +dg.slice(4), D = new Date(yy, mm - 1, dd);
  if (!(D.getFullYear() === yy && D.getMonth() === mm - 1 && D.getDate() === dd)) return 'Такої дати не існує — перевірте день і місяць. Вік не визначено, доки дату не виправлено.';
  if (yy < 1900) return 'Рік раніший за 1900 — перевірте рік. Вік не визначено, доки дату не виправлено.';
  if (D > new Date()) return 'Дата народження в майбутньому — перевірте рік. Вік не визначено, доки дату не виправлено.';
  return '';
}
function dobMsgPaint(t, msg){
  const text = dobMsgText(t);
  msg.textContent = text; msg.hidden = !text;
  if (text) t.setAttribute('aria-describedby', 'dob-msg'); else t.removeAttribute('aria-describedby');
}
function dobMsgAttach(){
  const t = V2P.t; if (!t || t.dataset.dobMsg) return;
  t.dataset.dobMsg = '1';
  const msg = h('span', {id:'dob-msg', class:'dob-msg', hidden:''});
  t.after(msg);
  t.addEventListener('input', ()=>dobMsgPaint(t, msg));
  dobMsgPaint(t, msg);
}
{ const p0 = v2pDob; v2pDob = function(){ const r = p0.apply(this, arguments); try{ dobMsgAttach(); }catch(e){} return r; }; }
{ onUpdate('733-dob-msg', ()=>{ try{ dobMsgAttach(); }catch(e){} }); }
