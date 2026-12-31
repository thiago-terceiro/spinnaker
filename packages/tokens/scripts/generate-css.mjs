import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(SCRIPT_DIR, '..');
const DIST_ENTRY = resolve(PKG_ROOT, 'dist/index.js');
const DEFAULT_TARGET = resolve(PKG_ROOT, 'src/styles/themes.css');

function parseArgs(argv) {
  let check = false;
  let target = DEFAULT_TARGET;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      check = true;
    } else if (arg === '--target') {
      const next = argv[i + 1];
      if (!next) {
        console.error('Missing file path after --target');
        process.exit(1);
      }
      target = resolve(process.cwd(), next);
      i += 1;
    } else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }

  return { check, target };
}

function findFirstDiffLine(expected, actual) {
  const expectedLines = expected.split('\n');
  const actualLines = actual.split('\n');
  const maxLines = Math.max(expectedLines.length, actualLines.length);

  for (let i = 0; i < maxLines; i += 1) {
    if (expectedLines[i] !== actualLines[i]) {
      return {
        line: i + 1,
        expected: expectedLines[i] ?? '<EOF>',
        actual: actualLines[i] ?? '<EOF>',
      };
    }
  }
  return null;
}

const { check, target } = parseArgs(process.argv.slice(2));

if (!existsSync(DIST_ENTRY)) {
  console.error(
    `Missing compiled entrypoint at ${DIST_ENTRY}. Build @spinnaker/tokens first (pnpm --filter @spinnaker/tokens run build).`,
  );
  process.exit(1);
}

const { generateThemesCss, normalizeLineEndings } = await import(
  new URL('../dist/index.js', import.meta.url).href
);

const generated = generateThemesCss();

if (check) {
  if (!existsSync(target)) {
    console.error(
      `Generated CSS file is missing: ${target}. Run "pnpm --filter @spinnaker/tokens run generate:css".`,
    );
    process.exit(1);
  }
  const current = normalizeLineEndings(readFileSync(target, 'utf8'));
  if (current !== generated) {
    const diff = findFirstDiffLine(generated, current);
    console.error(
      `Generated CSS is out of date: ${target}.\nRun "pnpm --filter @spinnaker/tokens run generate:css" to regenerate.`,
    );
    if (diff) {
      console.error(
        `First difference at line ${diff.line}:\n  expected: ${diff.expected}\n  actual:   ${diff.actual}`,
      );
    }
    process.exit(1);
  }
  console.log(`Generated CSS is up to date: ${target}`);
  process.exit(0);
}

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, generated, 'utf8');
console.log(`Generated CSS written to ${target}`);
