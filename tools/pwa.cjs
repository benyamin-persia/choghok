// A change to any app dependency must change the bytes of sw.js so that
// registration.update() can discover it on a static host.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dir = path.join(__dirname,'../docs/webapp');
const worker = path.join(dir,'sw.js');
const shared = [
  'bird.svg','perch.svg','locale.js','jakarta.woff2','vazir.woff2','vazir.ttf',
  'keystrokes.js','typewriter.mp3','scene.js','turn.js','vendor/three/three.module.js',
  'vendor/three/addons/geometries/RoundedBoxGeometry.js'
];
const files = fs.readdirSync(dir).filter(name=>name!=='sw.js' &&
  /\.(html|webmanifest|css|js|json|wasm|onnx\.pack|woff2|svg|png)$/.test(name))
  .concat(shared.map(name=>'../'+name)).sort();
const source = fs.readFileSync(worker,'utf8').replace(/\r\n/g,'\n');
const block = /const RELEASE = '[^']*';\nconst ASSETS = \[[\s\S]*?\];\n\/\/ End generated list\./;
if (!block.test(source)) throw Error('Missing sw.js release block');
const hash = crypto.createHash('sha256').update(source.replace(block,''));
for(const file of files) {
  const bytes = fs.readFileSync(path.join(dir,file));
  const text = /\.(html|webmanifest|css|js|json|svg)$/.test(file);
  hash.update(file+'\0').update(text?bytes.toString('utf8').replace(/\r\n/g,'\n'):bytes);
}
const version = hash.digest('hex').slice(0,12);
const updated = source.replace(block,
  `const RELEASE = '${version}';\nconst ASSETS = ${JSON.stringify(files,null,2)};\n// End generated list.`);
if (source!==updated) {
  if (process.argv.includes('--check')) throw Error('Run node tools/pwa.cjs to refresh sw.js');
  fs.writeFileSync(worker,updated);
}
console.log('Choghok PWA',version,files.length,'offline resources');
