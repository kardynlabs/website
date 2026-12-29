import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseHTML } from 'linkedom';
import { commit as currentCommit, docsHome, version as currentVersion } from '../src/release.mjs';

const root = resolve(import.meta.dirname, '..');
const previous = 'v0.23.0';
const tag = 'v0.24.0';
const commit = 'a'.repeat(40);
const future = 'v0.30.1';
const futureCommit = 'b'.repeat(40);
const repository = 'https://github.com/kardynlabs/kardyn-engine';
const api = 'https://api.github.com/repos/kardynlabs/kardyn-engine';
const targets = ['x86_64-unknown-linux-gnu.tar.gz', 'aarch64-apple-darwin.tar.gz',
  'x86_64-apple-darwin.tar.gz', 'x86_64-pc-windows-msvc.zip', 'wasm32.tar.gz'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function node(cwd, ...args) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env });
  assert.ifError(result.error);
  return result;
}

function success(result) {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

function fails(result, pattern) {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, pattern);
}

async function fixture(t) {
  const work = await mkdtemp(join(tmpdir(), 'kardyn-website-release-'));
  t.after(() => rm(work, { recursive: true, force: true }));
  const dir = join(work, 'website');
  await mkdir(dir);
  for (const path of ['package.json', 'vite.config.mjs', 'README.md', 'scripts', 'src', 'public', 'tests', 'evidence']) {
    await cp(join(root, path), join(dir, path), { recursive: true });
  }
  await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  const read = path => readFile(join(dir, path), 'utf8');
  const write = (path, contents) => writeFile(join(dir, path), contents);
  if (currentVersion !== previous) {
    const stableCommit = JSON.parse(await read(`evidence/source-${previous}.json`)).commit;
    await write('src/release.mjs', (await read('src/release.mjs')).replace(currentVersion, previous).replace(currentCommit, stableCommit));
    await write('README.md', (await read('README.md')).replaceAll(currentVersion, previous));
  }
  success(node(dir, 'scripts/generate.mjs'));
  await mkdir(join(dir, 'dist'));
  await write('dist/previous.txt', 'previous build sentinel');
  const snapshot = async () => {
    const contents = {};
    for (const path of ['README.md', 'index.html', 'src/release.mjs', 'src/page.mjs', 'evidence', 'dist']) {
      const absolute = join(dir, path);
      const entries = ['evidence', 'dist'].includes(path)
        ? (await readdir(absolute, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile())
          .map(entry => join(entry.parentPath, entry.name))
        : [absolute];
      for (const file of entries) contents[file.slice(dir.length + 1)] = sha256(await readFile(file));
    }
    return contents;
  };
  return { work, dir, read, write, snapshot };
}

async function releaseInputs(dir, version = tag, pinnedCommit = commit) {
  const input = join(dir, version);
  const downloads = join(input, 'downloads');
  await mkdir(downloads, { recursive: true });
  const releaseFile = join(input, 'release.json');
  const refFile = join(input, 'ref.json');
  const release = {
    tag_name: version, html_url: `${repository}/releases/tag/${version}`,
    draft: false, prerelease: false, published_at: '2025-01-01T12:00:00Z',
    target_commitish: 'main', assets: [],
  };
  const ref = {
    ref: `refs/tags/${version}`, url: `${api}/git/refs/tags/${version}`,
    object: { type: 'commit', sha: pinnedCommit, url: `${api}/git/commits/${pinnedCommit}` },
  };
  async function add(name, data) {
    const bytes = Buffer.from(data);
    await writeFile(join(downloads, name), bytes);
    release.assets.push({
      name, size: bytes.length, digest: `sha256:${sha256(bytes)}`,
      browser_download_url: `${repository}/releases/download/${version}/${name}`,
    });
  }
  await add('kardyn-release.pub', 'public key fixture');
  for (const [index, target] of targets.entries()) {
    const name = `kardyn-${version}-${target}`;
    const bytes = Buffer.alloc(980_000 + index * 110_000, index + 1);
    await add(name, bytes);
    await add(`${name}.sha256`, `${sha256(bytes)}  ${name}\n`);
    if (!target.startsWith('wasm32.')) await add(name.replace(/\.(zip|tar\.gz)$/, '.sig'), 'signature fixture');
  }
  assert.equal(release.assets.length, 15);
  const save = async () => {
    await writeFile(releaseFile, JSON.stringify(release));
    await writeFile(refFile, JSON.stringify(ref));
  };
  const run = (...args) => node(dir, 'scripts/release.mjs', '--tag', version, '--commit', pinnedCommit,
    '--release-json', releaseFile, '--tag-ref-json', refFile, '--assets-dir', downloads, ...args);
  await save();
  return { run, save, release, releaseFile, ref, refFile, input, downloads };
}

test('offline v0.24.0 cutover and a later release pin the verified inputs and preserve the 3D showcase', async t => {
  const { work, dir, read, snapshot } = await fixture(t);
  const input = await releaseInputs(dir);
  const before = await snapshot();
  assert.match(success(input.run('--check')), /tag commit and 15 assets.*No files written/);
  assert.deepEqual(await snapshot(), before);
  const original = parseHTML(await read('index.html')).document;
  assert.equal(original.querySelector('#road-to-1-0 .eyebrow').textContent, 'In development for v0.24.0');
  assert.match(original.querySelector('.release-link').textContent, /v0\.23\.0 \/ STABLE/);

  assert.match(success(input.run()), /Website and dist\/ regenerated/);
  const after = await snapshot();
  assert.deepEqual(JSON.parse(await read(`evidence/release-${tag}.json`)).assets, input.release.assets);
  const evidence = JSON.parse(await read(`evidence/source-${tag}.json`));
  assert.equal(evidence.commit, commit);
  assert.equal(evidence.tag, tag);
  assert.equal(evidence.verification.release_api_sha256, sha256(await readFile(input.releaseFile)));
  assert.equal(evidence.verification.tag_ref_api_sha256, sha256(await readFile(input.refFile)));
  assert.equal(evidence.verification.archive_checksums, true);
  assert.deepEqual(evidence.assets, Object.fromEntries(input.release.assets.map(asset => [asset.name, asset.digest.slice(7)])));
  assert.match(await read('README.md'), /stable Kardyn v0\.24\.0/);
  assert.match(await read('README.md'), /docs\/v0\.24\.0\/guides\/upgrade/);
  assert.match(await read('src/release.mjs'), /size: '1\.0 MB'/);
  const page = parseHTML(await read('dist/index.html')).document;
  const compatibility = page.querySelector('#road-to-1-0');
  assert.equal(compatibility.querySelector('.eyebrow').textContent, 'NEW IN v0.24.0 / COMPATIBILITY');
  assert.ok(compatibility.querySelector(`a[href="${docsHome}${tag}/guides/upgrade"]`));
  assert.match(page.querySelector('.release-link').href, /\/releases\/tag\/v0\.24\.0$/);
  assert.ok(page.querySelector(`a[href="${repository}/tree/${commit}/LICENSE"]`));
  const showcase = page.querySelector('#v023-preview');
  assert.equal(showcase.querySelector('.eyebrow').textContent, 'FROM v0.23.0 / THIRD-PERSON 3D STARTER');
  assert.deepEqual([...showcase.querySelectorAll('video source')].map(source => source.getAttribute('src')),
    ['./video/v023-gold-medal.mp4', './video/v023-normal-clear.mp4']);
  assert.ok(showcase.querySelector(`a[href="${docsHome}${tag}/guides/third-person-3d-starter"]`));
  assert.ok(page.querySelector('a[href="#v023-preview"]'));
  success(node(dir, 'scripts/generate.mjs', '--check'));
  success(node(dir, '--test', 'tests/site.test.mjs', 'tests/release-v023.test.mjs'));
  success(input.run());
  assert.deepEqual(await snapshot(), after);

  // Stand in for the coordinated docs build, including the SDK the existing checker compares.
  const docs = join(work, 'docs');
  const builtDocs = join(docs, 'site/.vitepress/dist');
  for (const link of page.querySelectorAll(`a[href^="${docsHome}"]`)) {
    const url = new URL(link.href);
    const route = url.pathname.slice(new URL(docsHome).pathname.length);
    const path = join(builtDocs, route && !route.endsWith('/') ? `${route}.html` : `${route}index.html`);
    await mkdir(dirname(path), { recursive: true });
    const checklist = route === 'guide/road-to-1-0'
      ? '<h2 id="beta-compatibility-checks">Beta compatibility checks</h2>' : '';
    await writeFile(path, `<main id="VPContent"><h1>Fixture documentation</h1>${checklist}</main>`);
  }
  const sdk = join(builtDocs, 'sdk', tag, 'kardyn.d.ts');
  for (const path of [sdk, join(docs, 'vendor', tag, 'kardyn.d.ts')]) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, 'export interface FixtureSdk {}\n');
  }
  assert.match(success(node(dir, 'scripts/check-links.mjs', '--local', '--docs')), /v0\.24\.0 SDK/);
  const roadmap = join(builtDocs, 'guide/road-to-1-0.html');
  const complete = await readFile(roadmap, 'utf8');
  await writeFile(roadmap, complete + `<a href="${repository}/releases/tag/v1.0.0-beta">Preview</a>`);
  fails(node(dir, 'scripts/check-links.mjs', '--local', '--docs'), /Preview mismatch/);
  await writeFile(roadmap, complete.replace('id="beta-compatibility-checks"', ''));
  fails(node(dir, 'scripts/check-links.mjs', '--local', '--docs'), /#beta-compatibility-checks/);
  await writeFile(roadmap, complete);
  await writeFile(sdk, 'mismatched SDK');
  fails(node(dir, 'scripts/check-links.mjs', '--local', '--docs'), /deep-equal/);
  await rm(join(builtDocs, tag, 'guides/upgrade.html'));
  fails(node(dir, 'scripts/check-links.mjs', '--local', '--docs'), /upgrade\.html/);

  const changedCommit = await releaseInputs(dir, tag, futureCommit);
  fails(changedCommit.run(), /promoted release tag commit changed/);
  assert.deepEqual(await snapshot(), after);
  const later = await releaseInputs(dir, future, futureCommit);
  const annotatedSha = 'c'.repeat(40);
  const annotated = {
    sha: annotatedSha, url: `${api}/git/tags/${annotatedSha}`, tag: future, object: later.ref.object,
  };
  const annotatedPath = join(later.input, 'tag-object.json');
  later.ref.object = { type: 'tag', sha: annotatedSha, url: annotated.url };
  await later.save();
  await writeFile(annotatedPath, JSON.stringify({ ...annotated, sha: 'd'.repeat(40) }));
  fails(later.run(), /Supply --tag-object-json/);
  fails(later.run('--tag-object-json', annotatedPath), /object SHA mismatch/);
  await writeFile(annotatedPath, JSON.stringify(annotated));
  success(later.run('--tag-object-json', annotatedPath));
  assert.match(await read('src/release.mjs'), /export const version = 'v0\.30\.1'/);
  assert.match(await read('dist/index.html'), /FROM v0\.24\.0 \/ COMPATIBILITY/);
  const laterEvidence = JSON.parse(await read(`evidence/source-${future}.json`));
  assert.equal(laterEvidence.commit, futureCommit);
  assert.deepEqual(laterEvidence.verification.tag_object_api_sha256, [sha256(await readFile(annotatedPath))]);
  success(node(dir, '--test', 'tests/site.test.mjs'));
  fails(input.run('--check'), /Cannot downgrade/);
});

