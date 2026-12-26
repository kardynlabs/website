import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, cp, link, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { commit, docsHome, platforms, repository, version } from '../src/release.mjs';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
const tag = 'v0.23.0';
const previous = 'v0.22.0';
const archives = [...platforms, { triple: 'wasm32', extension: 'tar.gz' }]
  .map(({ triple, extension }) => `kardyn-${tag}-${triple}.${extension}`);
const expectedAssets = new Set([
  'kardyn-release.pub',
  ...archives.flatMap(name => name.includes('-wasm32.')
    ? [name, `${name}.sha256`]
    : [name, `${name}.sha256`, name.replace(/\.(tar\.gz|zip)$/, '.sig')]),
]);
assert.equal(expectedAssets.size, 15, 'Expected 15-asset v0.23.0 release layout');

function validateRelease({ tag_name, draft, prerelease, published_at, html_url, assets }) {
  assert.equal(tag_name, tag, 'Expected tag_name v0.23.0');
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

async function verifyDownloads(directory, assets) {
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
    const checksum = (await readFile(join(directory, name + '.sha256'), 'utf8')).trim();
    const match = checksum.match(/^([a-f0-9]{64})(?:[ \t]+\*?(.+))?$/);
    assert.ok(match && match[1] === digests[name] && (!match[2] || match[2] === name),
      `Checksum mismatch: ${name}`);
  }
  return digests;
}

// Fail on source drift before replacing any files.
function replaceOnce(text, before, after) {
  assert.equal(text.split(before).length, 2, `Expected one occurrence of ${before}`);
  return text.replace(before, () => after);
}

function releaseModule(text, newCommit, assets) {
  text = replaceOnce(text, `export const version = '${version}'`, `export const version = '${tag}'`);
  text = replaceOnce(text, `export const commit = '${commit}'`, `export const commit = '${newCommit}'`);
  for (const [i, { triple, extension, size }] of platforms.entries()) {
    const bytes = assets.find(asset => asset.name === archives[i]).size;
    const prefix = `triple: '${triple}', extension: '${extension}', size: '`;
    text = replaceOnce(text, prefix + size, prefix + (bytes / 1_000_000).toFixed(1) + ' MB');
  }
  if (version === previous) {
    text = replaceOnce(text,
      'export const thirdPerson3dPreview = `${docsHome}guide/third-person-3d-starter`;',
      'export const thirdPerson3dGuide = `${docsHome}${version}/guides/third-person-3d-starter`;');
  }
  return text;
}

function promotePage(text) {
  text = replaceOnce(text, 'thirdPerson3dPreview,', 'thirdPerson3dGuide,');
  text = replaceOnce(text, 'Signal Drift starter template and web workflow.',
    'Third-person 3D starter and compact MCP playtesting.');
  text = replaceOnce(text,
    'the Signal Drift starter template and customize-to-web workflow',
    'the third-person 3D starter template, compact MCP playtesting, and native desktop export');
  text = replaceOnce(text, 'NEW IN ${version} / SIGNAL DRIFT STARTER', 'FROM v0.22.0 / SIGNAL DRIFT STARTER');
  text = replaceOnce(text,
    'Kardyn ${version} adds the Signal Drift starter template so you can scaffold, verify, and export a playable three-scene game in a few seconds.',
    'Kardyn v0.22.0 added the Signal Drift starter template so you can scaffold, verify, and export a playable three-scene game in a few seconds.');
  text = replaceOnce(text, 'In development for v0.23.0', 'NEW IN ${version} / THIRD-PERSON 3D STARTER');
  text = replaceOnce(text,
    'Upcoming work for v0.23.0 ships <code>kardyn init my-game --template third-person-3d</code>, built on Beacon 03 with a rigged glTF character, Jolt 3D physics, combat, abilities, and replay fixtures, paired with compact entity-filtered MCP inspection and standalone desktop export.',
    'Kardyn ${version} ships <code>kardyn init my-game --template third-person-3d</code>, built on Beacon 03 with a rigged glTF character, Jolt 3D physics, combat, abilities, and replay fixtures, paired with compact entity-filtered MCP inspection and standalone desktop export.');
  return replaceOnce(text,
    '<p>Stable downloads and installers stay on ${version}.</p><a class="text-link" href="${thirdPerson3dPreview}">Read the v0.23.0 3D starter preview ${icon()}</a>',
    '<a class="text-link" href="${thirdPerson3dGuide}">Third-person 3D starter guide ${icon()}</a><a class="text-link" href="${upgradeGuide}">Upgrade to ${version}</a>');
}

