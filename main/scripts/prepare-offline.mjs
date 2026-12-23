import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const staticFiles = await readdir('out/_next/static', { recursive: true, withFileTypes: true });
const chunks = staticFiles.filter((entry) => entry.isFile()).map((entry) =>
  '/' + (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^out\//, '')
).sort();
const worker = await readFile('out/sw.js', 'utf8');
const revision = createHash('sha256').update(chunks.join('\n')).update(worker).digest('hex').slice(0, 12);
await writeFile('out/sw.js', worker.replace('"__BUILD_REVISION__"', JSON.stringify(revision))
  .replace('["__NEXT_CHUNKS__"]', JSON.stringify(chunks)));

