'use strict';

// Retain the glob 7 CommonJS API (callable with a callback, sync, hasMagic)
// used by Jest 29, test-exclude, rimraf 3, and React Native codegen while
// executing only glob 14's patched implementation. No old walker is bundled.
const modern = require('glob-modern');

const windows = process.platform === 'win32';
// glob 7 options with no glob 14 equivalent. They only tuned caching, error
// reporting, or result shaping, which is emulated below where it matters.
const legacyOnly = [
  'cache',
  'nonull',
  'nosort',
  'nounique',
  'realpathCache',
  'silent',
  'stat',
  'statCache',
  'strict',
  'symlinks',
  'sync',
];

// glob 7 (through minimatch 3) converted backslashes to separators in patterns
// on Windows. Do the same here rather than using glob 14's
// windowsPathsNoEscape mode, whose bracket escaping of the root does not
// survive brace expansion of root-anchored ignore patterns.
function slashes(value) {
  return windows ? value.replace(/\\/g, '/') : value;
}

function legacyPatterns(pattern) {
  if (Array.isArray(pattern)) return pattern.map(legacyPatterns);
  return typeof pattern === 'string' ? slashes(pattern) : pattern;
}

function modernOptions(pattern, options) {
  const result = { ...options };
  for (const key of legacyOnly) delete result[key];
  if (result.ignore !== undefined)
    result.ignore = legacyPatterns(result.ignore);
  // glob 7 kept a leading ./ in relative results.
  if (
    result.dotRelative === undefined &&
    typeof pattern === 'string' &&
    pattern.startsWith('./')
  ) {
    result.dotRelative = true;
  }
  return result;
}

function legacyResults(pattern, options, matches) {
  // glob 7 returned forward-slash paths, sorted unless nosort was set.
  let results = matches.map(slashes);
  if (!options.nosort) {
    results = results.sort((a, b) => a.localeCompare(b, 'en'));
  }
  if (options.nonull && results.length === 0) {
    results = Array.isArray(pattern) ? [...pattern] : [pattern];
  }
  return results;
}

function glob(pattern, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  options = options || {};
  if (typeof callback !== 'function') {
    throw new TypeError('glob requires a callback; use glob.sync instead');
  }
  pattern = legacyPatterns(pattern);
  modern.glob(pattern, modernOptions(pattern, options)).then(
    matches => callback(null, legacyResults(pattern, options, matches)),
    error => callback(error),
  );
}

function sync(pattern, options) {
  options = options || {};
  pattern = legacyPatterns(pattern);
  return legacyResults(
    pattern,
    options,
    modern.globSync(pattern, modernOptions(pattern, options)),
  );
}

function hasMagic(pattern, options) {
  pattern = legacyPatterns(pattern);
  return modern.hasMagic(pattern, modernOptions(pattern, options || {}));
}

module.exports = glob;
module.exports.glob = glob;
module.exports.sync = sync;
module.exports.globSync = sync;
module.exports.hasMagic = hasMagic;
