/* ===== 0.9.3.228 · підказка про суперечність у дереві =====
   Суто мовне правило, без медичних знань: фраза заперечує слово («без X», «X не вислуховується», «X немає»),
   а інша фраза того самого розділу це слово стверджує. Нічого не змінює — лише просить перевірити. */
const TC_W = '([а-яіїєґ’\']{4,})';
const TC_NEG = [new RegExp('(?:^|[\\s,(])без\\s+' + TC_W, 'i'), new RegExp(TC_W + '\\s+(?:не\\s+(?:вислуховуєт|вислуховуют|виявл|визнач|пальпу|спостеріга)|немає|відсутн)', 'i')];
const tcStem = w => w.toLowerCase().slice(0, Math.max(4, w.length - 2));
const tcNegated = (text, stem) => TC_NEG.some(re=>{ const m = text.match(re); return m && m[1].toLowerCase().startsWith(stem); });
function tvClash(list){
  const out = [];
  list.forEach(a=>TC_NEG.forEach(re=>{ const m = a.match(re); if (!m) return; const stem = tcStem(m[1]);
    const b = list.find(x=>x !== a && x.toLowerCase().split(/[^а-яіїєґ’']+/).some(w=>w.startsWith(stem)) && !tcNegated(x, stem));
    if (b && !out.some(x=>x[0] === a && x[1] === b)) out.push([a, b]); }));
  return out;
}
const tvClashBox = h('div', {class:'tv-clash', role:'status', hidden:''});
$('#treeView .tv-bar').after(tvClashBox);
TV_HOOKS.draw.push(()=>{
  const rows = [];
  tvTree().forEach(stage=>stage.c.forEach(sec=>{
    const picked = [], walk = n => n.c ? n.c.forEach(walk) : n.on && !n.words && picked.push(n.t);
    sec.c.filter(n=>!n.typed).forEach(walk);
    const s = SECTIONS.find(x=>x.id === sec.id), words = s && tvWords(s);
    if (words) words.el.value.split(/[,.;\n]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>picked.push(x));
    tvClash([...new Set(picked)]).forEach(([a, b])=>rows.push(h('span', {}, 'Перевірте: ' + sec.t + ' — «' + a + '» і «' + b + '».')));
  }));
  tvClashBox.replaceChildren(...rows.slice(0, 5)); tvClashBox.hidden = !rows.length;
});
