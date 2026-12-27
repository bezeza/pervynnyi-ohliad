/* ===== 0.9.3.198: заповнення первинного огляду з JSON, який лікар зробив у ШІ =====
   Програма нічого нікуди не надсилає: лікар сам копіює інструкцію в ШІ і вставляє відповідь назад.
   Перед заповненням видно все, що внесеться, і все, що не розпізнано. Заповнюється нова картка. */
function jfFields(){
  const out = [];
  SECTIONS.forEach(s=>{
    if (DSEC.includes(s.id) || !(s.docs || ['ohl']).includes('ohl')) return;
    s.fields.forEach(f=>{ if (f.type !== 'hdr' && f.type !== 'auto' && !(f.docs && !f.docs.includes('ohl'))) out.push({key:s.id + '.' + f.id, s, f}); });
  });
  return out;
}
const JF_META = [['pib','ПІБ'], ['dob','Дата народження'], ['sex','Стать'], ['card','№ медичної карти'], ['addr','Місце проживання'], ['work','Місце роботи']];
function jfSpec({key, s, f}){
  const name = key + ' — ' + (s.short || s.title) + ': ' + (f.label || f.id);
  if (f.type === 'sel') return name + ' — один рядок зі списку: ' + f.opts.map(o=>O(o).t || O(o).l).join(' | ');
  if (f.type === 'multi') return name + ' — масив рядків зі списку: ' + f.opts.map(o=>O(o).t).join(' | ');
  if (f.type === 'num') return name + ' — масив чисел-рядків: [' + f.parts.map(p=>p.u).join(', ') + ']';
  if (f.type === 'numsel') return name + ' — масив [число, одиниця: ' + f.ulabels.join(' | ') + ']';
  if (f.type === 'period') return name + ' — масив [дата з, дата по] у форматі РРРР-ММ-ДД';
  if (f.type === 'line' && f.itype) return name + ' — ' + ({date:'дата РРРР-ММ-ДД', time:'час ГГ:ХХ'}[f.itype] || 'рядок');
  return name + ' — вільний текст';
}
function jfPrompt(){
  return [
    'Перетвори мої нотатки про пацієнта на JSON для програми «Первинний огляд».',
    'Правила:',
    '1. Бери лише те, що прямо є в нотатках. Нічого не додумуй: немає даних — не включай поле. Не вписуй «норму» замість відсутнього огляду.',
    '2. Для полів зі списком копіюй рядок зі списку дослівно. Якщо відповідного рядка немає — напиши своїми словами у вільному текстовому полі того самого розділу або пропусти.',
    '3. Відповідь — тільки JSON, без пояснень.',
    'Формат:',
    '{"type":"po-fill","v":1,"patient":{"pib":"","dob":"РРРР-ММ-ДД","sex":"m або f","card":""},"fields":{"ключ":"значення"}}',
    '',
    'Поля:',
    ...jfFields().map(jfSpec),
    '',
    'Мої нотатки:',
    ''
  ].join('\n');
}
function jfParse(text){
  let t = String(text || '').replace(/^\uFEFF/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');   // ШІ часто обгортає відповідь у ``` і пояснення
  if (a < 0 || b <= a) return {error:'Тут немає JSON. Вставте відповідь ШІ повністю.'};
  let o; try{ o = JSON.parse(t.slice(a, b + 1)); }catch(e){ return {error:'JSON пошкоджений: ' + e.message}; }
  if (!o || o.type !== 'po-fill') return {error:'Це не JSON для заповнення (потрібно "type":"po-fill"). Скопіюйте інструкцію для ШІ ще раз.'};
  return {o};
}
function jfPlan(o){
  const items = [], bad = [], nz = v => String(v == null ? '' : v).trim();
  const norm = v => nz(v).toLowerCase().replace(/\s+/g, ' ').replace(/[.;,]+$/, '');
  const date = v => /^\d{4}-\d{2}-\d{2}$/.test(nz(v)) && h24ImpDate(nz(v)) ? nz(v) : '';
  const pt = o.patient && typeof o.patient === 'object' ? o.patient : {};
  JF_META.forEach(([k, label])=>{
    let v = nz(pt[k]); if (!v) return;
    if (k === 'dob') v = date(v);
    if (k === 'sex') v = v === 'm' || v === 'f' ? v : '';
    if (!v) return bad.push(label + ': ' + nz(pt[k]));
    items.push({meta:k, label, value:v.slice(0, 200), show:k === 'sex' ? (v === 'm' ? 'чоловіча' : 'жіноча') : v.slice(0, 200)});
  });
  const map = new Map(jfFields().map(x=>[x.key, x]));
  for (const [key, v] of Object.entries(o.fields && typeof o.fields === 'object' ? o.fields : {})){
    const x = map.get(key);
    if (!x){ bad.push('невідоме поле ' + key); continue; }
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
    const f = x.f, label = (x.s.short || x.s.title) + ': ' + (f.label || f.id), no = s => bad.push(label + ' — ' + s);
    const opt = s => f.opts.findIndex(op => norm(O(op).t) === norm(s) || norm(O(op).l) === norm(s));
    const list = Array.isArray(v) ? v : [v];
    if (list.some(s => s !== null && typeof s === 'object')){ no('незрозумілий формат'); continue; }
    if (f.type === 'sel'){ const i = opt(list[0]); if (i < 0 || list.length > 1) no(list.join('; ')); else items.push({x, label, value:i, show:O(f.opts[i]).l}); }
    else if (f.type === 'multi'){ const ok = []; list.forEach(s=>{ const i = opt(s); if (i < 0) no(nz(s)); else ok.push(O(f.opts[i]).t); }); if (ok.length) items.push({x, label, value:ok, show:ok.join('; ')}); }
    else if (f.type === 'num'){ const a = list.map(s=>nz(s).slice(0, 12)).slice(0, f.parts.length); if (a.some(s=>s && !/^\d+([.,]\d+)?$/.test(s)) || list.length > f.parts.length) no(list.join('; ')); else items.push({x, label, value:a, show:a.map((s,i)=>s ? s + ' ' + f.parts[i].u : '').filter(Boolean).join(', ')}); }
    else if (f.type === 'numsel'){ const u = f.ulabels.findIndex(l=>norm(l) === norm(list[1])); if (!/^\d+([.,]\d+)?$/.test(nz(list[0])) || u < 0) no(list.join(' ')); else items.push({x, label, value:[nz(list[0]), u], show:nz(list[0]) + ' ' + f.ulabels[u]}); }
    else if (f.type === 'period'){ const a = [date(list[0]), date(list[1])]; if (list.some((s,i)=>nz(s) && !a[i])) no(list.join(' — ')); else items.push({x, label, value:a, show:a.join(' — ')}); }
    else { const s = list.map(nz).join(f.type === 'text' ? '\n' : ' ').slice(0, 4000);
      if (f.itype === 'date' && !date(s)) no(s); else if (f.itype === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) no(s); else items.push({x, label, value:s, show:s}); }
  }
  return {items, bad};
}
function jfApply(plan){
  newPatient();
  plan.items.forEach(it=>{
    if (it.meta){
      if (it.meta === 'sex'){ const b = document.querySelector('#sexSeg button[data-sex="' + it.value + '"]'); if (b && sex !== it.value) b.click(); return; }
      const e = document.getElementById('meta_' + it.meta); if (e){ e.value = it.value; e.dispatchEvent(new Event('input', {bubbles:true})); }
      return;
    }
    const f = it.x.f, v = it.value;
    if (f.type === 'sel'){ f.el.value = String(v); f.autoSet = false; mark(f.el, f); }
    else if (f.type === 'multi') pick(f, v);
    else if (f.type === 'num') f.inputs.forEach((e,i)=>{ e.value = v[i] || ''; });
    else if (f.type === 'numsel'){ f.inp.value = v[0]; f.unit.value = v[1]; }
    else if (f.type === 'period'){ f.d1.value = v[0]; f.d2.value = v[1]; }
    else f.el.value = v;
  });
  calcAge(); refreshLabels();
  SECTIONS.forEach(s=>s.fields.forEach(f=>{ if (f.type === 'multi'){ refreshChips(f); refreshDet(f); } }));
  update(); autosave();
}
function jfOpen(){
  document.querySelectorAll('.jf-ov').forEach(x=>x.jfClose ? x.jfClose() : x.remove());
  const res = h('div', {class:'jf-res', 'aria-live':'polite'});
  const ta = h('textarea', {id:'jfText', rows:8, placeholder:'Вставте сюди JSON від ШІ', 'aria-label':'JSON від ШІ', oninput:()=>draw()});
  const fill = h('button', {type:'button', class:'btn primary', 'data-jf':'fill', disabled:'', onclick:()=>{ const p = plan; close(); jfApply(p); toast('Заповнено полів: ' + p.items.length + '. Перевірте кожне перед друком.', 5000); }}, 'Заповнити нового пацієнта');
  let plan = null;
  const draw = () => {
    res.innerHTML = ''; plan = null; fill.disabled = true;
    if (!ta.value.trim()) return;
    const r = jfParse(ta.value);
    if (r.error) return res.append(h('p', {class:'jf-err'}, r.error));
    plan = jfPlan(r.o); fill.disabled = !plan.items.length;
    res.append(h('p', {}, h('b', {}, 'Заповниться: ' + plan.items.length)), h('ul', {class:'pgate-l'}, ...plan.items.map(i=>h('li', {}, i.label + ' — ' + i.show))));
    if (plan.bad.length) res.append(h('p', {class:'jf-err'}, h('b', {}, 'Не розпізнано, впишіть самі: ' + plan.bad.length)), h('ul', {class:'pgate-l'}, ...plan.bad.map(b=>h('li', {}, b))));
    if (!patientName() && !PID && Object.keys(snap().c).length) res.append(h('p', {class:'jf-err'}, 'Увага: у поточній формі є незбережені позначки без ПІБ — вони очистяться.'));
  };
  const onKey = e => { if (e.key === 'Escape'){ e.preventDefault(); close(); } };
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
  const copyP = async () => {
    const t = jfPrompt();
    try{ await navigator.clipboard.writeText(t); toast('Інструкцію скопійовано. Вставте її в ШІ і допишіть свої нотатки.', 5000); }
    catch(e){ ta.value = t; ta.select(); toast('Браузер не дав скопіювати: інструкція в полі нижче, скопіюйте вручну.', 5000); }
  };
  const ov = h('div', {class:'pgate-ov jf-ov'}, h('div', {class:'pgate jf', role:'dialog', 'aria-modal':'true', 'aria-labelledby':'jfT'},
    h('h3', {id:'jfT'}, 'Заповнити з JSON (ШІ)'),
    h('p', {}, '1. Скопіюйте інструкцію і вставте в ШІ разом із нотатками. Не передавайте в сторонній ШІ ПІБ та інші персональні дані. 2. Вставте відповідь нижче.'),
    h('div', {class:'pgate-b'}, h('button', {type:'button', class:'btn', 'data-jf':'prompt', onclick:copyP}, 'Скопіювати інструкцію для ШІ')),
    ta, res,
    h('div', {class:'pgate-b'}, fill, h('button', {type:'button', class:'btn', onclick:close}, 'Скасувати'))));
  ov.jfClose = close;
  document.body.append(ov);
  document.addEventListener('keydown', onKey, true);
  ta.focus();
}
