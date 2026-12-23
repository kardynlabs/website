import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import sharp from 'sharp';
import { render } from '../src/page.mjs';
import { version, platforms, archive, demos, demoRoot, install } from '../src/release.mjs';
import { enhance } from '../src/enhance.mjs';

const html = render();
const { document } = parseHTML(html);

test('all downloads correspond to published release assets including checksums', async () => {
  const evidence = JSON.parse(await readFile(`evidence/release-${version}.json`, 'utf8'));
  assert.equal(evidence.tag_name, version);
  const assets = new Map(evidence.assets.map(asset => [asset.browser_download_url, asset]));
  const urls = new Set(assets.keys());
  for (const p of platforms) {
    assert.ok(urls.has(archive(p)));
    assert.ok(urls.has(`${archive(p)}.sha256`));
    assert.equal(p.size, `${(assets.get(archive(p)).size / 1000000).toFixed(1)} MB`);
  }
  assert.equal(platforms.length, 4);
  for (const a of document.querySelectorAll('a[href*="/releases/download/"]')) {
    assert.ok(urls.has(a.href), a.href);
  }
});

test('static HTML has substantive accessible content without scripts', () => {
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(document.querySelectorAll('h1').length, 1);
  assert.equal(document.querySelectorAll('main').length, 1);
  assert.ok(document.querySelector('a.skip-link'));
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
  assert.equal(ids.length, new Set(ids).size);
  for (const img of document.querySelectorAll('img')) {
    assert.ok(img.alt.length > 15);
    assert.ok(img.getAttribute('width'));
    assert.ok(img.getAttribute('height'));
  }
  for (const a of document.querySelectorAll('a')) {
    assert.ok(a.textContent.trim() || a.getAttribute('aria-label'));
    const href = a.getAttribute('href');
    assert.ok(href);
    if (href.startsWith('#') && href.length > 1) assert.ok(document.getElementById(href.slice(1)), href);
    assert.ok(!href.startsWith('javascript:'));
  }
  for (const d of demos) assert.ok(document.querySelector(`a[href="${d.href ?? demoRoot + d.id + '/'}"]`));
  assert.ok(document.querySelector('.windows-fallback').textContent.includes(install.windows));
  assert.ok(document.querySelector('[for="install-platform"]'));
});

test('navigation and starter guides link to the published documentation', () => {
  const home = 'https://kardynlabs.github.io/docs/';
  assert.ok(document.querySelector(`header a[href="${home}"]`));
  assert.ok(document.querySelector(`footer a[href="${home}"]`));
  assert.ok(document.querySelector(`.guide-list a[href="${home}${version}/"]`));
  assert.ok(document.querySelector(`.guide-list a[href="${home}${version}/guides/quickstart"]`));
});