test('the stability release links native recovery to its versioned guide', async t => {
  const { dir, read } = await fixture(t);
  success((await releaseInputs(dir)).run());
  success((await releaseInputs(dir, 'v0.25.0', futureCommit)).run());
  const site = parseHTML(await read('dist/index.html')).document;
  assert.match(site.querySelector('.release-link').textContent, /Native save recovery/);
  assert.ok(site.querySelector(`#road-to-1-0 a[href="${docsHome}v0.25.0/guides/upgrade"]`));
  success(node(dir, '--test', 'tests/site.test.mjs'));
});

test('the performance release links to its own measurements', async t => {
  const { dir, read } = await fixture(t);
  success((await releaseInputs(dir)).run());
  success((await releaseInputs(dir, 'v0.26.0', futureCommit)).run());
  const site = parseHTML(await read('dist/index.html')).document;
  assert.match(site.querySelector('.release-link').textContent, /GPU instancing/);
  assert.ok(site.querySelector(`#road-to-1-0 a[href="${docsHome}v0.26.0/guides/upgrade"]`));
  success(node(dir, '--test', 'tests/site.test.mjs'));
});

test('desktop exports link to the packaging guide', async t => {
  const { dir, read } = await fixture(t);
  success((await releaseInputs(dir)).run());
  success((await releaseInputs(dir, 'v0.27.0', futureCommit)).run());
  const site = parseHTML(await read('dist/index.html')).document;
  assert.match(site.querySelector('.release-link').textContent, /web package checks/);
  assert.ok(site.querySelector(`#road-to-1-0 a[href="${docsHome}v0.27.0/guides/upgrade"]`));
  success(node(dir, '--test', 'tests/site.test.mjs'));
});

