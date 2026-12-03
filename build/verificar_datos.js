const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('js/datos-diarios.js', 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const D = sandbox.DatosLiturgicos;

const expected = [];
for (let w = 1; w <= 4; w++) for (const c of 'abc') expected.push(`advent.week${w}.1.${c}`);
for (let w = 1; w <= 5; w++) for (const c of 'abc') expected.push(`lent.week${w}.1.${c}`);
for (let w = 2; w <= 7; w++) for (const c of 'abc') expected.push(`easter.week${w}.1.${c}`);
for (let w = 2; w <= 34; w++) for (const c of 'abc') expected.push(`ordinary.week${w}.1.${c}`);
const specials = [
  'baptism.a','baptism.b','baptism.c',
  'holyFamily.a','holyFamily.b','holyFamily.c',
  'mostHolyTrinity.a','mostHolyTrinity.b','mostHolyTrinity.c',
  'corpusChristi.a','corpusChristi.b','corpusChristi.c',
  'sacredHeartOfJesus.a','sacredHeartOfJesus.b','sacredHeartOfJesus.c',
  'ordinary.week34.1.a','ordinary.week34.1.b','ordinary.week34.1.c'
];
expected.push(...specials);

let missing = 0;
for (const k of expected) {
  const v = D.lecturasDomingos[k];
  if (!v || !v.length) { console.log('MISSING', k); missing++; }
}
console.log(`\nDomingos: ${expected.length - missing}/${expected.length} completos`);

const movExpected = [];
for (const base of ['palm-sunday','holy-thursday','good-friday','easter-sunday','divine-mercy','ascension','pentecost','trinity','corpus-christi','sacred-heart','christ-king','holy-family','baptism']) {
  for (const c of 'abc') movExpected.push(`${base}.${c}`);
}
for (const k of movExpected) {
  const v = D.lecturasMovibles[k];
  if (!v || !v.length) { console.log('MOV MISSING', k); missing++; }
}
console.log(`Movibles: ${movExpected.length - movExpected.filter(k=>!D.lecturasMovibles[k]?.length).length}/${movExpected.length}`);

let ferialMissing = 0;
for (let w = 1; w <= 34; w++) for (let d = 2; d <= 7; d++) for (const c of ['odd','even']) {
  const k = `ordinary.week${w}.${d}.${c}`;
  if (!D.lecturasFeriales[k]) { ferialMissing++; }
}
console.log(`Feriales ordinario faltantes: ${ferialMissing}`);
