import { mkdir, copyFile, rm, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const assets = ['index.html', 'styles.css', 'app.js', 'course.js', 'curriculum.js', 'progress.js', 'runner.js', 'python-worker.js', 'favicon.svg'];
const root = fileURLToPath(new URL('../', import.meta.url));
for (let i=0;i<assets.length;i++) {
  if (!assets[i].endsWith('.js')) continue;
  const source = await readFile(`${root}${assets[i]}`,'utf8');
  for (const match of source.matchAll(/from ['"]\.\/([^'"]+)['"]/g)) {
    if (!assets.includes(match[1])) assets.push(match[1]);
  }
}
await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await Promise.all(assets.map(file => copyFile(`${root}${file}`, `${root}dist/${file}`)));
console.log(`Built ${assets.length} static assets in dist/.`);