test('diagnostics link to the project checks', async t => {
  const { dir, read } = await fixture(t);
  success((await releaseInputs(dir)).run());
  success((await releaseInputs(dir, 'v0.28.0', futureCommit)).run());
  const site = parseHTML(await read('dist/index.html')).document;
  assert.match(site.querySelector('.release-link').textContent, /SDK checks/);
  assert.ok(site.querySelector(`#road-to-1-0 a[href="${docsHome}v0.28.0/guides/upgrade"]`));
  success(node(dir, '--test', 'tests/site.test.mjs'));
});

test('validation links to the replay and soak guide', async t => {
  const { dir, read } = await fixture(t);
  success((await releaseInputs(dir)).run());
  success((await releaseInputs(dir, 'v0.29.0', futureCommit)).run());
  const site = parseHTML(await read('dist/index.html')).document;
  assert.match(site.querySelector('.release-link').textContent, /extended simulation checks/);
  assert.ok(site.querySelector(`#road-to-1-0 a[href="${docsHome}v0.29.0/guides/upgrade"]`));
  success(node(dir, '--test', 'tests/site.test.mjs'));
});

test('every public asset is required and its downloaded bytes must match the published digest', async t => {
  const { dir, snapshot } = await fixture(t);
  const { run, save, release, downloads } = await releaseInputs(dir);
  const before = await snapshot();
  const original = release.assets;
  for (const asset of original) {
    release.assets = original.filter(item => item !== asset);
    await save();
    fails(run(), /Missing (archive|checksum|signature|kardyn-release\.pub)/);

    release.assets = original;
    await save();
    const path = join(downloads, asset.name);
    const bytes = await readFile(path);
    const corrupt = Buffer.from(bytes);
    corrupt[0] ^= 1;
    await writeFile(path, corrupt);
    fails(run(), /Digest mismatch/);
    await writeFile(path, bytes);
  }

  const checksums = original.filter(asset => asset.name.endsWith('.sha256'));
  for (const asset of checksums) {
    const archive = asset.name.slice(0, -'.sha256'.length);
    const checksum = original.find(item => item.name === archive).digest.slice(7);
    const path = join(downloads, asset.name);
    const bytes = await readFile(path);
    const saved = { ...asset };
    for (const wrong of [`${'0'.repeat(64)}  ${archive}\n`, `${checksum}  wrong-archive\n`]) {
      await writeFile(path, wrong);
      Object.assign(asset, { size: Buffer.byteLength(wrong), digest: `sha256:${sha256(wrong)}` });
      await save();
      fails(run(), /Checksum mismatch/);
    }
    await writeFile(path, bytes);
    Object.assign(asset, saved);
  }
  assert.deepEqual(await snapshot(), before);
});

