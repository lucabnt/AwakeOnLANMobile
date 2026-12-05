'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { promisify } = require('node:util');

test('installs the reviewed local replacements rather than the vulnerable packages', () => {
  for (const [name, replacement] of [
    ['minimatch', '@awakeonlan/minimatch-compat'],
    ['image-size', '@awakeonlan/image-size-compat'],
    ['deepmerge', '@awakeonlan/deepmerge-hardened'],
    ['glob', '@awakeonlan/glob-compat'],
  ]) {
    const metadata = JSON.parse(
      fs.readFileSync(path.join('node_modules', name, 'package.json'), 'utf8'),
    );
    assert.equal(metadata.name, replacement);
  }
});

test('minimatch keeps callable, named, constructor, defaults, and glob 7 APIs', async () => {
  const matcher = require('minimatch');
  assert.equal(matcher('src/App.tsx', '**/*.tsx'), true);
  assert.equal(matcher('src/App.tsx', '**/*.ts'), false);
  assert.equal(
    new matcher.Minimatch('**/*.tsx', { dot: true }).match(
      'src/.hidden/App.tsx',
    ),
    true,
  );
  assert.equal(matcher.defaults({ nocase: true })('APP.TSX', '*.tsx'), true);
  assert.deepEqual(matcher.braceExpand('{a,b}.tsx'), ['a.tsx', 'b.tsx']);
  assert.equal((await import('minimatch')).Minimatch, matcher.Minimatch);
  assert.ok(
    require('glob')
      .sync('src/**/*.tsx')
      .some(file => file.replace(/\\/g, '/') === 'src/App.tsx'),
  );
});

test('patched minimatch handles globparts amplification without hanging', () => {
  const result = spawnSync(
    process.execPath,
    [
      '-e',
      `
    const { Minimatch } = require('minimatch');
    new Minimatch('**/../'.repeat(40) + 'x', { optimizationLevel: 2 }).match('x');
  `,
    ],
    { cwd: process.cwd(), timeout: 3000, encoding: 'utf8' },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
});

test('deepmerge does not poison the result prototype from either input', () => {
  const merge = require('deepmerge');
  const payload = JSON.parse(
    '{"__proto__":{"polluted":true},"nested":{"__proto__":{"polluted":true}}}',
  );
  for (const merged of [
    merge(payload, {}),
    merge({}, payload),
    merge(Object.create(null), payload),
  ]) {
    assert.equal(Object.getPrototypeOf(merged), Object.prototype);
    assert.equal(merged.polluted, undefined);
    assert.equal(Object.getPrototypeOf(merged.nested), Object.prototype);
    assert.equal(merged.nested.polluted, undefined);
  }
  assert.equal({}.polluted, undefined);
});

test('deepmerge retains array, symbol, custom merge, clone, and all semantics', () => {
  const merge = require('deepmerge');
  const symbol = Symbol('setting');
  const original = { nested: { keep: 1 }, items: [1], [symbol]: 'original' };
  const result = merge.all([
    original,
    { nested: { next: 2 }, items: [2], [symbol]: 'new' },
  ]);
  assert.deepEqual(result.nested, { keep: 1, next: 2 });
  assert.deepEqual(result.items, [1, 2]);
  assert.equal(result[symbol], 'new');
  assert.notEqual(result.nested, original.nested);
  assert.equal(merge({}, original, { clone: false }).nested, original.nested);
  assert.deepEqual(
    merge({ items: [1] }, { items: [2] }, { arrayMerge: (_, source) => source })
      .items,
    [2],
  );
  assert.deepEqual(
    merge(
      { nested: { a: 1 } },
      { nested: { b: 2 } },
      {
        customMerge: key =>
          key === 'nested' ? () => ({ custom: true }) : undefined,
      },
    ).nested,
    { custom: true },
  );
});

test('Metro can read PNG buffers and asset filenames through the corrected parsers', async () => {
  const imageSize = require('image-size');
  const png = fs.readFileSync(
    'fastlane/metadata/android/en-US/images/icon.png',
  );
  const expected = imageSize(png);
  assert.ok(expected.width > 0 && expected.height > 0);
  assert.deepEqual(
    imageSize('fastlane/metadata/android/en-US/images/icon.png'),
    expected,
  );
  assert.deepEqual(
    require('metro/src/Assets').getAssetSize('png', png, 'icon.png'),
    {
      width: expected.width,
      height: expected.height,
    },
  );
  const asset = await require('metro/src/Assets').getAssetData(
    path.resolve('fastlane/metadata/android/en-US/images/icon.png'),
    'icon.png',
    [],
    'android',
    '/assets',
  );
  assert.equal(asset.width, expected.width);
  assert.equal(asset.height, expected.height);
});

test('malformed ICNS chunks cannot hang the image parser', () => {
  const result = spawnSync(
    process.execPath,
    [
      '-e',
      `
    const imageSize = require('image-size');
    const input = Buffer.alloc(16);
    input.write('icns', 0); input.writeUInt32BE(16, 4);
    input.write('ic07', 8); input.writeUInt32BE(0, 12);
    try { imageSize(input); } catch {}
  `,
    ],
    { cwd: process.cwd(), timeout: 3000, encoding: 'utf8' },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
});

test('updated XML parser preserves Android manifest attributes used by the CLI', () => {
  const { XMLParser } = require('fast-xml-parser');
  const xml = fs.readFileSync(
    'android/app/src/main/AndroidManifest.xml',
    'utf8',
  );
  const parsed = new XMLParser({ ignoreAttributes: false }).parse(xml);
  assert.equal(
    parsed.manifest.application['@_android:name'],
    '.MainApplication',
  );
  const activities = [parsed.manifest.application.activity].flat();
  const main = activities.find(
    activity =>
      activity['intent-filter']?.action?.['@_android:name'] ===
      'android.intent.action.MAIN',
  );
  assert.equal(main?.['@_android:name'], '.MainActivity');
  assert.equal(main?.['@_android:exported'], 'true');
});

function globFixture(t, name) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), name));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const file of [
    'src/b.ts',
    'src/a.js',
    'src/a.fb.js',
    'src/.hidden/c.tsx',
    'src/skip/d.ts',
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), '');
  }
  return root;
}

