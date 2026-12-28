/* ===== 0.9.3.227 · щоденник у дереві: що змінилось проти минулого запису =====
   Порівнюємо відмітки з останнім записом журналу: «нове» — зʼявилось, «було» — знято. */
const tvLast = () => DOC === 'shch' && DIARIES.length ? DIARIES[DIARIES.length - 1].data : null;
function tvWas(field, n){
  const last = tvLast(), [sid, fid] = field.split('.'); if (!last || !DSEC.includes(sid)) return null;
  const s = SECTIONS.find(x=>x.id === sid), f = s && s.fields.find(x=>x.id === fid); if (!f) return null;
  if (n.words) return tvRe(n.t).test(String(last.f[n.words] || ''));
  if (f.type === 'sel'){ const i = f.opts.findIndex(o=>g(String(O(o).l || O(o).t || '')) === n.t); return i < 0 ? null : String(last.f[f.el.id]) === String(i); }
  const i = f.opts.findIndex(o=>g(String(O(o).t || '')) === n.t); return i < 0 || !f.chips[i].id ? null : !!last.c[f.chips[i].id];
}
TV_HOOKS.tree.push(full=>{
  if (!tvLast()) return full;
  const walk = (n, field) => {
    if (n.typed) return n;
    if (n.c) return Object.assign({}, n, {c:n.c.map(x=>walk(x, field || n.id))});
    const was = tvWas(field, n);
    return was === null || was === !!n.on ? n : Object.assign({}, n, {cls:n.on ? 'lf-new' : 'lf-gone', tag:n.on ? 'нове' : 'було'});
  };
  /* «Часті» й «Мої шаблони» — гілки без розділів, їх не порівнюємо */
  return full.map(stage=>stage.id[0] === '~' ? stage : Object.assign({}, stage, {c:stage.c.map(sec=>Object.assign({}, sec, {c:sec.c.map(f=>walk(f, ''))}))}));
});
const tvLike = h('button', {type:'button', class:'btn sm', 'data-tv':'like', hidden:'', onclick:()=>{ likePrevious(); tvDraw(); }}, 'Як минулий запис');
$('#treeView .tv-bar').append(tvLike);
TV_HOOKS.draw.push(()=>{ tvLike.hidden = !tvLast(); });