test('invalid publication, asset metadata, or tag evidence leaves the site intact', async t => {
  const { dir, snapshot } = await fixture(t);
  const { run, save, release, ref } = await releaseInputs(dir);
  const before = await snapshot();
  const asset = release.assets[0];
  const extras = { ...asset, name: `kardyn-${tag}-wasm32.sig`,
    browser_download_url: `${repository}/releases/download/${tag}/kardyn-${tag}-wasm32.sig` };
  for (const [record, change, error] of [
    [release, { draft: true }, /draft/],
    [release, { prerelease: true }, /prerelease/],
    [release, { published_at: null }, /published_at/],
    [release, { published_at: '2099-01-01T00:00:00Z' }, /published_at/],
    [release, { tag_name: previous }, /tag_name/],
    [release, { html_url: 'https://example.net/' }, /release URL/],
    [release, { assets: [...release.assets, extras] }, /Unexpected asset/],
    [release, { assets: [...release.assets, asset] }, /Duplicate asset/],
    [asset, { browser_download_url: 'https://example.net/' }, /Invalid URL/],
    [asset, { size: asset.size + 1 }, /Size mismatch/],
    [asset, { digest: null }, /Invalid digest/],
    [ref, { ref: `refs/tags/${previous}` }, /Unexpected tag ref/],
    [ref, { url: `${api}/git/refs/heads/main` }, /tag ref URL/],
    [ref.object, { sha: futureCommit }, /does not match --commit/],
    [ref.object, { url: `${api}/git/commits/${futureCommit}` }, /tag commit URL/],
  ]) {
    const saved = { ...record };
    Object.assign(record, change);
    await save();
    fails(run(), error);
    Object.assign(record, saved);
  }
  assert.deepEqual(await snapshot(), before);
});

test('a staging link failure preserves the website, evidence and previous build', async t => {
  const { dir, read, write, snapshot } = await fixture(t);
  const { run } = await releaseInputs(dir);
  await write('src/page.mjs', (await read('src/page.mjs')).replace('href="./asset-notices.txt"', 'href="./missing.txt"'));
  const before = await snapshot();
  fails(run(), /missing\.txt/);
  assert.deepEqual(await snapshot(), before);
  assert.ok(!(await readdir(dir)).some(name => name.startsWith('.release-')));
});
