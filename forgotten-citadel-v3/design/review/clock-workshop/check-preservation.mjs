import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const baseline=JSON.parse(await readFile(resolve(root,'backups/phase0/pre-change-manifest.json'),'utf8'));
const files=baseline.files.filter(f=>f.path.startsWith('uncharted-portfolio/')||f.path.startsWith('forgotten-citadel-v3/public/')||f.path.startsWith('forgotten-citadel-v3/design/blender/')||f.path==='forgotten-citadel-v3/package-lock.json');
const results=[];
for(const f of files){const bytes=await readFile(resolve(root,f.path));const hash=createHash('sha256').update(bytes).digest('hex');results.push({path:f.path,unchanged:hash===f.sha256});}
const result={checkedAt:new Date().toISOString(),baseline:'backups/phase0/pre-change-manifest.json',passed:results.every(r=>r.unchanged),count:results.length,files:results};
await writeFile(new URL('preservation.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({passed:result.passed,checked:result.count}));if(!result.passed)process.exitCode=1;
