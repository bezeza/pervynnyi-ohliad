/* ===== 0.9.3.219 · дерево фраз, свої бланки й список обстежень — у резервній копії та файлі перенесення =====
   При відновленні додається те, чого тут немає; наявне не чіпається. «Замінити все копією» замінює й їх
   (лише те, що є у файлі). Дані з файлу проходять ті самі перевірки, що й зі сховища. */
const BKD_KEYS = ['po.lexicon', 'po.myblanks', 'po.reflist'];
function bkDefs(){
  const o = {};
  BKD_KEYS.forEach(k=>{ const v = localStorage.getItem(k); if (v && v !== '[]') o[k] = v; });
  return Object.keys(o).length ? o : undefined;
}
function bkParse(defs, k){
  const v = defs && defs[k]; if (typeof v !== 'string' || v.length > 3e6) return null;
  try{ const a = JSON.parse(v); return Array.isArray(a) && a.length ? a : null; }catch(e){ return null; }
}
function bkNames(defs){
  return [bkParse(defs, 'po.lexicon') && 'дерево фраз', bkParse(defs, 'po.myblanks') && 'свої бланки', bkParse(defs, 'po.reflist') && 'список обстежень'].filter(Boolean).join(', ');
}
function bkApply(defs, replace){
  const done = [];
  const lex = bkParse(defs, 'po.lexicon');
  if (lex){
    const inc = lexClean(lex, 1, {n:0});
    /* гілки полів зіставляються за полем, загальні — за назвою */
    const add = replace ? inc : inc.filter(n=>!lexTree.some(x=>n.f ? x.f === n.f : !x.f && x.t === n.t));
    if (add.length){ lexTree = replace ? inc : lexClean([...lexTree, ...add], 1, {n:0}); lexSave(); if (lexRedraw) lexRedraw(); done.push('дерево фраз'); }
  }
  const bl = bkParse(defs, 'po.myblanks');
  if (bl){
    const mine = cbList(), add = replace ? bl : bl.filter(b=>b && !mine.some(x=>x.id === b.id));
    if (add.length){ cbStore(replace ? bl : [...mine, ...add]); cbStore(cbList()); done.push('свої бланки'); }
  }
  const rf = bkParse(defs, 'po.reflist');
  if (rf && (replace || !rfSaved())){ rfSave(rf.filter(x=>typeof x === 'string').slice(0, 60)); done.push('список обстежень'); }
  return done.join(', ');
}
