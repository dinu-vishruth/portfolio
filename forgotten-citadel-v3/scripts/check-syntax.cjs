// Syntax-only fallback diagnostic. Full validation remains `npm run build`.
const fs = require('node:fs');
const path = require('node:path');
const ts = require(process.argv[2] || 'typescript');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(path.join(root, 'src'), { recursive: true })
  .filter(file => /\.tsx?$/.test(file)).map(file => path.join(root, 'src', file));
files.push(path.join(root, 'vite.config.ts'));
let errors = 0;
for (const filename of files) {
  const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const diagnostic of source.parseDiagnostics) {
    errors++;
    console.error(`${path.relative(root, filename)}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`);
  }
}
if (errors) process.exitCode = 1;
else console.log(`PASS: ${files.length} TypeScript/TSX files parse. Syntax only; imports, types, bundle and runtime are not validated.`);
