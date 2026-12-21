#!/usr/bin/env node
/**
 * @longwave-ai-lab/anti-slop-ai-harness CLI Wrapper (v2.0.0)
 * Zero-dependency 30-second installer and deterministic verifier runner.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const cmd = args[0] || '--help';

if (cmd === '--version' || cmd === '-v') {
  console.log('2.0.0');
  process.exit(0);
}

if (cmd === '--help' || cmd === '-h') {
  console.log('====================================================================');
  console.log(' Anti-Slop AI Harness (anti-slop-ai-harness v2.0.0)');
  console.log(' Built by Longwave AI Lab');
  console.log('====================================================================');
  console.log('Usage:');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness init [target-dir]   Copy rules, skills, profiles, evals, and linters');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness --check             Verify packaged rules, linter AST, and self-tests');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness verify-claims ...   Run Claim-Grounding Receipt verifier (Module 05)');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness optimize-audit ...  Run 45-Lever Optimize Profile linter (Module 06 Pro)');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness eval-lock ...       Run Dual-Engine Golden Eval Lock (Module 07 Pro)');
  console.log('  npx --yes github:longwave-ai-lab/anti-slop-ai-harness --version           Print package version');
  process.exit(0);
}

if (cmd === '--check' || cmd === 'check') {
  const scriptsDir = path.join(PKG_ROOT, 'scripts');
  if (!fs.existsSync(scriptsDir)) {
    console.error('[CLI-ERROR] Missing scripts directory:', scriptsDir);
    process.exit(1);
  }
  const scriptFiles = fs.readdirSync(scriptsDir).filter((f) => f.endsWith('.mjs')).sort();
  if (!scriptFiles.includes('lint_benchmark_first.mjs')) {
    console.error('[CLI-ERROR] Missing primary linter script: lint_benchmark_first.mjs');
    process.exit(1);
  }
  for (const sName of scriptFiles) {
    const sPath = path.join(scriptsDir, sName);
    const chk = spawnSync(process.execPath, ['--check', sPath], { encoding: 'utf8' });
    if (chk.status !== 0) {
      console.error('[CLI-ERROR] Syntax check failed for ' + sName + ':', chk.stderr);
      process.exit(1);
    }
  }
  for (const selfTestScript of ['verify_claim_grounding.mjs', 'lint_optimize_profile.mjs', 'verify_golden_eval_lock.mjs']) {
    const stPath = path.join(scriptsDir, selfTestScript);
    if (!fs.existsSync(stPath)) continue;
    const run = spawnSync(process.execPath, [stPath, '--self-test'], { encoding: 'utf8' });
    if (run.status !== 0) {
      console.error('[CLI-ERROR] Self-test failed for ' + selfTestScript + ':', run.stderr || run.stdout);
      process.exit(1);
    }
  }
  console.log('[CLI-OK] anti-slop-ai-harness v2.0.0 package, ' + scriptFiles.length + ' script AST(s), and self-tests verified.');
  process.exit(0);
}

const FORWARD_MAP = {
  'verify-claims': { script: 'verify_claim_grounding.mjs', tier: 'Starter MIT / Pro' },
  'optimize-audit': { script: 'lint_optimize_profile.mjs', tier: 'Pro Commercial Edition' },
  'eval-lock': { script: 'verify_golden_eval_lock.mjs', tier: 'Pro Commercial Edition' },
};

if (cmd in FORWARD_MAP) {
  const entry = FORWARD_MAP[cmd];
  const targetScript = path.join(PKG_ROOT, 'scripts', entry.script);
  if (!fs.existsSync(targetScript)) {
    console.error('[CLI-PRO] ' + cmd + ' requires ' + entry.script + ' (' + entry.tier + ').');
    console.error('[CLI-PRO] Available in Pro bundle at https://longwave04.gumroad.com/l/anti-slop-ai-harness');
    process.exit(1);
  }
  const run = spawnSync(process.execPath, [targetScript, ...args.slice(1)], { stdio: 'inherit' });
  process.exit(run.status ?? 1);
}

if (cmd === 'init') {
  const targetDir = path.resolve(args[1] || process.cwd());
  fs.mkdirSync(targetDir, { recursive: true });
  for (const folder of ['.cursor', '.claude', '.agents', 'rules', 'scripts', 'profiles', 'evals', 'bin']) {
    const src = path.join(PKG_ROOT, folder);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(targetDir, folder), { recursive: true });
    }
  }
  for (const rootDoc of ['CLAUDE.md', 'GEMINI.md', 'QUICKSTART-30S.md', 'llms.txt', 'package.json']) {
    const srcDoc = path.join(PKG_ROOT, rootDoc);
    const destDoc = path.join(targetDir, rootDoc);
    if (fs.existsSync(srcDoc) && !fs.existsSync(destDoc)) {
      fs.copyFileSync(srcDoc, destDoc);
    }
  }
  console.log('[CLI-INIT] Installed anti-slop-ai-harness v2.0.0 into ' + targetDir);
  process.exit(0);
}

console.error('Unknown command: ' + cmd + '. Run with --help for usage.');
process.exit(1);
