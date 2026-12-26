import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { commit as currentCommit, version as currentVersion } from '../src/release.mjs';

const root = resolve(import.meta.dirname, '..');
const tag = 'v0.23.0';
const commit = currentVersion === tag ? currentCommit : 'fedcba0123456789fedcba0123456789fedcba01';
const repository = 'https://github.com/kardynlabs/kardyn-engine';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const outputs = ['README.md', 'src/release.mjs', 'src/page.mjs', 'index.html',
  'evidence/release-v0.23.0.json', 'evidence/source-v0.23.0.json'];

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

async function snapshotDir(directory) {
  const entries = (await readdir(directory, { recursive: true })).sort();
  const files = {};
  for (const entry of entries) {
    const full = join(directory, entry);
    try {
      files[entry] = sha(await readFile(full));
    } catch (error) {
      if (error.code !== 'EISDIR') throw error;
    }
  }
  return files;
}

async function fixture(t) {
  // A nested copy can resolve the installed dependencies without npm or network access.
  const dir = await mkdtemp(join(root, '.test-v023-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of ['scripts', 'src', 'public', 'README.md', 'index.html', 'package.json', 'vite.config.mjs']) {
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
  assert.equal(release.assets.length, 15);
  const run = async (data = release, hash = commit, ...args) => {
    await writeFile(json, JSON.stringify(data));
    return node(dir, 'scripts/release-v023.mjs', '--release-json', json, '--assets-dir', assets, '--commit', hash, ...args);
  };
  const read = name => readFile(join(dir, name), 'utf8');
  const snapshot = () => Promise.all(outputs.map(name => read(name).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  })));
  return { dir, assets, release, run, read, snapshot };
}

const activeForRelease = ['v0.22.0', 'v0.23.0'].includes(currentVersion);

if (!activeForRelease) {
  test('v0.23.0 cutover refuses to downgrade a newer release', async t => {
    const { release, run, snapshot } = await fixture(t);
    const before = await snapshot();
    const result = await run(release, commit, '--check');
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`Unexpected website version: ${currentVersion.replaceAll('.', '\\.')}`));
    assert.deepEqual(await snapshot(), before);
  });
}

