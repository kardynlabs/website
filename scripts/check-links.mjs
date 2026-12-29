import record from '../src/preview.json' with { type: 'json' };
import { activePreview } from '../src/preview.mjs';
import { render } from '../src/page.mjs';
import { docsHome, install, repository, version } from '../src/release.mjs';
import { parseHTML } from 'linkedom';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';

// Check the generated site's files and fragments without starting a server.
if (process.argv.includes('--local')) {
  const root = resolve('dist');
  const files = await readdir(root, { recursive: true });
  let checked = 0;
  const docs = process.argv.includes('--docs') ? resolve('../docs/site/.vitepress/dist') : null;
  const routes = new Set();
  for (const file of files.filter(file => file.endsWith('.html'))) {
    const path = resolve(root, file);
    const page = parseHTML(await readFile(path, 'utf8')).document;
    for (const element of page.querySelectorAll('a[href], [src], [poster], link[href]')) {
      const href = element.getAttribute('src') ?? element.getAttribute('poster') ?? element.getAttribute('href');
      if (docs && href.startsWith(docsHome)) {
        const url = new URL(href);
        const route = decodeURIComponent(url.pathname.slice(new URL(docsHome).pathname.length));
        const fileName = !route || route.endsWith('/') ? route + 'index.html' : route + '.html';
        const dest = resolve(docs, fileName);
        assert.ok(dest.startsWith(docs + sep), href);
        const page = parseHTML(await readFile(dest, 'utf8')).document;
        assert.ok(page.querySelector('#VPContent h1')?.textContent.trim(), `Missing docs content at ${href}`);
        if (url.hash) assert.ok(page.getElementById(decodeURIComponent(url.hash.slice(1))), href);
        routes.add(route);
      }
      if (/^(https?:|data:|mailto:|tel:)/.test(href)) continue;
      const url = new URL(href, `https://local.invalid/${file}`);
      let target = resolve(root, `.${decodeURIComponent(url.pathname)}`);
      assert.ok(target === root || target.startsWith(root + sep), href);
      if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
      await stat(target);
      if (url.hash && target.endsWith('.html')) {
        const destination = target === path ? page : parseHTML(await readFile(target, 'utf8')).document;
        assert.ok(destination.getElementById(decodeURIComponent(url.hash.slice(1))), `${file}: ${href}`);
      }
      checked++;
    }
    for (const element of page.querySelectorAll('[srcset]')) {
      for (const candidate of element.getAttribute('srcset').split(',')) {
        await stat(resolve(dirname(path), candidate.trim().split(/\s+/)[0]));
        checked++;
      }
    }
  }
  if (docs) {
    assert.ok(routes.has(version + '/'), 'Missing link to the stable documentation');
    const preview = activePreview(record, version);
    const roadmap = parseHTML(await readFile(resolve(docs, 'guide/road-to-1-0.html'), 'utf8')).document;
    const landing = parseHTML(await readFile(resolve(root, 'index.html'), 'utf8')).document;
    for (const tag of ['v1.0.0-beta', 'v1.0.0-rc']) {
      const selector = `a[href="${repository}/releases/tag/${tag}"]`;
      for (const page of [landing, roadmap]) {
        assert.equal(Boolean(page.querySelector(selector)), preview?.tag === tag, `Preview mismatch for ${tag}`);
      }
    }
    if (preview) assert.ok(roadmap.querySelector(`a[href="${repository}/tree/${preview.commit}"]`));
    const sdk = await readFile(resolve(docs, 'sdk', version, 'kardyn.d.ts'));
    assert.deepEqual(sdk, await readFile(resolve('../docs/vendor', version, 'kardyn.d.ts')));
    console.log(`PASS ${routes.size} documentation routes and ${version} SDK.`);
  }
  console.log(`PASS ${checked} local links, assets and fragments across ${files.filter(file => file.endsWith('.html')).length} HTML pages.`);
  process.exit(0);
}
const doc = parseHTML(render()).document;
const urls = [...new Set([
  ...[...doc.querySelectorAll('a[href^="https:"]')].map(a=>a.href.split('#')[0]),
  ...Object.values(install).flatMap(command => command.match(/https:\/\/[^\s]+/g) ?? []),
])];
let failed = 0;
for (let start=0;start<urls.length;start+=5) {
  await Promise.all(urls.slice(start,start+5).map(async url=>{
    try {
      const result = await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(20000)});
      console.log(`${result.status} ${url}`);
      if (!result.ok) failed++;
    } catch(error) { console.error(`${error.message} ${url}`); failed++; }
  }));
}
if(failed) process.exitCode=1;
