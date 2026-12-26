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
  // 0.9.3.197: початок і «Додатково» з таблиці анамнезу — теж лише після вибору
  const on = F('morbi.onset'), ax = F('morbi.ax');
  if (a[2] >= 0 && on && on.opts && on.opts[a[2]] != null) out.push({key:'morbi.onset', label:'Анамнез: ' + (on.label || 'початок'), value: O(on.opts[a[2]]).t});
  if (a[6] && ax) out.push({key:'morbi.ax', label:'Анамнез: додатково', value: a[6]});
  return out;
}
// 0.9.3.196 (#157, рішення лікаря «Лише тяжкість і стадію»): стадія, ступінь і тяжкість у тексті діагнозу —
// фрагменти, дослівно з osn пресету. Класи й групи (ФК, EHRA, група, клінічна група) лишаються в тексті.
// «Внести знахідки» пише діагноз як є; «Лише діагноз і скарги» — без цих фрагментів. Тексти пресетів не змінюються.
const PGATE_DX = {
  gh:[['II стадії, 2 ступеня','стадія / ступінь']], de:[['II стадії','стадія']],
  dm:[['середньої тяжкості','тяжкість'],['стадія субкомпенсації','стадія']],
  dpn:[['середньої тяжкості','тяжкість'],['стадія субкомпенсації','стадія']],
  anem:[['легкого ступеня','ступінь']],
  arvi:[['середньої тяжкості','тяжкість']], flu:[['середньої тяжкості','тяжкість']], covid:[['середньої тяжкості','тяжкість']],
  food:[['середньої тяжкості','тяжкість']], hep:[['середньої тяжкості','тяжкість']], ery:[['середньої тяжкості','тяжкість']],
  mono:[['середньої тяжкості','тяжкість']], varic:[['середньої тяжкості','тяжкість']], asthma:[['середньої тяжкості','тяжкість']],
  copd:[['середньої тяжкості','тяжкість']], mening:[['тяжкий перебіг','тяжкість']]
};
function pgateDxFrags(p){
  return p && p.key && p.osn ? (PGATE_DX[p.key] || []).filter(([f]) => p.osn.includes(f)) : [];
}
function presetSeverity(p){
  return pgateDxFrags(p).map(([f, kind]) => ({key:'dx.osn', label:'Діагноз: ' + kind, value:f}));
}
function pgateOsnSafe(p){
  let t = p.osn || '';
  for (const [f] of pgateDxFrags(p)){
    for (const pat of [', ' + f, ' ' + f, f + ', ']){
      const i = t.indexOf(pat);
      if (i >= 0){ t = t.slice(0, i) + t.slice(i + pat.length); break; }
    }
  }
  return t.replace(/\s+\./g, '.').replace(/\s{2,}/g, ' ').trim();
}
function presetFindings(p){
  const out = presetAnamnesis(p).concat(presetSeverity(p));
  for (const k in (p && p.set || {})){
    const sec = SECTIONS.find(s => s.id === k.split('.')[0]);
    // 0.9.3.197: крім розділів огляду — локальний статус (loc) і механізм/обставини травми
    if (!sec || DSEC.includes(sec.id) || !(sec.objective || sec.id === 'loc' || k === 'morbi.tmech' || k === 'morbi.tvyd')) continue;
    const f = F(k); if (!f) continue;
    const v = p.set[k]; if (v === '' || v == null) continue;
    out.push({key:k, label:(sec.short || sec.title) + ': ' + (f.label || k), value: Array.isArray(v) ? v.join('; ') : String(v)});
  }
  return out;
}
function presetGate(p, b){
  const list = presetFindings(sidePreset(p));   // у вікні — текст для вибраної сторони
  if (!list.length) return applyPreset(p, b);
  const strip = set => Object.fromEntries(Object.entries(set || {}).filter(([k]) => !list.some(x => x.key === k)));
  const safe = Object.assign({}, p, {osn: pgateOsnSafe(p), set: strip(p.set)});
  // двобічний варіант додає власні set і osn уже всередині applyPreset — очищаємо і їх
  if (p.both) safe.both = Object.assign({}, p.both, {set: strip(p.both.set)}, p.both.osn ? {osn: pgateOsnSafe({key: p.key, osn: p.both.osn})} : {});
  const runSafe = () => { PGATE_SKIP_ANH = true; try { applyPreset(safe, b); } finally { PGATE_SKIP_ANH = false; } };
  const onKey = e => { if (e.key === 'Escape'){ e.preventDefault(); close(); } };
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
  const ov = h('div', {class:'pgate-ov'}, h('div', {class:'pgate', role:'dialog', 'aria-modal':'true', 'aria-labelledby':'pgateT'},
    h('h3', {id:'pgateT'}, 'Шаблон «' + (p.name || '') + '»'),
    h('p', {}, 'Шаблон хоче внести ' + list.length + ' пунктів в огляд, анамнез і діагноз. Це типові приклади з шаблону, а не результати вашого огляду.'),
    h('ul', {class:'pgate-l'}, ...list.map(x => h('li', {}, x.label + ' — ' + x.value))),
    h('div', {class:'pgate-b'},
      h('button', {type:'button', class:'btn primary', 'data-pgate':'safe', onclick:()=>{ close(); runSafe(); }}, 'Лише діагноз і скарги'),
      h('button', {type:'button', class:'btn', 'data-pgate':'all', onclick:()=>{ close(); applyPreset(p, b); }}, 'Внести знахідки'),
      h('button', {type:'button', class:'btn', onclick:close}, 'Скасувати'))));
  document.body.append(ov);
  document.addEventListener('keydown', onKey, true);
  ov.querySelector('[data-pgate="safe"]').focus();
}