test('production assets resolve from an arbitrary hosting subpath without a CDN', async () => {
  const built = parseHTML(await readFile('dist/index.html','utf8')).document;
  const base = new URL('https://example.com/projects/kardyn/');
  for (const el of built.querySelectorAll('[src],link[href]')) {
    const href = el.getAttribute('src') || el.getAttribute('href');
    assert.ok(href.startsWith('./'), href);
    const url = new URL(href, base);
    assert.ok(url.pathname.startsWith('/projects/kardyn/'));
    assert.ok(existsSync(`dist/${href.slice(2)}`), href);
  }
  for (const img of built.querySelectorAll('img[srcset]')) {
    for (const candidate of img.getAttribute('srcset').split(',')) {
      const path = candidate.trim().split(' ')[0];
      assert.ok(existsSync(`dist/${path.slice(2)}`));
    }
  }
  const cssPath = built.querySelector('link[rel="stylesheet"]').getAttribute('href');
  const css = await readFile(`dist/${cssPath.slice(2)}`,'utf8');
  assert.ok(!css.includes('https://'));
  assert.ok(css.includes('prefers-reduced-motion'));
  const jsPath = built.querySelector('script').getAttribute('src');
  assert.ok((await stat(`dist/${jsPath.slice(2)}`)).size < 6000);
  assert.ok((await stat('dist/images/fps-3d-1280.webp')).size < 300000);
  for (const path of ['asset-notices.txt', 'kardyn-license.txt', 'space-grotesk-OFL.txt']) {
    assert.equal(await readFile(`dist/${path}`, 'utf8'), await readFile(`public/${path}`, 'utf8'));
  }
  for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
    const href = match[1].replaceAll(/["']/g, '');
    if (href.startsWith('data:')) continue;
    const url = new URL(href, new URL(cssPath, base));
    assert.ok(url.pathname.startsWith('/projects/kardyn/'), href);
    assert.ok(existsSync(`dist/${url.pathname.slice('/projects/kardyn/'.length)}`), href);
  }
});

test('responsive scene images are valid webp files', async () => {
  for (const scene of ['fps-3d','sanctuary','third-person-3d','flappy-bird','flappy-bird-3d','caldera','sparkshift','soundcheck']) {
    for (const width of [640,1280]) {
      const m = await sharp(`public/images/${scene}-${width}.webp`).metadata();
      assert.equal(m.width,width);
      assert.equal(m.format,'webp');
      assert.equal(m.height,width*9/16);
    }
  }
});

test('platform selection updates install command and clipboard success announces result', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const doc = parseHTML(html).document;
  let copied;
  enhance(doc,{clipboard:{writeText:async value => {copied=value;}}});
  const select = doc.getElementById('install-platform');
  select.querySelector('option[value="unix"]').removeAttribute('selected');
  select.querySelector('option[value="windows"]').setAttribute('selected','');
  select.dispatchEvent(new doc.defaultView.Event('change'));
  assert.equal(doc.getElementById('install-command').textContent,install.windows);
  const copy=doc.querySelector('[data-copy]');
  assert.equal(copy.hidden,false);
  copy.click();
  await Promise.resolve();
  assert.equal(copied,install.windows);
  assert.equal(doc.getElementById('copy-status').textContent,'Install command copied.');
  t.mock.timers.tick(2000);
  assert.equal(copy.textContent,'Copy');
});

test('clipboard unavailable keeps copy hidden; rejected write has an accessible fallback', async () => {
  const doc = parseHTML(html).document;
  enhance(doc,{});
  assert.ok(doc.querySelector('[data-copy]').hidden);
  const other = parseHTML(html).document;
  enhance(other,{clipboard:{writeText:async()=>{throw new Error('denied');}}});
  other.querySelector('[data-copy]').click();
  await Promise.resolve();
  assert.match(other.getElementById('copy-status').textContent,/copy it manually/);
});


test('Soundcheck highlight preserves the hero and demos and pins native feature guides', () => {
  assert.ok(document.querySelector('.hero-scene img').getAttribute('src').includes('fps-3d'));
  const feature = document.querySelector('.release-feature');
  assert.ok(feature.querySelector('img').getAttribute('src').includes('soundcheck'));
  for (const guide of ['soundcheck','audio-mixing','menu-controls','input-profiles']) {
    assert.ok(feature.querySelector(`a[href="https://kardynlabs.github.io/docs/${version}/guides/${guide}"]`));
  }
  assert.ok(feature.textContent.includes('desktop archive'));
  assert.ok(document.querySelector(`a[href="https://kardynlabs.github.io/docs/${version}/api/"]`));
  assert.ok(document.querySelector(`a[href="https://kardynlabs.github.io/docs/${version}/guides/top-down-2d"]`));
  assert.ok(!html.includes('v0.15.0'));
  assert.equal(document.querySelectorAll('.demo-card').length, 4);
});

test('the Sparkshift card opens a playable export under the website base path', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  const links = site.querySelectorAll('a[href="./demo/sparkshift/"]');
  assert.equal(links.length, 2);
  const game = parseHTML(await readFile('dist/demo/sparkshift/index.html', 'utf8')).document;
  assert.equal(game.querySelector('link[rel=canonical]').href,
    new URL(links[0].href, 'https://kardynlabs.github.io/website/').href);
  assert.ok(game.querySelector('canvas#board'));
  for (const id of ['pause', 'music', 'restart']) assert.ok(game.getElementById(id));
  assert.match(game.querySelector('script[type=module]').textContent, /requestAnimationFrame\(frame\)/);
  const image = new URL(game.querySelector('meta[property="og:image"]').content);
  assert.ok(existsSync(image.pathname.replace(/^\/website\//, 'dist/')));
});
