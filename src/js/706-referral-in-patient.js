/* ===== 0.9.3.124 · направлення — у вкладці «Пацієнт і лікар» (лікар 11.11.2026) =====
   «Як на карті стаціонарного хворого»: на титулі 003/о п. 9 «Ким направлений» іде одразу після п. 8 «Місце роботи».
   Тому поля «Госпіталізація», «Який лікар направив», «З якого закладу», «Код закладу за ЄДРПОУ», «№ електронного направлення»
   переносяться з «Анамнезу хвороби» в «Пацієнт і лікар» під «Місце роботи» (лише стаціонар).
   Це ті самі поля (morbi.*): ідентифікатори, збереження, текст (фраза в «Анамнезі хвороби»), бланки 003/о, 066/о, h24 — без змін.
   0.9.3.184: заголовок згорнуто за замовчуванням (клік або Enter відкриває); розгорнуто, якщо поля вже заповнені. Структура DOM та порядок полів без змін. */
{
  const KEYS = ['hosp', 'hospd', 'hospz', 'hospe', 'hospn'];
  const work = document.getElementById('meta_work'), at = work && work.closest('.f');
  const fs = KEYS.map(k=>F('morbi.' + k)).filter(f=>f && f.wrapEl);
  if (at && fs.length === KEYS.length){
    const hd = h('h3', {class:'sub f wide ref-h', 'data-only':'hosp', role:'button', tabindex:'0', 'aria-expanded':'false'},
      'Направлення (п. 9 ф. 003/о) ', h('span', {class:'ref-chev', 'aria-hidden':'true'}, '▸'));
    let after = at; [hd, ...fs.map(f=>f.wrapEl)].forEach(el=>{ after.after(el); after = el; });
    fs.forEach(f=>f.wrapEl.classList.add('ref-f'));
    const refHas = ()=>fs.some(f=>[...f.wrapEl.querySelectorAll('input,select,textarea')].some(x=>x.value));
    let refTouched = false;
    const refSet = on => { hd.classList.toggle('ref-open', on); hd.setAttribute('aria-expanded', on ? 'true' : 'false'); hd.querySelector('.ref-chev').textContent = on ? '▾' : '▸'; };
    const refToggle = ()=>{ refTouched = true; refSet(!hd.classList.contains('ref-open')); };
    hd.addEventListener('click', refToggle);
    hd.addEventListener('keydown', e=>{ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); refToggle(); } });
    refSet(refHas());
    onUpdate('706-referral', ()=>{ hd.hidden = MODE !== 'hosp'; if (!refTouched && refHas()) refSet(true); });
    hd.hidden = MODE !== 'hosp';
  }
}
