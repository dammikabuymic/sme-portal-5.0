import fs from 'node:fs';
import path from 'node:path';
import { CloudflareEnvTarget, formatEnvFile } from '../src/components/admin/super/envFormatter';
import {
  createDefaultEnvValues,
  formatWranglerBulkJson,
  parseEnvImportPayload
} from '../src/components/admin/super/envImportParser';

export interface ConvertCloudflareEnvOptions {
  target?: CloudflareEnvTarget;
  format?: 'json' | 'dotenv' | 'devvars';
}

export function convertEnvTextForCloudflare(
  rawText: string,
  options: ConvertCloudflareEnvOptions = {}
) {
  const parsed = parseEnvImportPayload(rawText);
  const resolvedTarget: CloudflareEnvTarget =
    options.target || parsed.detectedTarget || 'production';
  const merged = {
    ...createDefaultEnvValues(resolvedTarget),
    ...parsed.values
  };
  if (!parsed.values.APP_ENV) {
    merged.APP_ENV = resolvedTarget === 'production' ? 'production' : 'staging';
  }
  const format = options.format || 'json';
  const output =
    format === 'json'
      ? formatWranglerBulkJson(merged, resolvedTarget)
      : formatEnvFile(merged, resolvedTarget);

  return {
    target: resolvedTarget,
    format,
    importedKeys: parsed.importedKeys,
    unknownKeys: parsed.unknownKeys,
    output
  };
}

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return undefined;
}

function runCli() {
  const inPathArg = getArgValue('--in') || '.env';
  const targetArg = getArgValue('--target') as CloudflareEnvTarget | undefined;
  const formatArg = (getArgValue('--format') || 'json') as 'json' | 'dotenv' | 'devvars';
  const outPathArg = getArgValue('--out');

  const resolvedIn = path.resolve(process.cwd(), inPathArg);
  if (!fs.existsSync(resolvedIn)) {
    console.error(`[cf:env:export] Input file not found: ${resolvedIn}`);
    process.exit(1);
  }

  const rawText = fs.readFileSync(resolvedIn, 'utf8');
  const result = convertEnvTextForCloudflare(rawText, {
    target: targetArg,
    format: formatArg
  });

  const defaultOutName =
    result.format === 'json'
      ? `wrangler-secrets.${result.target}.json`
      : result.format === 'devvars'
        ? '.dev.vars'
        : `.env.${result.target}.generated`;

  const resolvedOut = path.resolve(process.cwd(), outPathArg || defaultOutName);
  fs.writeFileSync(resolvedOut, result.output + '\n', { encoding: 'utf8', mode: 0o600 });

  console.log(
    `[cf:env:export] Exported ${result.importedKeys.length} keys for Cloudflare ${result.target} (${result.format}) -> ${path.relative(process.cwd(), resolvedOut)}`
  );
  if (result.unknownKeys.length > 0) {
    console.log(
      `[cf:env:export] Skipped ${result.unknownKeys.length} unrecognized keys: ${result.unknownKeys.join(', ')}`
    );
  }
  if (result.format === 'json') {
    const branchFlag = result.target === 'preview' ? ' --branch=preview' : '';
    console.log(
      `[cf:env:export] Upload via: npx wrangler pages secret bulk ${path.relative(process.cwd(), resolvedOut)} --project-name=ceylon-organics${branchFlag}`
    );
  }
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('cloudflare-env-tools.ts');

if (isEntrypoint) {
  runCli();
}