function promoteReadme(text) {
  text = replaceOnce(text,
    'stable Kardyn v0.22.0, with the Signal Drift starter template (scaffold, verify, and web export in a few seconds), four-player Relay Arena scripted multiplayer, browser PCM WAV audio streaming, native macOS IOKit HID controller backend and the Relay Garden developer workflow.',
    'stable Kardyn v0.23.0, with the third-person 3D starter template, compact entity-filtered MCP playtesting, standalone desktop export, the Signal Drift starter template, four-player Relay Arena scripted multiplayer, browser PCM WAV audio streaming, native macOS IOKit HID controller backend and the Relay Garden developer workflow.');
  const guides = `${docsHome}${tag}/guides`;
  text = replaceOnce(text,
    'The [v0.22.0 upgrade guide](https://kardynlabs.github.io/docs/v0.22.0/guides/upgrade) covers [Signal Drift in a few seconds](https://kardynlabs.github.io/docs/v0.22.0/guides/make-signal-drift) (`kardyn init my-game --template signal-drift` and the scaffold, verify, and web-export workflow), [Signal Drift](https://kardynlabs.github.io/docs/v0.22.0/guides/signal-drift) ([live demo](https://kardynlabs.github.io/kardyn-engine/signal-drift/)), [four-player Relay Arena](https://kardynlabs.github.io/docs/v0.22.0/guides/relay-arena), [browser PCM WAV audio streaming](https://kardynlabs.github.io/docs/v0.22.0/guides/audio-streaming), [input profiles](https://kardynlabs.github.io/docs/v0.22.0/guides/input-profiles) and [hosted script sessions](https://kardynlabs.github.io/docs/v0.22.0/guides/network-scripting).\n\n' +
    'The **In development for v0.23.0** preview section links to the [third-person 3D starter preview](https://kardynlabs.github.io/docs/guide/third-person-3d-starter), covering `kardyn init my-game --template third-person-3d`, entity-filtered MCP playtesting, and standalone desktop export while downloads, checksums, installers and release badges stay pinned to v0.22.0.',
    `The [v0.23.0 upgrade guide](${guides}/upgrade) covers the [third-person 3D starter guide](${guides}/third-person-3d-starter) (\`kardyn init my-game --template third-person-3d\`, entity-filtered MCP playtesting, and standalone desktop export), [Signal Drift in a few seconds](${guides}/make-signal-drift), [Signal Drift](${guides}/signal-drift) ([live demo](https://kardynlabs.github.io/kardyn-engine/signal-drift/)), [four-player Relay Arena](${guides}/relay-arena), [browser PCM WAV audio streaming](${guides}/audio-streaming), [input profiles](${guides}/input-profiles) and [hosted script sessions](${guides}/network-scripting).`);
  text = replaceOnce(text,
    'v0.22.0 tagged installer scripts and explicitly select v0.22.0',
    'v0.23.0 tagged installer scripts and explicitly select v0.23.0');
  text = text.replace(/^The v0\.22\.0 download names.+$/m,
    'The v0.23.0 download names, byte sizes, URLs and SHA-256 digests come from the published GitHub release fields in `evidence/release-v0.23.0.json`. `evidence/source-v0.23.0.json` records the supplied tag commit, release response hash and verified local asset digests. Source links use that commit.');
  text = text.replaceAll(docsHome + previous + '/guides/', guides + '/');
  assert.ok(
    text.includes('evidence/source-v0.23.0.json') &&
    !text.includes('guide/third-person-3d-starter') &&
    !text.includes('In development for v0.23.0') &&
    !text.includes(docsHome + previous + '/guides/'),
    'Unexpected README release copy',
  );
  return text;
}

async function generate(files) {
  const stage = await mkdtemp(join(root, '.release-v023-'));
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
    // Keep the previous files and dist/ untouched until staging and Vite build both succeed.
    const installed = [];
    const distTarget = join(root, 'dist');
    const distBackup = join(stage, 'dist.previous');
    let distSwapped = false;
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
      distSwapped = true;
    } catch (error) {
      if (distSwapped) {
        await rm(distTarget, { recursive: true, force: true });
      }
      if (distExisted) {
        await rename(distBackup, distTarget);
      }
      for (const { target, backup, exists } of installed.reverse()) {
        if (exists) await rename(backup, target);
        else await rm(target);
      }
      throw error;
    }
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    'release-json': { type: 'string' }, commit: { type: 'string' },
    'assets-dir': { type: 'string' }, check: { type: 'boolean' },
  } });
  assert.ok(values['release-json'] && values['assets-dir'], 'Required: --release-json FILE --commit SHA --assets-dir DIR');
  assert.match(values.commit ?? '', /^[0-9a-f]{40}$/i, 'Expected a 40-hex tag commit');
  assert.ok([previous, tag].includes(version), `Unexpected website version: ${version}`);
  if (version === tag) {
    assert.equal(commit, values.commit.toLowerCase(),
      'The promoted release tag commit changed. Review the source before replacing a published snapshot.');
  }
  const raw = await readFile(values['release-json']);
  const release = validateRelease(JSON.parse(raw));
  const assets = await verifyDownloads(values['assets-dir'], release.assets);
  const provenance = {
    tag, commit: values.commit.toLowerCase(), published_at: release.published_at, assets,
    verification: {
      release_api_sha256: createHash('sha256').update(raw).digest('hex'),
      asset_digests: true, archive_checksums: true, hardware: 'partial',
      browser_physics: 'JavaScript approximation with bounds and bounded substeps',
    },
  };
  const read = name => readFile(join(root, name), 'utf8');
  const page = await read('src/page.mjs');
  const readme = await read('README.md');
  const files = {
    [`evidence/release-${tag}.json`]: JSON.stringify(release, null, 2) + '\n',
    [`evidence/source-${tag}.json`]: JSON.stringify(provenance, null, 2) + '\n',
    'src/page.mjs': version === previous ? promotePage(page) : page,
    'README.md': version === previous ? promoteReadme(readme) : readme,
    'src/release.mjs': releaseModule(await read('src/release.mjs'), provenance.commit, release.assets),
  };
  if (!values.check) await generate(files);
  console.log(`Verified ${release.assets.length} assets for ${tag}. ${values.check ? 'No files written.' : 'Website and dist/ regenerated.'}`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
