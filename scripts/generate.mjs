import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { render } from '../src/page.mjs';
if (process.argv.includes('--check')) {
  assert.equal(await readFile('index.html', 'utf8'), render(), 'Regenerate index.html before committing');
} else {
  await writeFile('index.html', render());
}
