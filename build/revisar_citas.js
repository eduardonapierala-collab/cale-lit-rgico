const fs = require('fs');
const vm = require('vm');
const s = {};
vm.createContext(s);
vm.runInContext(fs.readFileSync('js/datos-diarios.js', 'utf8'), s);
const D = s.DatosLiturgicos;

const problems = [];
const seen = new Set();
function check(path, c) {
  if (typeof c !== 'string') return;
  const flags = [];
  if (/\(R[.,:]/.test(c)) flags.push('R');
  if (/Leitura|Proclama|Livro|Evangelho de|Salmo resp/i.test(c)) flags.push('titulo');
  if (/\band\b/i.test(c)) flags.push('and');
  if (!/^[1-3]?\s?[A-ZÁÉÍÓÚ][\wÁÉÍÓÚáéíóú.]*\s+\d/.test(c)) flags.push('inicio');
  if (flags.length) {
    const key = path + '|' + c;
    if (!seen.has(key)) {
      seen.add(key);
      problems.push(`${path} [${flags.join(',')}] => ${c}`);
    }
  }
}
function walk(obj, path) {
  if (Array.isArray(obj)) {
    if (obj.length === 2 && typeof obj[0] === 'string' && ['p', 's', 'sg', 'e'].includes(obj[0])) {
      check(path, obj[1]);
      return;
    }
    obj.forEach((v, i) => walk(v, `${path}[${i}]`));
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) walk(v, `${path}.${k}`);
  }
}
walk(D, 'D');
console.log('avisos:', problems.length);
console.log(problems.slice(0, 80).join('\n'));
