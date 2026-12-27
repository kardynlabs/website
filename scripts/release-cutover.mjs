import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, cp, link, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);

export function releaseArchives(tag, platforms) {
  return [...platforms, { triple: 'wasm32', extension: 'tar.gz' }]
    .map(({ triple, extension }) => `kardyn-${tag}-${triple}.${extension}`);
}

export function validateRelease({ tag_name, draft, prerelease, published_at, html_url, assets }, { tag, repository, archives }) {
  const expectedAssets = new Set([
    'kardyn-release.pub',
    ...archives.flatMap(name => name.includes('-wasm32.')
      ? [name, `${name}.sha256`]
      : [name, `${name}.sha256`, name.replace(/\.(tar\.gz|zip)$/, '.sig')]),
  ]);
  assert.equal(tag_name, tag, `Expected tag_name ${tag}`);
  assert.equal(draft, false, 'Expected draft: false');
  assert.equal(prerelease, false, 'Expected prerelease: false');
  assert.equal(html_url, `${repository}/releases/tag/${tag}`, 'Unexpected release URL');
  assert.equal(typeof published_at, 'string', 'Invalid published_at');
  assert.match(published_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/, 'Invalid published_at');
  const published = new Date(published_at);
  assert.ok(published <= Date.now() && published.toISOString().slice(0, 19) === published_at.slice(0, 19),
    'Invalid or future published_at');
  assert.ok(Array.isArray(assets), 'Missing release assets');
  const names = new Set();
  const metadata = assets.map(({ name, size, browser_download_url, digest }) => {
    assert.equal(typeof name, 'string', 'Invalid asset name');
    assert.match(name, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/, 'Invalid asset name');
    assert.ok(!names.has(name), `Duplicate asset: ${name}`);
    names.add(name);
    assert.ok(Number.isSafeInteger(size) && size > 0, `Invalid size: ${name}`);
    assert.equal(browser_download_url, `${repository}/releases/download/${tag}/${name}`, `Invalid URL: ${name}`);
    assert.equal(typeof digest, 'string', `Invalid digest: ${name}`);
    assert.match(digest, /^sha256:[0-9a-f]{64}$/, `Invalid digest: ${name}`);
    return { name, size, browser_download_url, digest };
  });
  assert.ok(names.has('kardyn-release.pub'), 'Missing kardyn-release.pub');
  for (const name of archives) {
    assert.ok(names.has(name), `Missing archive: ${name}`);
    assert.ok(names.has(name + '.sha256'), `Missing checksum: ${name}`);
    if (!name.includes('-wasm32.')) {
      assert.ok(names.has(name.replace(/\.(tar\.gz|zip)$/, '.sig')),
        `Missing signature: ${name}`);
    }
  }
  for (const name of names) {
    assert.ok(expectedAssets.has(name), `Unexpected asset: ${name}`);
  }
  assert.equal(metadata.length, 15, `Expected 15 release assets, got ${metadata.length}`);
  return { tag_name, html_url, published_at, draft, prerelease, assets: metadata };
}

export async function verifyDownloads(directory, assets, archives) {
  const digests = {};
  for (const { name, size, digest } of assets) {
    const path = join(directory, name);
    const file = await stat(path);
    assert.ok(file.isFile() && file.size === size, `Size mismatch: ${name}`);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    digests[name] = hash.digest('hex');
    assert.equal('sha256:' + digests[name], digest, `Digest mismatch: ${name}`);
  }
  for (const name of archives) {
    const sidecar = `${name}.sha256`;
    const checksum = await readFile(join(directory, sidecar));
    assert.equal(createHash('sha256').update(checksum).digest('hex'), digests[sidecar], `Digest mismatch: ${sidecar}`);
    const match = checksum.toString('utf8').trim().match(/^([a-f0-9]{64})(?:[ \t]+\*?(.+))?$/);
    assert.ok(match && match[1] === digests[name] && (!match[2] || match[2] === name),
      `Checksum mismatch: ${name}`);
  }
  return digests;
}

// Fail on source drift before replacing any files.
export function replaceOnce(text, before, after) {
  assert.equal(text.split(before).length, 2, `Expected one occurrence of ${before}`);
  return text.replace(before, () => after);
}

export async function buildAndInstall(root, files, { checkLocalLinks = false } = {}) {
  const stage = await mkdtemp(join(root, '.release-stage-'));
  let keepBackups = false;
  try {
    for (const dir of ['scripts', 'evidence']) await mkdir(join(stage, dir));
    await copyFile(join(root, 'scripts/generate.mjs'), join(stage, 'scripts/generate.mjs'));
    await copyFile(join(root, 'vite.config.mjs'), join(stage, 'vite.config.mjs'));
    await cp(join(root, 'src'), join(stage, 'src'), { recursive: true });
    await cp(join(root, 'public'), join(stage, 'public'), { recursive: true });
    for (const [name, contents] of Object.entries(files)) await writeFile(join(stage, name), contents);
    execFileSync(process.execPath, ['scripts/generate.mjs'], { cwd: stage });
    const vite = join(dirname(require.resolve('vite/package.json')), 'bin/vite.js');
    execFileSync(process.execPath, [vite, 'build'], { cwd: stage });
    if (checkLocalLinks) {
      await copyFile(join(root, 'scripts/check-links.mjs'), join(stage, 'scripts/check-links.mjs'));
      execFileSync(process.execPath, ['scripts/check-links.mjs', '--local'], { cwd: stage });
    }
    // Keep the previous files and dist/ untouched until staging and Vite build both succeed.
    const installed = [];
    const distTarget = join(root, 'dist');
    const distBackup = join(stage, 'dist.previous');
    let distExisted = false;
    try {
      for (const name of [...Object.keys(files), 'index.html']) {
        const target = join(root, name);
        const backup = join(stage, name + '.previous');
        let exists = true;
        try {
          await link(target, backup);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          exists = false;
        }
        await rename(join(stage, name), target);
        installed.push({ target, backup, exists });
      }
      try {
        await rename(distTarget, distBackup);
        distExisted = true;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      await rename(join(stage, 'dist'), distTarget);
    } catch (error) {
      try {
        if (distExisted) await rename(distBackup, distTarget);
        for (const { target, backup, exists } of installed.reverse()) {
          if (exists) await rename(backup, target);
          else await rm(target);
        }
      } catch (rollbackError) {
        keepBackups = true;
        throw new Error(`${error.message}\nRollback failed: ${rollbackError.message}\nBackups: ${stage}`);
      }
      throw error;
    }
  } finally {
    if (!keepBackups) await rm(stage, { recursive: true, force: true });
  }
}