if (activeForRelease) {
test('invalid, incomplete or unexpected v0.23.0 releases cannot replace the site', async t => {
  const { assets, release, run, snapshot } = await fixture(t);
  const before = await snapshot();
  const extraWasmSigName = `kardyn-${tag}-wasm32.sig`;
  const extraBytes = Buffer.from('unexpected wasm signature');
  await writeFile(join(assets, extraWasmSigName), extraBytes);
  const extraWasmSig = {
    name: extraWasmSigName,
    size: extraBytes.length,
    browser_download_url: `${repository}/releases/download/${tag}/${extraWasmSigName}`,
    digest: 'sha256:' + sha(extraBytes),
  };
  const extraOtherName = 'extra.txt';
  const extraOtherBytes = Buffer.from('unexpected asset');
  await writeFile(join(assets, extraOtherName), extraOtherBytes);
  const extraOther = {
    name: extraOtherName,
    size: extraOtherBytes.length,
    browser_download_url: `${repository}/releases/download/${tag}/${extraOtherName}`,
    digest: 'sha256:' + sha(extraOtherBytes),
  };
  for (const [label, change, error] of [
    ['draft', { draft: true }, /draft/],
    ['prerelease', { prerelease: true }, /prerelease/],
    ['omitted publication flag', { draft: undefined }, /draft/],
    ['wrong tag', { tag_name: 'v0.22.0' }, /tag_name/],
    ['invalid date', { published_at: '2026-02-30T12:00:00Z' }, /published_at/],
    ['future date', { published_at: '2099-01-01T00:00:00Z' }, /published_at/],
    ['missing timestamp', { published_at: null }, /published_at/],
    ['wrong repository', { html_url: 'https://example.com/' }, /release URL/],
    ['duplicate asset', { assets: [...release.assets, release.assets[0]] }, /Duplicate asset/],
    ['unexpected wasm32 signature', { assets: [...release.assets, extraWasmSig] }, /Unexpected asset: kardyn-v0\.23\.0-wasm32\.sig/],
    ['unexpected extra asset', { assets: [...release.assets, extraOther] }, /Unexpected asset: extra\.txt/],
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

test('local v0.23.0 archive data and checksum files must agree with the release and each other', async t => {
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

test('a blocked index replacement or Vite build failure preserves source files, evidence and dist/ byte-for-byte', async t => {
  const { dir, run, read, snapshot } = await fixture(t);
  const before = await snapshot();
  const distDir = join(dir, 'dist');
  await mkdir(join(distDir, 'assets'), { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<!-- existing dist sentinel -->\n');
  await writeFile(join(distDir, 'assets/sentinel.bin'), Buffer.from([0, 1, 2, 3, 254, 255]));
  const distBefore = await snapshotDir(distDir);

  const index = join(dir, 'index.html');
  await rm(index);
  await mkdir(index);
  const blocked = await run();
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /index\.html/);
  assert.deepEqual(await snapshotDir(distDir), distBefore);
  await rm(index, { recursive: true });
  await writeFile(index, before[3]);
  assert.deepEqual(await snapshot(), before);

  // Staged Vite failure leaves source files and existing dist/ untouched byte-for-byte.
  const originalConfig = await read('vite.config.mjs');
  await writeFile(join(dir, 'vite.config.mjs'), 'export default (() => { throw new Error("forced vite failure"); })();\n');
  const viteFailed = await run();
  assert.equal(viteFailed.status, 1);
  assert.match(viteFailed.stderr, /forced vite failure/);
  assert.deepEqual(await snapshotDir(distDir), distBefore);
  assert.deepEqual(await snapshot(), before);
  await writeFile(join(dir, 'vite.config.mjs'), originalConfig);
});

test('offline v0.23.0 dry run, cutover and repeat in a website copy pass the production site tests', async t => {
  const { dir, release, run, read, snapshot } = await fixture(t);
  for (const name of [
    'tests/site.test.mjs',
    'tests/release-v019.test.mjs',
    'tests/release-v020.test.mjs',
    'tests/release-v021.test.mjs',
    'tests/release-v022.test.mjs',
  ]) {
    await cp(join(root, name), join(dir, name), { recursive: true });
  }
  const before = await snapshot();
  assert.match(success(await run(release, commit, '--check')), /No files written/);
  assert.deepEqual(await snapshot(), before);
  assert.equal(existsSync(join(dir, 'dist/index.html')), false);
  assert.match(success(await run()), /Verified 15 assets/);
  assert.equal(existsSync(join(dir, 'dist/index.html')), true);
  const after = await snapshot();
  const settings = await import(pathToFileURL(join(dir, 'src/release.mjs')));
  assert.equal(settings.version, tag);
  assert.equal(settings.commit, commit);
  assert.equal(settings.thirdPerson3dPreview, undefined);
  assert.equal(settings.thirdPerson3dGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/third-person-3d-starter');
  assert.equal(settings.makeSignalDriftGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/make-signal-drift');
  assert.equal(settings.signalDriftGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/signal-drift');
  assert.equal(settings.signalDriftDemo, 'https://kardynlabs.github.io/kardyn-engine/signal-drift/');
  assert.equal(settings.relayArenaGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/relay-arena');
  assert.equal(settings.inputProfilesGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/input-profiles');
  assert.equal(settings.audioStreamingGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/audio-streaming');
  assert.equal(settings.networkScriptingGuide, 'https://kardynlabs.github.io/docs/v0.23.0/guides/network-scripting');
  assert.deepEqual(settings.platforms.map(p => p.size), ['1.0 MB', '1.1 MB', '1.2 MB', '1.3 MB']);
  const evidence = JSON.parse(await read('evidence/release-v0.23.0.json'));
  const provenance = JSON.parse(await read('evidence/source-v0.23.0.json'));
  assert.equal(evidence.tag_name, tag);
  assert.equal(evidence.assets.length, 15);
  assert.equal(evidence.body, undefined);
  assert.ok(!evidence.assets.some(a => a.name.endsWith('wasm32.sig')));
  assert.equal(provenance.commit, commit);
  assert.equal(provenance.verification.release_api_sha256, sha(await read('published.json')));
  assert.deepEqual(provenance.assets, Object.fromEntries(release.assets.map(a => [a.name, a.digest.slice(7)])));
  const readme = await read('README.md');
  assert.match(readme, /stable Kardyn v0\.23\.0/);
  assert.match(readme, /third-person 3D starter guide/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/upgrade/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/third-person-3d-starter/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/make-signal-drift/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/signal-drift/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/relay-arena/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/input-profiles/);
  assert.match(readme, /https:\/\/kardynlabs\.github\.io\/docs\/v0\.23\.0\/guides\/audio-streaming/);
  assert.match(readme, /evidence\/source-v0\.23\.0\.json/);
  assert.doesNotMatch(readme, /guide\/third-person-3d-starter|In development for v0\.23\.0|\/docs\/v0\.22\.0\/guides\//);
  const html = await read('index.html');
  const builtHtml = await read('dist/index.html');
  for (const markup of [html, builtHtml]) {
    assert.match(markup, /NEW IN v0\.23\.0 \/ THIRD-PERSON 3D STARTER/);
    assert.match(markup, /Build a 3D game\.<br>Let your agent playtest it\./);
    assert.match(markup, /Third-person 3D starter guide/);
    assert.match(markup, /FROM v0\.22\.0 \/ SIGNAL DRIFT STARTER/);
    assert.match(markup, /FROM v0\.21\.0 \/ RELAY ARENA/);
    assert.match(markup, /FROM v0\.20\.0 \/ SIGNAL DRIFT/);
    assert.match(markup, /79 entities inspected down to 3\. 91\.4% smaller snapshot\. 44-tick gold medal\./);
    assert.ok(markup.includes('./images/v023-timed-challenge-poster.webp'));
    assert.ok(markup.includes('./video/v023-gold-medal.mp4'));
    assert.ok(markup.includes('./video/v023-normal-clear.mp4'));
    assert.ok(markup.includes(`${repository}/tree/${commit}/LICENSE`));
    for (const docUrl of [
      'https://kardynlabs.github.io/docs/v0.23.0/guides/third-person-3d-starter',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/make-signal-drift',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/signal-drift',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/upgrade',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/browser',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/relay-arena',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/input-profiles',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/audio-streaming',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/network-scripting',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/top-down-2d',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/project-validation',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/quickstart',
      'https://kardynlabs.github.io/docs/v0.23.0/guides/multiplayer',
      'https://kardynlabs.github.io/docs/v0.23.0/api/',
    ]) {
      assert.ok(markup.includes(docUrl), `Missing doc link: ${docUrl}`);
    }
    assert.doesNotMatch(markup, /guide\/third-person-3d-starter|In development for v0\.23\.0|\/v0\.22\.0\//);
  }
  success(node(dir, 'scripts/generate.mjs', '--check'));
  success(await run());
  assert.deepEqual(await snapshot(), after);
  const otherCommit = commit === '1'.repeat(40) ? '2'.repeat(40) : '1'.repeat(40);
  const changedCommit = await run(release, otherCommit);
  assert.equal(changedCommit.status, 1);
  assert.match(changedCommit.stderr, /promoted release tag commit changed/);
  assert.deepEqual(await snapshot(), after);
  success(node(dir, '--test',
    'tests/site.test.mjs',
    'tests/release-v019.test.mjs',
    'tests/release-v020.test.mjs',
    'tests/release-v021.test.mjs',
    'tests/release-v022.test.mjs'));
  success(node(dir, 'scripts/check-links.mjs', '--local'));
});
}
