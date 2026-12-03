const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('js/datos-diarios.js', 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const D = sandbox.DatosLiturgicos;

function p(label, v) { console.log('\n=== ' + label); console.log(JSON.stringify(v, null, 1)); }

p('santoral 01-01', D.santoralFijo['01-01']);
p('santoral 12-08', D.santoralFijo['12-08']);
p('santoral 04-25', D.santoralFijo['04-25']);
p('propias 01-01', D.lecturasPropias['santa-maria-madre-de-dios']);
p('propias 12-25', D.lecturasPropias['la-natividad-del-senor']);
console.log('\npropias keys', Object.keys(D.lecturasPropias));
p('movibles info', D.moviblesInfo);
p('movible pascua', D.lecturasMovibles['easter-sunday.a']);
p('movible ramos a', D.lecturasMovibles['palm-sunday.a']);
p('movible pentecost c', D.lecturasMovibles['pentecost.c']);
p('movible ascension c', D.lecturasMovibles['ascension.c']);
p('movible sagrada familia c', D.lecturasMovibles['holy-family.c']);
p('domingo ord 1 a', D.lecturasDomingos['ordinary.week1.1.a']);
p('domingo ord 9 a', D.lecturasDomingos['ordinary.week9.1.a']);
p('domingo ord 20 b', D.lecturasDomingos['ordinary.week20.1.b']);
p('domingo ord 31 a', D.lecturasDomingos['ordinary.week31.1.a']);
p('domingo adv 1 a', D.lecturasDomingos['advent.week1.1.a']);
p('domingo cuaresma 3 c', D.lecturasDomingos['lent.week3.1.c']);
p('domingo pascua 2 c', D.lecturasDomingos['easter.week2.1.c']);
p('ferial ordinary 1 mon odd', D.lecturasFeriales['ordinary.week1.2.odd']);
p('ferial ordinary 1 mon even', D.lecturasFeriales['ordinary.week1.2.even']);
p('navidad 12-29', D.lecturasNavidad['12-29']);
p('navidad ae-1', D.lecturasNavidad['ae-1']);