test('glob keeps the glob 7 callback, sync, and hasMagic APIs used by Jest, rimraf, and codegen', async t => {
  const glob = require('glob');
  const root = globFixture(t, 'awakeonlan-glob-');
  const options = {
    cwd: root,
    nodir: true,
    dot: true,
    ignore: ['src/skip/**'],
  };
  const expected = ['src/.hidden/c.tsx', 'src/a.fb.js', 'src/a.js', 'src/b.ts'];
  // test-exclude promisifies the callable export; Jest and codegen use sync.
  assert.deepEqual(
    await promisify(glob)('**/*.{js,ts,tsx}', options),
    expected,
  );
  assert.deepEqual(glob.sync('**/*.{js,ts,tsx}', options), expected);
  assert.deepEqual(
    glob.sync(`${root.replace(/\\/g, '/')}/src/*{,.fb}.{js,ts,tsx}`, {
      nodir: true,
    }),
    ['a.fb.js', 'a.js', 'b.ts'].map(file =>
      path.join(root, 'src', file).replace(/\\/g, '/'),
    ),
  );
  // Jest passes native absolute paths; glob 7 returned forward slashes.
  assert.deepEqual(glob.sync(`${path.join(root, 'src', 'a')}.*`), [
    path.join(root, 'src', 'a.fb.js').replace(/\\/g, '/'),
    path.join(root, 'src', 'a.js').replace(/\\/g, '/'),
  ]);
  assert.deepEqual(glob.sync('./src/*.ts', { cwd: root }), ['./src/b.ts']);
  assert.deepEqual(glob.sync('none/*.ts', { cwd: root, nonull: true }), [
    'none/*.ts',
  ]);
  assert.equal(glob.hasMagic('src/*.ts'), true);
  assert.equal(glob.hasMagic(path.join(root, 'src', 'b.ts')), false);
  // rimraf 3 resolves magic patterns through glob(pattern, options, callback).
  await promisify(require('rimraf'))(path.join(root, 'src', '*.js'));
  assert.deepEqual(glob.sync('src/*', { cwd: root, nodir: true }), [
    'src/b.ts',
  ]);
});

test('glob honours root-anchored ignore patterns when the root contains braces', t => {
  // GHSA-c6wh-w8c3-cv3g: glob <= 14.0.5 brace-expanded the root while
  // composing an absolute ignore pattern and silently dropped the exclusion.
  const glob = require('glob');
  const root = globFixture(t, 'awakeonlan-glob-{a,b}-');
  assert.deepEqual(
    glob.sync('src/**/*.ts', { cwd: root, root, ignore: ['/src/skip/**'] }),
    ['src/b.ts'],
  );
});
