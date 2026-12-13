/* ===== 0.9.3.180: з файлу не вноситься HTML щоденників без очистки =====
   Раніше файл перенесення або копії потрапляв у сховище з html щоденників як є; очищення (scrubSnap, 673-storage-guards.js)
   працювало лише при відкритті пацієнта. Тепер його застосовуємо і під час внесення з файлу. Перегенерація тексту з даних —
   окрема задача: вона торкається тексту щоденника. Імпорт із папки (fsLoad) — окремо, у звіті PR. */
function scrubImportedItems(items){
  if (!items || typeof items !== 'object') return;
  for (const id in items){ const it = items[id]; if (it && it.snap && typeof it.snap === 'object'){ try{ scrubSnap(it.snap); }catch(e){} } }
}
{ const a0 = trApply; trApply = function(plan, custom){
  try{ [...(plan && plan.add || []), ...(plan && plan.upd || [])].forEach(pair => { const it = pair && pair[1]; if (it && it.snap && typeof it.snap === 'object') scrubSnap(it.snap); }); }catch(e){}
  return a0.apply(this, arguments); }; }
{ const r0 = restoreFromObj; restoreFromObj = function(o){
  try{ if (o) scrubImportedItems(o.items); }catch(e){}
  return r0.apply(this, arguments); }; }
