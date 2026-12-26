// MED-003 (#228): фактори ризику Listeria при бактеріальному менінгіті — чек-лист замість одного поля віку.
// LISTERIA_AGE_PLACEHOLDER — поріг віку 50 років за рішенням лікаря (#228). Єдине місце в коді, де задано
// вік для Listeria; попередження й примітка препарату беруть значення звідси. Змінювати тільки тут.
const LISTERIA_AGE_PLACEHOLDER = 50;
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
