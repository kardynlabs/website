import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { version as currentVersion } from '../src/release.mjs';

const root = resolve(import.meta.dirname, '..');
const tag = 'v0.19.0';
const commit = 'abcdef0123456789abcdef0123456789abcdef01';
const repository = 'https://github.com/kardynlabs/kardyn-engine';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const outputs = ['README.md', 'src/release.mjs', 'src/page.mjs', 'index.html',
  'evidence/release-v0.19.0.json', 'evidence/source-v0.19.0.json'];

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

async function fixture(t) {
  // A nested copy can resolve the installed dependencies without npm or network access.
  const dir = await mkdtemp(join(root, '.test-v019-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of ['scripts', 'src', 'README.md', 'index.html', 'package.json', 'vite.config.mjs']) {
    await cp(join(root, name), join(dir, name), { recursive: true });
  }
  const assets = join(dir, 'downloads');
  const json = join(dir, 'published.json');
  await mkdir(assets);
  await mkdir(join(dir, 'evidence'));
  const release = {
    tag_name: tag, html_url: `${repository}/releases/tag/${tag}`, draft: false, prerelease: false,
    published_at: '2025-01-01T08:08:20Z', assets: [], body: 'Ignored API field',
  };
  async function add(name, data) {
    const bytes = Buffer.from(data);
    await writeFile(join(assets, name), bytes);
    release.assets.push({
      name, size: bytes.length, browser_download_url: `${repository}/releases/download/${tag}/${name}`,
      digest: 'sha256:' + sha(bytes), download_count: 0,
    });
  }
  await add('kardyn-release.pub', 'fixture public key');
  const targets = ['x86_64-unknown-linux-gnu.tar.gz', 'aarch64-apple-darwin.tar.gz',
    'x86_64-apple-darwin.tar.gz', 'x86_64-pc-windows-msvc.zip', 'wasm32.tar.gz'];
  for (const [i, target] of targets.entries()) {
    const name = `kardyn-${tag}-${target}`;
    const archive = Buffer.alloc(980_000 + i * 110_000, i + 1);
    await add(name, archive);
    await add(name + '.sha256', `${sha(archive)}  ${name}\n`);
    if (!target.startsWith('wasm')) {
      await add(name.replace(/\.(tar\.gz|zip)$/, '.sig'), 'signature');
    }
  }
  const run = async (data = release, hash = commit, ...args) => {
    await writeFile(json, JSON.stringify(data));
    return node(dir, 'scripts/release-v019.mjs', '--release-json', json, '--assets-dir', assets, '--commit', hash, ...args);
  };
  const read = name => readFile(join(dir, name), 'utf8');
  const snapshot = () => Promise.all(outputs.map(name => read(name).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  })));
  return { dir, assets, release, run, read, snapshot };
}

const activeForRelease = ['v0.18.0', 'v0.19.0'].includes(currentVersion);

if (!activeForRelease) {
  test('v0.19.0 cutover refuses to downgrade a newer release', async t => {
    const { release, run, snapshot } = await fixture(t);
    const before = await snapshot();
    const result = await run(release, commit, '--check');
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`Unexpected website version: ${currentVersion.replaceAll('.', '\\.')}`));
    assert.deepEqual(await snapshot(), before);
  });
}

