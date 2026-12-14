/* ===== 0.9.3.193 — MED-001 (#157): шаблон не вписує знахідки огляду мовчки =====
   Знахідки шаблону (поля огляду в set) — типові приклади, а не результати огляду лікаря. Раніше вони вписувалися одразу.
   Тепер клік по картці хвороби або пошук спершу питають: за замовчуванням — «Лише діагноз і скарги» (знахідки не вносяться),
   «Внести знахідки» — лише явним кліком; «Скасувати» нічого не змінює. Клінічний зміст шаблонів не змінено. */
// 0.9.3.193 (#157, рішення лікаря: тривалість — тільки після вибору): тривалість хвороби з таблиці анамнезу шаблону
let PGATE_SKIP_ANH = false;
function presetAnamnesis(p){
  const out = [], a = p && p.key && p.group !== 'tr' ? ANH[p.key] : null;
  if (!a) return out;
  const dur = F('morbi.dur'), hr = F('morbi.hron');
  if (a[0] && dur) out.push({key:'morbi.dur', label:'Анамнез: ' + (dur.label || 'тривалість'), value: a[0] + ' ' + ((dur.ulabels || [])[a[1]] || '')});
  if (a[4] >= 0 && hr && hr.opts && hr.opts[a[4]] != null) out.push({key:'morbi.hron', label:'Анамнез: ' + (hr.label || 'тривалість'), value: O(hr.opts[a[4]]).t});
  return out;
}
function presetFindings(p){
  const out = presetAnamnesis(p);
  for (const k in (p && p.set || {})){
    const sec = SECTIONS.find(s => s.id === k.split('.')[0]);
    if (!sec || !sec.objective || DSEC.includes(sec.id)) continue;
    const f = F(k); if (!f) continue;
    const v = p.set[k]; if (v === '' || v == null) continue;
    out.push({key:k, label:(sec.short || sec.title) + ': ' + (f.label || k), value: Array.isArray(v) ? v.join('; ') : String(v)});
  }
  return out;
}
function presetGate(p, b){
  const list = presetFindings(p);
  if (!list.length) return applyPreset(p, b);
  const safe = Object.assign({}, p, {set: Object.fromEntries(Object.entries(p.set || {}).filter(([k]) => !list.some(x => x.key === k)))});
  const runSafe = () => { PGATE_SKIP_ANH = true; try { applyPreset(safe, b); } finally { PGATE_SKIP_ANH = false; } };
  const onKey = e => { if (e.key === 'Escape'){ e.preventDefault(); close(); } };
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
  const ov = h('div', {class:'pgate-ov'}, h('div', {class:'pgate', role:'dialog', 'aria-modal':'true', 'aria-labelledby':'pgateT'},
    h('h3', {id:'pgateT'}, 'Шаблон «' + (p.name || '') + '»'),
    h('p', {}, 'Шаблон хоче внести в огляд ' + list.length + ' знахідок. Це типові приклади з шаблону, а не результати вашого огляду.'),
    h('ul', {class:'pgate-l'}, ...list.map(x => h('li', {}, x.label + ' — ' + x.value))),
    h('div', {class:'pgate-b'},
      h('button', {type:'button', class:'btn primary', 'data-pgate':'safe', onclick:()=>{ close(); runSafe(); }}, 'Лише діагноз і скарги'),
      h('button', {type:'button', class:'btn', 'data-pgate':'all', onclick:()=>{ close(); applyPreset(p, b); }}, 'Внести знахідки'),
      h('button', {type:'button', class:'btn', onclick:close}, 'Скасувати'))));
  document.body.append(ov);
  document.addEventListener('keydown', onKey, true);
  ov.querySelector('[data-pgate="safe"]').focus();
}
