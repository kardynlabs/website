import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rmdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildAndInstall, releaseArchives, replaceOnce, validateRelease, verifyDownloads } from './release-cutover.mjs';

const root = resolve(import.meta.dirname, '..');
const stableVersion = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const commitSha = /^[0-9a-f]{40}$/;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function compareVersions(left, right) {
  const leftParts = left.match(stableVersion).slice(1).map(BigInt);
  const rightParts = right.match(stableVersion).slice(1).map(BigInt);
  const i = leftParts.findIndex((part, index) => part !== rightParts[index]);
  if (i === -1) return 0;
  return leftParts[i] > rightParts[i] ? 1 : -1;
}

async function verifyTag(tag, expectedCommit, api, refPath, objectPaths) {
  const refRaw = await readFile(refPath);
  const ref = JSON.parse(refRaw);
  assert.equal(ref.ref, `refs/tags/${tag}`, 'Unexpected tag ref');
  assert.equal(ref.url, `${api}/git/refs/tags/${tag}`, 'Unexpected tag ref URL');
  const objectDigests = [];
  let object = ref.object;
  for (const path of objectPaths) {
    assert.equal(object?.type, 'tag', 'Unexpected annotated tag object');
    assert.match(object.sha ?? '', commitSha, 'Invalid annotated tag SHA');
    const url = `${api}/git/tags/${object.sha}`;
    assert.equal(object.url, url, 'Unexpected annotated tag reference URL');
    const raw = await readFile(path);
    const annotated = JSON.parse(raw);
    assert.equal(annotated.sha, object.sha, 'Annotated tag object SHA mismatch');
    assert.equal(annotated.url, url, 'Unexpected annotated tag object URL');
    objectDigests.push(sha256(raw));
    object = annotated.object;
  }
  assert.equal(object?.type, 'commit', 'Tag must resolve to a commit. Supply --tag-object-json for each annotated tag object.');
  assert.equal(object.sha, expectedCommit, 'Tag commit does not match --commit');
  assert.equal(object.url, `${api}/git/commits/${expectedCommit}`, 'Unexpected tag commit URL');
  return { tag_ref_api_sha256: sha256(refRaw), tag_object_api_sha256: objectDigests };
}

function updateSettings(text, current, tag, commit, sizes) {
  text = replaceOnce(text, `export const version = '${current.version}'`, `export const version = '${tag}'`);
  text = replaceOnce(text, `export const commit = '${current.commit}'`, `export const commit = '${commit}'`);
  for (const { triple, extension, size } of current.platforms) {
    const prefix = `triple: '${triple}', extension: '${extension}', size: '`;
    const bytes = sizes.get(`kardyn-${tag}-${triple}.${extension}`);
    text = replaceOnce(text, prefix + size + "'", prefix + `${(bytes / 1_000_000).toFixed(1)} MB'`);
  }
  return text;
}

function updateReadme(text, current, tag) {
  const previous = current.version;
  text = replaceOnce(text, `for stable Kardyn ${previous},`, `for stable Kardyn ${tag},`);
  text = replaceOnce(text, `[${previous} upgrade guide]`, `[${tag} upgrade guide]`);
  text = replaceOnce(text, `${previous} tagged installer scripts and explicitly select ${previous}`,
    `${tag} tagged installer scripts and explicitly select ${tag}`);
  text = replaceOnce(text, `The ${previous} download names`, `The ${tag} download names`);
  text = replaceOnce(text, `\`evidence/release-${previous}.json\``, `\`evidence/release-${tag}.json\``);
  text = replaceOnce(text, `\`evidence/source-${previous}.json\``, `\`evidence/source-${tag}.json\``);
  return text.replaceAll(`${current.docsHome}${previous}/guides/`, `${current.docsHome}${tag}/guides/`);
}

async function cutover(values, tag, commit) {
  const current = await import('../src/release.mjs');
  assert.match(current.version, stableVersion, 'Invalid current website version');
  assert.ok(compareVersions(current.version, 'v0.23.0') >= 0, 'Expected website v0.23.0 or newer');
  assert.ok(compareVersions(tag, current.version) >= 0, `Cannot downgrade website from ${current.version} to ${tag}`);
  if (tag === current.version) {
    assert.equal(commit, current.commit, 'The promoted release tag commit changed. Review the source before refreshing evidence.');
  }

  const archives = releaseArchives(tag, current.platforms);
  const raw = await readFile(values['release-json']);
  const release = validateRelease(JSON.parse(raw), { tag, repository: current.repository, archives });
  const api = current.repository.replace('https://github.com/', 'https://api.github.com/repos/');
  const tagEvidence = await verifyTag(tag, commit, api, values['tag-ref-json'], values['tag-object-json'] ?? []);
  const assets = await verifyDownloads(values['assets-dir'], release.assets, archives);
  const provenance = {
    tag, commit, published_at: release.published_at, assets,
    verification: {
      release_api_sha256: sha256(raw), ...tagEvidence, asset_digests: true, archive_checksums: true,
    },
  };
  const read = path => readFile(join(root, path), 'utf8');
  const sizes = new Map(release.assets.map(({ name, size }) => [name, size]));
  const files = {
    [`evidence/release-${tag}.json`]: JSON.stringify(release, null, 2) + '\n',
    [`evidence/source-${tag}.json`]: JSON.stringify(provenance, null, 2) + '\n',
    'src/release.mjs': updateSettings(await read('src/release.mjs'), current, tag, commit, sizes),
    'README.md': updateReadme(await read('README.md'), current, tag),
  };
  if (!values.check) await buildAndInstall(root, files, { checkLocalLinks: true });
  console.log(`Verified the tag commit and ${release.assets.length} assets for ${tag}. ${values.check ? 'No files written.' : 'Website and dist/ regenerated.'}`);
}

async function main() {
  const { values } = parseArgs({ options: {
    tag: { type: 'string' }, commit: { type: 'string' }, check: { type: 'boolean' },
    'release-json': { type: 'string' }, 'assets-dir': { type: 'string' },
    'tag-ref-json': { type: 'string' }, 'tag-object-json': { type: 'string', multiple: true },
  } });
  const { tag = '', commit = '' } = values;
  assert.match(tag, stableVersion, 'Expected a stable tag of the form vMAJOR.MINOR.PATCH');
  assert.ok(compareVersions(tag, 'v0.23.0') > 0, 'Expected a stable release after v0.23.0');
  assert.match(commit.toLowerCase(), commitSha, 'Expected a 40-hex tag commit');
  assert.ok(values['release-json'] && values['tag-ref-json'] && values['assets-dir'],
    'Required: --tag TAG --release-json FILE --tag-ref-json FILE --commit SHA --assets-dir DIR');
  if (values.check) return cutover(values, tag, commit.toLowerCase());

  const lock = join(root, '.release-cutover.lock');
  await mkdir(lock).catch(error => {
    if (error.code === 'EEXIST') throw new Error(`Another cutover holds ${lock}`);
    throw error;
  });
  try {
    await cutover(values, tag, commit.toLowerCase());
  } finally {
    await rmdir(lock);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
