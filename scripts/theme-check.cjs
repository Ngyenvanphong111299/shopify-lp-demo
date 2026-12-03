#!/usr/bin/env node
/**
 * Runs @shopify/theme-check-node against theme/ using the repo-root .theme-check.yml.
 * Exits 1 when any offense is reported.
 */
const path = require('node:path');
const { themeCheckRun } = require('@shopify/theme-check-node');

async function main() {
  const root = path.resolve(__dirname, '..');
  const themeRoot = path.join(root, 'theme');
  const configPath = path.join(root, '.theme-check.yml');

  const { offenses } = await themeCheckRun(
    themeRoot,
    configPath,
    console.error.bind(console)
  );

  if (offenses.length > 0) {
    for (const o of offenses) {
      const file = o.absolutePath ? path.relative(root, o.absolutePath) : '(unknown)';
      const line = o.start?.line != null ? `:${o.start.line}` : '';
      console.error(`[${o.check}] ${o.message} (${file}${line})`);
    }
    console.error(`\ntheme-check failed: ${offenses.length} offense(s)`);
    process.exit(1);
  }

  console.log('theme-check: 0 offenses');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