if (activeForRelease) {
test('invalid or incomplete releases cannot replace the site', async t => {
  const { release, run, snapshot } = await fixture(t);
  const before = await snapshot();
  for (const [label, change, error] of [
    ['draft', { draft: true }, /draft/],
    ['prerelease', { prerelease: true }, /prerelease/],
    ['omitted publication flag', { draft: undefined }, /draft/],
    ['wrong tag', { tag_name: 'v0.18.0' }, /tag_name/],
    ['invalid date', { published_at: '2026-02-30T12:00:00Z' }, /published_at/],
    ['missing timestamp', { published_at: null }, /published_at/],
    ['wrong repository', { html_url: 'https://example.com/' }, /release URL/],
    ['duplicate asset', { assets: [...release.assets, release.assets[0]] }, /Duplicate asset/],
  ]) {
    await t.test(label, async () => {
      const result = await run({ ...release, ...change });
      assert.equal(result.status, 1);
      assert.match(result.stderr, error);
    });
  }
  for (const hash of ['a'.repeat(39), 'a'.repeat(41), 'z'.repeat(40)]) {
    assert.match((await run(release, hash)).stderr, /40-hex tag commit/);
  }
  for (const asset of release.assets) {
    const result = await run({ ...release, assets: release.assets.filter(item => item !== asset) });
    assert.equal(result.status, 1, asset.name);
    assert.match(result.stderr, /Missing (archive|signature|checksum|kardyn-release.pub)/);
  }
  for (const [change, error] of [
    [{ size: 0 }, /Invalid size/], [{ size: 3 }, /Size mismatch/],
    [{ browser_download_url: 'https://example.com/archive' }, /Invalid URL/],
    [{ digest: null }, /Invalid digest/], [{ digest: 'sha256:' + '0'.repeat(64) }, /Digest mismatch/],
  ]) {
    const data = structuredClone(release);
    Object.assign(data.assets[1], change);
    assert.match((await run(data)).stderr, error);
  }
  assert.deepEqual(await snapshot(), before);
});

test('local WASM data and checksum files must agree with the release and each other', async t => {
  const { assets, release, run, snapshot } = await fixture(t);
  const before = await snapshot();
  const wasm = release.assets.find(asset => asset.name.endsWith('wasm32.tar.gz'));
  const checksum = release.assets.find(asset => asset.name === wasm.name + '.sha256');
  const wrong = '0'.repeat(64) + '  ' + wasm.name + '\n';
  await writeFile(join(assets, checksum.name), wrong);
  checksum.digest = 'sha256:' + sha(wrong);
  assert.match((await run()).stderr, /Checksum mismatch.*wasm32/);
  await writeFile(join(assets, wasm.name), Buffer.alloc(wasm.size));
  assert.match((await run(release, commit, '--check')).stderr, /Digest mismatch.*wasm32/);
  await rm(join(assets, wasm.name));
  assert.match((await run()).stderr, /ENOENT.*wasm32/);
  assert.deepEqual(await snapshot(), before);
});

test('a blocked index replacement rolls back source changes and new evidence', async t => {
  const { dir, run, snapshot } = await fixture(t);
  const before = await snapshot();
  const index = join(dir, 'index.html');
  await rm(index);
  await mkdir(index);
  const result = await run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /index\.html/);
  await rm(index, { recursive: true });
  await writeFile(index, before[3]);
  assert.deepEqual(await snapshot(), before);
});

test('offline dry run, cutover and repeat in a website copy pass the production site tests', async t => {
  const { dir, release, run, read, snapshot } = await fixture(t);
  for (const name of ['public', 'tests/site.test.mjs']) {
    await cp(join(root, name), join(dir, name), { recursive: true });
  }
  const before = await snapshot();
  assert.match(success(await run(release, commit, '--check')), /No files written/);
  assert.deepEqual(await snapshot(), before);
  assert.match(success(await run()), /Verified 15 assets/);
  const after = await snapshot();
  const settings = await import(pathToFileURL(join(dir, 'src/release.mjs')));
  assert.equal(settings.version, tag);
  assert.equal(settings.commit, commit);
  assert.deepEqual(settings.platforms.map(p => p.size), ['1.0 MB', '1.1 MB', '1.2 MB', '1.3 MB']);
  const evidence = JSON.parse(await read('evidence/release-v0.19.0.json'));
  const provenance = JSON.parse(await read('evidence/source-v0.19.0.json'));
  assert.equal(evidence.tag_name, tag);
  assert.equal(evidence.assets.length, 15);
  assert.equal(evidence.body, undefined);
  assert.equal(provenance.commit, commit);
  assert.equal(provenance.verification.release_api_sha256, sha(await read('published.json')));
  assert.deepEqual(provenance.assets, Object.fromEntries(release.assets.map(a => [a.name, a.digest.slice(7)])));
  assert.match(await read('README.md'), /stable Kardyn v0\.19\.0/);
  assert.doesNotMatch(await read('README.md'), /guide\/workflow-preview|Physical GPU, hardware audio/);
  const html = await read('index.html');
  assert.match(html, /NEW IN v0\.19\.0 \/ DEVELOPER WORKFLOW/);
  assert.ok(html.includes(`${repository}/tree/${commit}/LICENSE`));
  assert.doesNotMatch(html, /guide\/workflow-preview|\/v0\.18\.0\//);
  success(node(dir, 'scripts/generate.mjs', '--check'));
  success(await run());
  assert.deepEqual(await snapshot(), after);
  success(node(dir, join(root, 'node_modules/vite/bin/vite.js'), 'build'));
  success(node(dir, '--test', 'tests/site.test.mjs'));
  success(node(dir, 'scripts/check-links.mjs', '--local'));
});
}
