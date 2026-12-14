// MED-003 (#228): фактори ризику Listeria при бактеріальному менінгіті — чек-лист замість одного поля віку.
// LISTERIA_AGE_PLACEHOLDER — ТИМЧАСОВЕ значення (60, як було в перевірці взаємодій). Клінічний поріг
// уточнює лікар (#228). Змінювати тільки тут; у тексті попереджень і в даних препаратів посилання на цю константу.
const LISTERIA_AGE_PLACEHOLDER = 60;
const LISTERIA_CHECKLIST = [
  'вік понад ' + LISTERIA_AGE_PLACEHOLDER + ' років',
  'імуносупресія або трансплантація',
  'вагітність',
  'місцевий протокол (за локальною настановою)'
];
function listeriaAgeFlag(age){
  const a = Number(String(age).replace(',', '.'));
  return Number.isFinite(a) && a > LISTERIA_AGE_PLACEHOLDER;
}
// Попередження лише за віком: інші фактори з форми не зчитуються, тому їх перевіряє лікар за чек-листом.
function listeriaWarnText(){
  return 'Менінгіт: ' + LISTERIA_CHECKLIST[0] + ' — за чек-листом Listeria (' + LISTERIA_CHECKLIST.slice(1).join('; ') + ') додайте ампіцилін до цефтріаксону (NICE NG240).';
}
