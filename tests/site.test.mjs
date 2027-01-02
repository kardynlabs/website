import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import sharp from 'sharp';
import record from '../src/preview.json' with { type: 'json' };
import { previewFooter, render } from '../src/page.mjs';
import * as releaseMeta from '../src/release.mjs';
const { version, platforms, archive, demos, demoRoot, install, browserGuide, upgradeGuide, docsHome, source, commit } = releaseMeta;
import { enhance, enhanceDemos } from '../src/enhance.mjs';

const html = render();
const { document } = parseHTML(html);

test('all downloads correspond to published release assets including checksums', async () => {
  const evidence = JSON.parse(await readFile(`evidence/release-${version}.json`, 'utf8'));
  assert.equal(evidence.tag_name, version);
  assert.equal(evidence.draft, false);
  assert.equal(evidence.prerelease, false);
  const assets = new Map(evidence.assets.map(asset => [asset.browser_download_url, asset]));
  const urls = new Set(assets.keys());
  for (const p of platforms) {
    assert.ok(urls.has(archive(p)));
    assert.ok(urls.has(`${archive(p)}.sha256`));
    assert.ok(document.querySelector(`.download-card a[href="${archive(p)}"]`));
    assert.ok(document.querySelector(`.download-card .checksum[href="${archive(p)}.sha256"]`));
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

test('the production landing page labels compatibility according to the stable release', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  const roadmap = site.querySelector('main #road-to-1-0');
  assert.ok(roadmap);
  assert.equal(roadmap.getAttribute('aria-labelledby'), roadmap.querySelector('h2').id);
  assert.ok(roadmap.querySelector('a[href="https://kardynlabs.github.io/docs/guide/road-to-1-0"]'));
  if (version === 'v0.23.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'In development for v0.24.0');
    assert.match(roadmap.textContent, /Stable downloads and installers stay on v0\.23\.0\./);
    assert.equal(roadmap.querySelector(`a[href="${upgradeGuide}"]`), null);
  } else if (version === 'v0.29.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'NEW IN v0.29.0 / VALIDATION');
    assert.match(roadmap.textContent, /5,184,000 ticks/);
    assert.ok(roadmap.querySelector('a[href="https://github.com/kardynlabs/kardyn-engine/issues/85"]'));
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
  } else if (version === 'v0.28.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'NEW IN v0.28.0 / DIAGNOSTICS');
    assert.match(roadmap.textContent, /kardyn doctor/);
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
  } else if (version === 'v0.27.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'NEW IN v0.27.0 / PACKAGING');
    assert.match(roadmap.textContent, /launches the game twice/);
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
  } else if (version === 'v0.26.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'NEW IN v0.26.0 / PERFORMANCE');
    assert.match(roadmap.textContent, /4,096 entities/);
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
  } else if (version === 'v0.25.0') {
    assert.equal(roadmap.querySelector('.eyebrow').textContent, 'NEW IN v0.25.0 / STABILITY');
    assert.match(roadmap.textContent, /Back up the whole save directory/);
    assert.match(roadmap.textContent, /Conflicting edits stop recovery/);
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
  } else {
    const label = version === 'v0.24.0' ? 'NEW IN' : 'FROM';
    assert.equal(roadmap.querySelector('.eyebrow').textContent, `${label} v0.24.0 / COMPATIBILITY`);
    assert.ok(roadmap.querySelector(`a[href="${upgradeGuide}"]`));
    assert.match(roadmap.textContent, /optional metadata upgrade/);
    assert.match(roadmap.textContent, /kardyn upgrade my-game --json/);
    assert.match(roadmap.textContent, /kardyn\.project\.bak/);
    assert.match(roadmap.textContent, /kardyn validate my-game --target desktop/);
    assert.match(roadmap.textContent, /--target web/);
    assert.doesNotMatch(roadmap.textContent, /In development for v0\.24\.0/);
  }
  assert.equal(site.getElementById('install-command').textContent, install.unix);
  assert.equal(site.querySelector('.windows-fallback code').textContent, install.windows);
});

test('preview links stay separate from stable installation', () => {
  assert.doesNotMatch(version, /-(?:beta|rc)/);
  const beta = document.querySelector('#beta-compatibility');
  if (!version.startsWith('v0.')) return assert.equal(beta, null);
  const checklist = record?.tag === 'v1.0.0-rc' && version === record.stable
    ? 'release-candidate-rehearsal' : 'beta-compatibility-checks';
  assert.ok(beta.querySelector(`a[href="${releaseMeta.roadmapGuide}#${checklist}"]`));
  if (record && version === record.stable) {
    assert.ok(beta.querySelector(`a[href="${releaseMeta.repository}/releases/tag/${record.tag}"]`));
  } else {
    assert.match(beta.textContent, /In development for v1\.0\.0-beta/);
    assert.doesNotMatch(html, /\/releases\/(?:tag|download)\/v1\.0\.0-(?:beta|rc)/);
  }
});

test('beta and RC records cannot change stable downloads or survive stable 1.0', () => {
  const stable = 'v0.29.0';
  for (const tag of ['v1.0.0-beta', 'v1.0.0-rc']) {
    const files = ['kardyn-release.pub'];
    for (const { triple, extension } of [...platforms, { triple: 'wasm32', extension: 'tar.gz' }]) {
      const base = `kardyn-${tag}-${triple}`;
      files.push(base + '.' + extension, base + '.' + extension + '.sha256');
      if (triple !== 'wasm32') files.push(base + '.sig');
    }
    const sha256 = Object.fromEntries(files.map(name => [name, 'a'.repeat(64)]));
    const data = { tag, stable, commit: 'b'.repeat(40), published: '2025-01-01T00:00:00Z', sha256 };
    const footer = previewFooter(data, stable);
    if (tag === 'v1.0.0-rc') {
      assert.ok(footer.includes(releaseMeta.roadmapGuide + "#release-candidate-rehearsal"));
      assert.match(footer, /stable or beta project.*verify your saves/);
      assert.doesNotMatch(footer, /in development/);
    } else {
      assert.match(footer, /release candidate is in development/);
    }
    assert.ok(footer.includes(releaseMeta.repository + '/releases/tag/' + tag));
    assert.doesNotMatch(footer, /releases\/download|install\.sh|install\.ps1/);
    assert.equal(previewFooter(data, 'v1.0.0'), '');
    assert.doesNotMatch(previewFooter(data, 'v0.28.0'), /releases\/tag/);
    for (const patch of [{ tag: 'v1.0.0' }, { commit: 'bad' }, { sha256: {} }, { published: 'bad' }]) {
      assert.throws(() => previewFooter({ ...data, ...patch }, stable), /Invalid preview/);
    }
    sha256['kardyn-' + tag + '-wasm32.tar.gz'] = 'bad';
    assert.throws(() => previewFooter(data, stable), /Invalid preview assets/);
  }
});

test('production assets resolve from an arbitrary hosting subpath without a CDN', async () => {
  const built = parseHTML(await readFile('dist/index.html','utf8')).document;
  const base = new URL('https://example.com/projects/kardyn/');
  for (const el of built.querySelectorAll('[src],[poster],link[href]')) {
    const href = el.getAttribute('src') || el.getAttribute('poster') || el.getAttribute('href');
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
  for (const scene of ['fps-3d','sanctuary','third-person-3d','flappy-bird','flappy-bird-3d','caldera','sparkshift','soundcheck','signal-drift']) {
    for (const width of [640,1280]) {
      const m = await sharp(`public/images/${scene}-${width}.webp`).metadata();
      assert.equal(m.width,width);
      assert.equal(m.format,'webp');
      assert.equal(m.height,width*9/16);
    }
  }
  const poster = await sharp('public/images/v023-timed-challenge-poster.webp').metadata();
  assert.equal(poster.width, 1280);
  assert.equal(poster.height, 720);
  assert.equal(poster.format, 'webp');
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


test('Soundcheck highlight preserves the FPS demo and pins native feature guides', () => {
  assert.ok(document.querySelector('.demo-card img[src*="fps-3d"]').getAttribute('src').includes('fps-3d'));
  assert.match(document.querySelector('.demo-card img[src*="fps-3d"]').getAttribute('alt'), /industrial dock/i);
  const feature = document.querySelector('.release-feature');
  assert.ok(feature.querySelector('img').getAttribute('src').includes('soundcheck'));
  for (const guide of ['soundcheck','audio-mixing','menu-controls','input-profiles']) {
    assert.ok(feature.querySelector(`a[href="https://kardynlabs.github.io/docs/v0.16.0/guides/${guide}"]`));
  }
  assert.ok(feature.textContent.includes('desktop archive'));
  assert.ok(document.querySelector(`a[href="https://kardynlabs.github.io/docs/${version}/api/"]`));
  assert.ok(document.querySelector(`a[href="https://kardynlabs.github.io/docs/${version}/guides/top-down-2d"]`));
  assert.ok(!html.includes('v0.15.0'));
  assert.equal(document.querySelectorAll('.demo-card').length, 5);
});

test('stable release copy, metadata and installers agree on the published version', () => {
  assert.match(version, /^v\d+\.\d+\.\d+$/);
  assert.ok(document.querySelector('.release-link').textContent.includes(`${version} / STABLE`));
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
    assert.ok(document.querySelector(selector).content.includes(`stable ${version}`));
  }
  const raw = `https://raw.githubusercontent.com/kardynlabs/kardyn-engine/${version}`;
  assert.equal(install.unix, `curl -fsSL ${raw}/install.sh | KARDYN_VERSION=${version} sh`);
  assert.equal(install.windows, `$env:KARDYN_VERSION="${version}"; irm ${raw}/install.ps1 | iex`);
  const native = document.querySelector('.multiplayer-feature');
  assert.match(native.textContent, /two to eight players/);
  assert.match(native.textContent, /FROM v0\.17\.0/);
  assert.ok(native.querySelector(`a[href="${docsHome}${version}/guides/multiplayer"]`));
});

test('released browser player separates crossplay, hardware checks and physics limits', () => {
  const browser = document.getElementById('browser-player');
  const label = version === 'v0.18.0' ? 'NEW IN' : 'FROM';
  assert.equal(browser.querySelector('.eyebrow').textContent, `${label} v0.18.0 / BROWSER PLAYER`);
  assert.match(browser.textContent, /WebSocket to a native host/);
  assert.match(browser.textContent, /web\/sparkshift\.html and the web assets in the wasm32 archive/);
  assert.match(browser.textContent, /executable from a native archive/);
  assert.match(browser.textContent, /separate from the hosted single-player Sparkshift maze/);
  const footer = browser.querySelector('.preview-footer').textContent;
  if (version === 'v0.18.0') {
    assert.match(footer, /Physical GPU, hardware audio and mobile verification remain pending/);
    assert.match(footer, /headless Chromium with software rendering/);
  } else {
    assert.match(footer, /AMD RDNA 2.*Chrome.*WebGPU.*WebGL/);
    assert.match(footer, /Apple M3 Pro.*Chrome.*Safari 26\.6\.2.*WebGPU.*WebGL/);
    assert.match(footer, /Firefox Canvas fallback/);
    assert.match(footer, /Safari.*file-backed WAV decoding/);
    assert.match(footer, /Sparkshift.*Linux.*macOS.*separate machines.*Tailscale/);
    assert.match(footer, /audible speaker checks.*graphical Firefox.*hardware WebGL.*mobile verification.*pending/i);
    assert.match(footer, /JavaScript physics remains an approximation/);
  }
  assert.match(browser.textContent, /separate JavaScript solver/);
  assert.match(browser.textContent, /Mesh colliders use bounds/);
  assert.match(browser.textContent, /bounded substeps/);
  assert.equal(browserGuide, `https://kardynlabs.github.io/docs/${version}/guides/browser`);
  assert.equal(upgradeGuide, `https://kardynlabs.github.io/docs/${version}/guides/upgrade`);
  assert.ok(browser.querySelector(`a[href="${browserGuide}"]`));
  assert.ok(browser.querySelector(`a[href="${upgradeGuide}"]`));
  assert.ok(!html.includes('guide/browser-preview'));
  assert.doesNotMatch(browser.textContent, /in development/i);
  assert.match(document.getElementById('play').textContent, /Sparkshift is a single-player maze chase/);
});

test('Relay Garden links to the preview until the developer workflow ships', () => {
  const workflow = document.getElementById('workflow-preview');
  assert.match(workflow.textContent, /Clone Relay Garden or scaffold/i);
  assert.match(workflow.textContent, /kardyn validate.*broken assets.*scenes.*prefabs.*meshes.*script imports/);
  assert.match(workflow.textContent, /headless replay/);
  assert.match(workflow.textContent, /Verify the desktop package and its executable/);
  assert.match(workflow.textContent, /browser and native exports.*--force.*stages.*fails.*last working build stays intact/);
  const label = workflow.querySelector('.eyebrow').textContent;
  const links = [...workflow.querySelectorAll('a')].map(link => link.href);
  if (version === 'v0.18.0') {
    assert.equal(label, 'In development for v0.19.0');
    assert.deepEqual(links, ['https://kardynlabs.github.io/docs/guide/workflow-preview']);
    const stable = parseHTML(html).document;
    stable.getElementById('workflow-preview').remove();
    assert.doesNotMatch(stable.documentElement.outerHTML, /v0\.19\.0/);
  } else {
    const expectedLabel = version === 'v0.19.0'
      ? 'NEW IN v0.19.0 / DEVELOPER WORKFLOW'
      : 'FROM v0.19.0 / DEVELOPER WORKFLOW';
    assert.equal(label, expectedLabel);
    assert.deepEqual(links, ['upgrade', 'top-down-2d', 'project-validation'].map(guide => `${docsHome}${version}/guides/${guide}`));
    assert.doesNotMatch(html, /guide\/workflow-preview|In development for v0\.19\.0/);
    assert.doesNotMatch(workflow.textContent, /Stable downloads and installers/);
  }
});

test('v0.20.0 highlight stays separate in preview and promotes cleanly on cutover', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  const preview = site.getElementById('v020-preview');
  assert.equal(preview.getAttribute('aria-labelledby'), preview.querySelector('h2').id);
  assert.match(preview.textContent, /Signal Drift.*desktop and web/);
  assert.match(preview.textContent, /original multi-scene vertical slice.*title screen.*settings.*arcade arena.*pause menu.*save.*rematch/);
  assert.match(preview.textContent, /Web Audio.*synthesize.*frequency_hz.*revolute.*fixed.*distance.*joints/);
  assert.match(preview.textContent, /Browser multiplayer.*standard web exports.*\?ws=\.\.\..*game scripts.*kardyn host.*world\.network/);
  const links = [...preview.querySelectorAll('a')].map(link => link.href);
  if (version === 'v0.19.0') {
    assert.equal(preview.querySelector('.eyebrow').textContent, 'In development for v0.20.0');
    assert.match(preview.textContent, /Stable downloads and installers stay on v0\.19\.0/);
    assert.equal(releaseMeta.v020Preview, 'https://kardynlabs.github.io/docs/guide/v020-preview');
    assert.deepEqual(links, [releaseMeta.v020Preview]);
    preview.remove();
    assert.doesNotMatch(site.documentElement.outerHTML, /v0\.20\.0|guide\/v020-preview/);
  } else {
    const expectedLabel = version === 'v0.20.0'
      ? 'NEW IN v0.20.0 / SIGNAL DRIFT'
      : 'FROM v0.20.0 / SIGNAL DRIFT';
    assert.equal(preview.querySelector('.eyebrow').textContent, expectedLabel);
    assert.equal(releaseMeta.v020Preview, undefined);
    assert.equal(releaseMeta.signalDriftDemo, 'https://kardynlabs.github.io/kardyn-engine/signal-drift/');
    assert.equal(releaseMeta.networkScriptingGuide, `${docsHome}${version}/guides/network-scripting`);
    assert.deepEqual(links, [releaseMeta.signalDriftDemo, upgradeGuide, browserGuide, releaseMeta.networkScriptingGuide]);
    const featuredCard = site.querySelector('#play .demo-card.demo-card-featured');
    assert.ok(featuredCard);
    const expectedCardLabel = version === 'v0.20.0'
      ? 'NEW IN v0.20.0 / 2D ARCADE'
      : 'FROM v0.20.0 / 2D ARCADE';
    assert.equal(featuredCard.querySelector('.eyebrow').textContent, expectedCardLabel);
    const cardLinks = featuredCard.querySelectorAll(`a[href="${releaseMeta.signalDriftDemo}"]`);
    assert.equal(cardLinks.length, 3);
    const cardImage = featuredCard.querySelector('img');
    assert.equal(cardImage.getAttribute('src'), './images/signal-drift-1280.webp');
    assert.match(cardImage.getAttribute('srcset'), /\.\/images\/signal-drift-640\.webp 640w/);
    assert.match(cardImage.getAttribute('srcset'), /\.\/images\/signal-drift-1280\.webp 1280w/);
    assert.doesNotMatch(html, /guide\/v020-preview|In development for v0\.20\.0/);
    assert.doesNotMatch(preview.textContent, /Stable downloads and installers|will use|will support|will connect/);
  }
});

test('v0.21.0 highlight stays separate in preview and promotes cleanly on cutover', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  const preview = site.getElementById('v021-preview');
  assert.ok(preview);
  assert.equal(preview.getAttribute('aria-labelledby'), preview.querySelector('h2').id);
  assert.match(preview.textContent, /macOS IOKit HID controller backend/);
  assert.match(preview.textContent, /PCM WAV.*stream = true.*bounded HTTP Range requests/);
  assert.match(preview.textContent, /Relay Arena.*four-player scripted multiplayer.*kardyn host --players 4.*\?ws=/);
  const links = [...preview.querySelectorAll('a')].map(link => link.href);
  if (version === 'v0.20.0') {
    assert.equal(preview.querySelector('.eyebrow').textContent, 'In development for v0.21.0');
    assert.match(preview.textContent, /Stable downloads and installers stay on v0\.20\.0/);
    assert.equal(releaseMeta.v021Preview, 'https://kardynlabs.github.io/docs/guide/v021-preview');
    assert.deepEqual(links, [releaseMeta.v021Preview]);

    assert.ok(site.querySelector('.release-link').textContent.includes('v0.20.0 / STABLE'));
    assert.ok(site.querySelector('.header-download').textContent.includes('Get v0.20.0'));
    assert.equal(site.getElementById('install-command').textContent, install.unix);
    assert.equal(site.querySelector('.windows-fallback code').textContent, install.windows);
    for (const link of site.querySelectorAll('#download a[href*="/releases/"]')) {
      assert.equal(link.href.match(/\/releases\/(?:tag|download)\/([^/]+)/)?.[1], 'v0.20.0');
    }

    preview.remove();
    assert.doesNotMatch(site.documentElement.outerHTML, /v0\.21\.0|guide\/v021-preview/);
  } else {
    const expectedLabel = version === 'v0.21.0'
      ? 'NEW IN v0.21.0 / RELAY ARENA'
      : 'FROM v0.21.0 / RELAY ARENA';
    assert.equal(preview.querySelector('.eyebrow').textContent, expectedLabel);
    assert.equal(releaseMeta.v021Preview, undefined);
    assert.equal(releaseMeta.relayArenaGuide, `${docsHome}${version}/guides/relay-arena`);
    assert.equal(releaseMeta.inputProfilesGuide, `${docsHome}${version}/guides/input-profiles`);
    assert.equal(releaseMeta.audioStreamingGuide, `${docsHome}${version}/guides/audio-streaming`);
    assert.deepEqual(links, [
      upgradeGuide,
      releaseMeta.relayArenaGuide,
      releaseMeta.inputProfilesGuide,
      releaseMeta.audioStreamingGuide,
    ]);
    assert.doesNotMatch(html, /guide\/v021-preview|In development for v0\.21\.0/);
    assert.doesNotMatch(preview.textContent, /Stable downloads and installers|Upcoming work|is in development|will stream/);
  }
});

test('featured Signal Drift card and v0.22.0 highlight stay separate in preview and promote cleanly on cutover', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  assert.equal(site.querySelectorAll('a a').length, 0);

  const featuredCard = site.querySelector('#play .demo-card.demo-card-featured');
  assert.ok(featuredCard);
  assert.equal(featuredCard.tagName, 'ARTICLE');
  const actionLinks = [...featuredCard.querySelectorAll('.demo-actions a')];
  assert.equal(actionLinks.length, 2);
  assert.equal(actionLinks[0].textContent.trim(), 'Play Signal Drift');
  assert.equal(actionLinks[0].href, releaseMeta.signalDriftDemo);
  assert.equal(actionLinks[1].textContent.trim(), 'Starter template');
  assert.equal(actionLinks[1].href, releaseMeta.makeSignalDriftGuide);

  const preview = site.getElementById('v022-preview');
  assert.ok(preview);
  assert.equal(preview.getAttribute('aria-labelledby'), preview.querySelector('h2').id);
  assert.equal(preview.querySelector('h2').innerHTML, 'Signal Drift<br>in a few seconds.');
  assert.match(preview.textContent, /kardyn init my-game --template signal-drift/);
  assert.match(preview.textContent, /scaffold, verify, and export a playable three-scene game in a few seconds/);
  assert.match(preview.textContent, /Validate assets, verify deterministic replays, and export a playable web build in a few seconds/);
  const links = [...preview.querySelectorAll('a')].map(link => link.href);

  if (version === 'v0.21.0') {
    assert.equal(releaseMeta.makeSignalDriftGuide, 'https://kardynlabs.github.io/docs/guide/make-signal-drift');
    assert.equal(preview.querySelector('.eyebrow').textContent, 'In development for v0.22.0');
    assert.match(preview.querySelector('.preview-footer').textContent, /Stable downloads and installers stay on v0\.21\.0\./);
    assert.deepEqual(links, [releaseMeta.makeSignalDriftGuide]);

    assert.ok(site.querySelector('.release-link').textContent.includes('v0.21.0 / STABLE'));
    assert.ok(site.querySelector('.header-download').textContent.includes('Get v0.21.0'));
    assert.equal(site.getElementById('install-command').textContent, install.unix);
    assert.equal(site.querySelector('.windows-fallback code').textContent, install.windows);
    for (const link of site.querySelectorAll('a[href*="/releases/"]')) {
      assert.equal(link.href.match(/\/releases\/(?:tag|download)\/([^/]+)/)?.[1], 'v0.21.0');
    }

    preview.remove();
    assert.doesNotMatch(site.documentElement.outerHTML, /v0\.22\.0/);
  } else {
    const expectedLabel = version === 'v0.22.0'
      ? 'NEW IN v0.22.0 / SIGNAL DRIFT STARTER'
      : 'FROM v0.22.0 / SIGNAL DRIFT STARTER';
    assert.equal(preview.querySelector('.eyebrow').textContent, expectedLabel);
    assert.equal(releaseMeta.makeSignalDriftGuide, `${docsHome}${version}/guides/make-signal-drift`);
    assert.equal(releaseMeta.signalDriftGuide, `${docsHome}${version}/guides/signal-drift`);
    assert.deepEqual(links, [
      releaseMeta.makeSignalDriftGuide,
      upgradeGuide,
      releaseMeta.signalDriftGuide,
    ]);
    assert.equal(preview.querySelector('.preview-footer a').textContent.trim(), 'Signal Drift in a few seconds');
    assert.doesNotMatch(html, /guide\/make-signal-drift|In development for v0\.22\.0/);
    assert.doesNotMatch(preview.textContent, /Stable downloads and installers|Upcoming work/);
  }
});

test('v0.23.0 third-person 3D starter preview stays separate in development and promotes cleanly on cutover', async () => {
  const site = parseHTML(await readFile('dist/index.html', 'utf8')).document;
  const preview = site.getElementById('v023-preview');
  assert.ok(preview);
  assert.equal(preview.getAttribute('aria-labelledby'), preview.querySelector('h2').id);
  assert.equal(preview.querySelector('h2').innerHTML, 'Build a 3D game.<br>Let your agent playtest it.');
  assert.match(preview.textContent, /kardyn init my-game --template third-person-3d/);
  assert.match(preview.textContent, /Beacon 03.*rigged glTF character.*Jolt 3D physics/);
  assert.match(preview.textContent, /assets\/courier\.glb.*5 replays.*\.mcp\.json.*AGENTS\.md/);
  assert.match(preview.textContent, /Entity-filtered inspect and step trim 79-entity snapshots/);
  assert.match(preview.textContent, /1-second medal threshold \(44-tick ability combo vs 110-tick melee clear\).*60 Hz/);
  assert.doesNotMatch(preview.textContent, /negative/i);

  assert.match(preview.textContent, /79 entities inspected down to 3\. 91\.4% smaller snapshot\. 44-tick gold medal\./);
  assert.match(preview.textContent, /CUSTOMIZATION DEMONSTRATION \/ 1-SECOND TIMED CHALLENGE/);
  assert.match(preview.textContent, /stock third-person 3D starter does not bundle the medal rule/i);
  assert.match(preview.textContent, /both stock combat replays clear the mission cleanly/i);
  assert.match(preview.textContent, /1-second \(60-tick\) gold-medal threshold.*44-tick ability combo.*110-tick melee clear/i);

  const videos = [...preview.querySelectorAll('video')];
  assert.equal(videos.length, 2);
  for (const video of videos) {
    assert.ok(video.hasAttribute('controls'));
    assert.equal(video.getAttribute('preload'), 'none');
    assert.ok(video.hasAttribute('playsinline'));
  }
  assert.equal(videos[0].getAttribute('poster'), './images/v023-timed-challenge-poster.webp');
  assert.equal(videos[0].querySelector('source')?.getAttribute('src'), './video/v023-gold-medal.mp4');
  assert.equal(videos[1].querySelector('source')?.getAttribute('src'), './video/v023-normal-clear.mp4');
  for (const mediaPath of [
    'dist/images/v023-timed-challenge-poster.webp',
    'dist/video/v023-gold-medal.mp4',
    'dist/video/v023-normal-clear.mp4',
  ]) {
    assert.ok((await stat(mediaPath)).size > 0, mediaPath);
  }

  const links = [...preview.querySelectorAll('a')].map(link => link.href);

  if (version === 'v0.22.0') {
    assert.equal(releaseMeta.thirdPerson3dPreview, 'https://kardynlabs.github.io/docs/guide/third-person-3d-starter');
    assert.equal(preview.querySelector('.eyebrow').textContent, 'In development for v0.23.0');
    assert.match(preview.querySelector('.preview-footer').textContent, /Stable downloads and installers stay on v0\.22\.0\./);
    assert.equal(preview.querySelector('.preview-footer a').textContent.trim(), 'Read the v0.23.0 3D starter preview');
    assert.deepEqual(links, [releaseMeta.thirdPerson3dPreview]);

    assert.ok(site.querySelector('.release-link').textContent.includes('v0.22.0 / STABLE'));
    assert.ok(site.querySelector('.header-download').textContent.includes('Get v0.22.0'));
    assert.equal(site.getElementById('install-command').textContent, install.unix);
    assert.equal(site.querySelector('.windows-fallback code').textContent, install.windows);
    for (const link of site.querySelectorAll('a[href*="/releases/"]')) {
      assert.equal(link.href.match(/\/releases\/(?:tag|download)\/([^/]+)/)?.[1], 'v0.22.0');
    }

    preview.remove();
    assert.doesNotMatch(site.documentElement.outerHTML, /v0\.23\.0|guide\/third-person-3d-starter/);
  } else {
    const expectedLabel = version === 'v0.23.0'
      ? 'NEW IN v0.23.0 / THIRD-PERSON 3D STARTER'
      : 'FROM v0.23.0 / THIRD-PERSON 3D STARTER';
    assert.equal(preview.querySelector('.eyebrow').textContent, expectedLabel);
    assert.equal(releaseMeta.thirdPerson3dPreview, undefined);
    assert.equal(releaseMeta.thirdPerson3dGuide, `${docsHome}${version}/guides/third-person-3d-starter`);
    assert.deepEqual(links, [releaseMeta.thirdPerson3dGuide, upgradeGuide]);
    assert.doesNotMatch(html, /guide\/third-person-3d-starter|In development for v0\.23\.0/);
    assert.doesNotMatch(preview.textContent, /Stable downloads and installers|Upcoming work/);
  }
});

test('only the compatibility section can link to the verified preview tag', () => {
  const preview = version === 'v0.29.0' && record
    ? document.querySelector(`#beta-compatibility a[href="${releaseMeta.repository}/releases/tag/${record.tag}"]`)
    : null;
  for (const link of document.querySelectorAll('a[href*="/releases/"]')) {
    if (link === preview) continue;
    assert.equal(link.href.match(/\/releases\/(?:tag|download)\/([^/]+)/)?.[1], version);
  }
  assert.ok(document.querySelector(`#download a[href$="/${version}/kardyn-${version}-wasm32.tar.gz"]`));
  assert.equal(document.getElementById('install-command').textContent, install.unix);
  assert.equal(document.querySelector('.windows-fallback code').textContent, install.windows);
});

test('release evidence pins the tag commit and verified published assets', async () => {
  const evidence = JSON.parse(await readFile(`evidence/release-${version}.json`, 'utf8'));
  const provenance = JSON.parse(await readFile(`evidence/source-${version}.json`, 'utf8'));
  assert.match(commit, /^[a-f0-9]{40}$/);
  assert.equal(source, `https://github.com/kardynlabs/kardyn-engine/tree/${commit}`);
  assert.equal(provenance.commit, commit);
  assert.equal(provenance.tag, version);
  assert.equal(provenance.published_at, evidence.published_at);
  assert.equal(provenance.verification.asset_digests, true);
  assert.match(provenance.verification.release_api_sha256, /^[a-f0-9]{64}$/);
  if (version === 'v0.18.0') {
    assert.equal(provenance.verification.native_signatures, true);
    assert.equal(provenance.verification.hardware, 'pending');
    assert.equal(provenance.verification.tag_commit_api_sha256.length, 64);
  } else {
    assert.equal(provenance.verification.archive_checksums, true);
    if (provenance.verification.tag_ref_api_sha256) {
      assert.match(provenance.verification.tag_ref_api_sha256, /^[a-f0-9]{64}$/);
      assert.ok(Array.isArray(provenance.verification.tag_object_api_sha256));
      for (const hash of provenance.verification.tag_object_api_sha256) assert.match(hash, /^[a-f0-9]{64}$/);
    } else {
      assert.equal(provenance.verification.hardware, 'partial');
    }
  }
  for (const asset of evidence.assets) {
    assert.match(asset.digest, /^sha256:[a-f0-9]{64}$/);
    assert.equal(provenance.assets[asset.name], asset.digest.slice(7));
  }
  const names = new Set(evidence.assets.map(asset => asset.name));
  const archives = platforms.map(p => archive(p).split('/').at(-1));
  if (version !== 'v0.18.0') archives.push(`kardyn-${version}-wasm32.tar.gz`);
  for (const name of archives) {
    assert.ok(names.has(name) && names.has(name + '.sha256'), name);
    if (name.includes('-wasm32.')) {
      assert.ok(!names.has(name.replace(/\.tar\.gz$/, '.sig')), `Unexpected wasm signature: ${name}`);
    } else {
      assert.ok(names.has(name.replace(/\.(tar\.gz|zip)$/, '.sig')), name);
    }
  }
  assert.ok(names.has('kardyn-release.pub'));
  if (!['v0.18.0', 'v0.19.0'].includes(version)) assert.equal(evidence.assets.length, 15);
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

test('hero illustration, home logo and sharing card use the brand assets', async () => {
  assert.match(document.querySelector('.header .brand img').getAttribute('src'), /brand\/kardyn-on-dark.svg$/);
  assert.match(document.querySelector('.hero-art').getAttribute('alt'), /illustration/i);
  assert.equal(document.querySelector('[property="og:image"]').getAttribute('content'),
    'https://kardynlabs.github.io/website/brand/social.png');
  for (const width of [960, 1774]) {
    assert.equal((await sharp(`dist/brand/threshold-${width}.webp`).metadata()).width, width);
  }
});

test('all demos work without scripting and filters announce visible games', () => {
  const { document: doc } = parseHTML(html);
  const group = doc.querySelector('.game-filter');
  assert.ok(group.hidden);
  assert.equal(doc.querySelectorAll('.demo-card:not([hidden])').length, 5);
  enhanceDemos(doc);
  assert.ok(!group.hidden);
  for (const [dimension, count] of [['2D', 3], ['3D', 2], ['all', 5]]) {
    const button = group.querySelector(`[data-filter="${dimension}"]`);
    button.click();
    assert.deepEqual([...group.querySelectorAll('[aria-pressed="true"]')], [button]);
    const visible = doc.querySelectorAll('.demo-card:not([hidden])');
    assert.equal(visible.length, count);
    assert.ok([...visible].every(card => dimension === 'all' || card.dataset.dimension === dimension));
    assert.equal(doc.getElementById('demo-count').textContent, `Showing ${count} games.`);
  }
});
