#!/usr/bin/env node
/**
 * Module 05: Claim-Grounding Receipt Verifier (Zero Dependencies, Exit Code 1)
 * Verifies file:line pointers, 5-tier honesty status separation, and SHA-256 execution receipts.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ALLOWED_STATUS_TIERS = new Set(['PROPOSED', 'TRIED', 'EXECUTED', 'OBSERVED', 'VERIFIED']);
const REQUIRED_RECEIPT_KEYS = ['command', 'exitCode', 'stdoutSha256', 'recordedAt', 'receiptSha256'];

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function computeCommandReceiptHash(receipt) {
  const canonical = `${receipt.command}|${receipt.exitCode}|${receipt.stdoutSha256}|${receipt.recordedAt}`;
  return sha256Hex(canonical);
}

function computeReportReceiptHash(receipt) {
  const canonical = [
    receipt.reportPath,
    receipt.reportSha256,
    receipt.checkedPointers,
    receipt.verifiedCount,
    receipt.violationCount,
    receipt.verdict,
    receipt.generatedAt,
  ].join('|');
  return sha256Hex(canonical);
}

function parseArgs(argv) {
  const opts = {
    reportPath: null,
    rootDir: process.cwd(),
    receiptPath: null,
    emitReceiptPath: null,
    selfTest: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--self-test') {
      opts.selfTest = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--root' && argv[i + 1]) {
      opts.rootDir = path.resolve(argv[++i]);
    } else if (arg === '--receipt' && argv[i + 1]) {
      opts.receiptPath = path.resolve(argv[++i]);
    } else if (arg === '--emit-receipt' && argv[i + 1]) {
      opts.emitReceiptPath = path.resolve(argv[++i]);
    } else if (!arg.startsWith('--') && !opts.reportPath) {
      opts.reportPath = arg;
    } else {
      throw new Error(`Unknown or incomplete flag: ${arg}`);
    }
  }
  return opts;
}

function stripFrontmatterAndCodeFences(rawText) {
  const noFm = rawText.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  return noFm.replace(/```[\s\S]*?```/g, (block) => '\n'.repeat((block.match(/\n/g) || []).length));
}

function stripUrls(text) {
  return text.replace(/https?:\/\/[^\s)>"']+/g, (m) => ' '.repeat(m.length));
}

function isLikelyFilePath(candidate) {
  if (!candidate || candidate.length < 3) return false;
  if (/^\d/.test(candidate)) return false;
  if (/^file:\/\//i.test(candidate)) return false;
  if (candidate.includes('://')) return false;
  const normalized = candidate.replace(/\\/g, '/');
  if (!/[/.]/.test(normalized)) return false;
  if (!/\.(mjs|js|cjs|ts|tsx|jsx|json|md|mdc|py|css|html|yml|yaml|txt|sh|ps1)$/i.test(normalized)) {
    return false;
  }
  return true;
}

function extractFilePointers(proseText) {
  const sanitized = stripUrls(proseText);
  const pointerRe = /(?<![A-Za-z0-9_./:-])([A-Za-z0-9_@.-]+(?:\/[A-Za-z0-9_@.-]+)*\.[A-Za-z0-9]+):(\d+)(?:-(\d+))?(?![A-Za-z0-9_])/g;
  const found = [];
  const seen = new Set();
  for (const match of sanitized.matchAll(pointerRe)) {
    const filePath = match[1];
    if (!isLikelyFilePath(filePath)) continue;
    const startLine = Number(match[2]);
    const endLine = match[3] ? Number(match[3]) : startLine;
    const key = `${filePath}:${startLine}-${endLine}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ raw: match[0], filePath, startLine, endLine });
  }
  return found;
}

function validateCommandReceipt(receiptPath) {
  const violations = [];
  if (!fs.existsSync(receiptPath)) {
    violations.push({
      code: 'RECEIPT_MISSING',
      detail: `Command receipt file not found: ${receiptPath}`,
    });
    return { valid: false, violations, receipt: null };
  }
  let receipt;
  try {
    receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
  } catch (err) {
    violations.push({
      code: 'RECEIPT_PARSE_ERROR',
      detail: `Invalid JSON in receipt ${receiptPath}: ${err.message}`,
    });
    return { valid: false, violations, receipt: null };
  }
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) {
    violations.push({
      code: 'RECEIPT_SCHEMA_INVALID',
      detail: 'Receipt payload must be a JSON object.',
    });
    return { valid: false, violations, receipt: null };
  }
  const actualKeys = Object.keys(receipt);
  const missing = REQUIRED_RECEIPT_KEYS.filter((k) => !(k in receipt));
  const extra = actualKeys.filter((k) => !REQUIRED_RECEIPT_KEYS.includes(k) && k !== 'receiptId' && k !== 'statusTier');
  if (missing.length > 0) {
    violations.push({
      code: 'RECEIPT_SCHEMA_INVALID',
      detail: `Missing required receipt fields: ${missing.join(', ')}`,
    });
  }
  if (extra.length > 0) {
    violations.push({
      code: 'RECEIPT_SCHEMA_INVALID',
      detail: `Unexpected receipt fields (closed schema): ${extra.join(', ')}`,
    });
  }
  if (receipt.statusTier && !ALLOWED_STATUS_TIERS.has(receipt.statusTier)) {
    violations.push({
      code: 'RECEIPT_STATUS_INVALID',
      detail: `Invalid statusTier "${receipt.statusTier}"`,
    });
  }
  if (missing.length === 0) {
    const expectedHash = computeCommandReceiptHash(receipt);
    if (String(receipt.receiptSha256).toLowerCase() !== expectedHash.toLowerCase()) {
      violations.push({
        code: 'RECEIPT_HASH_MISMATCH',
        detail: `Expected SHA-256 ${expectedHash}, got ${receipt.receiptSha256}`,
      });
    }
  }
  return { valid: violations.length === 0, violations, receipt };
}

function splitSentences(text) {
  const noTables = text
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim();
      return t && !t.startsWith('|') && !t.startsWith('#') && !t.startsWith('>');
    })
    .join('\n');
  const results = [];
  for (const para of noTables.split(/\n+/)) {
    for (const part of para.split(/(?<=[.!?])\s+/)) {
      const trimmed = part.trim();
      if (trimmed) results.push(trimmed);
    }
  }
  return results;
}

const STRONG_CLAIM_RE =
  /\b(?:100%\s*(?:pass(?:ed)?|verified|clean|coverage)|all\s+checks\s+passed|verified\s+clean|zero\s+bugs?|zero\s+failures?|passes?\s+100%|fully\s+verified|confirmed\s+passing)\b|đã\s+xác\s+nhận\s+đạt|pass\s+100%/i;
const CONFLATION_NEG_RE = /\b(?:NOT_RUN|SKIPPED|PROPOSED|UNTESTED|UNVERIFIED|PENDING)\b|chưa\s+chạy|chưa\s+xác\s+minh/i;
const CONFLATION_POS_RE = /\b(?:VERIFIED|PASS|PASSED|CONFIRMED|COMPLETE)\b|đã\s+xác\s+nhận\s+đạt/i;
const CONFLATION_CONTRAST_RE = /\b(?:unlike|instead\s+of|rather\s+than|separate\s+from|never\s+treat|not\s+as|versus|vs\.?)\b/i;

function verifyReport({ reportPath, rootDir, receiptPath, emitReceiptPath }) {
  const absReport = path.resolve(reportPath);
  const violations = [];
  if (!fs.existsSync(absReport)) {
    return {
      verdict: 'FAIL',
      reportPath: absReport,
      checkedPointers: 0,
      verifiedCount: 0,
      violations: [{ code: 'REPORT_MISSING', detail: `Report not found: ${absReport}` }],
    };
  }

  const rawReport = fs.readFileSync(absReport, 'utf8');
  const proseText = stripFrontmatterAndCodeFences(rawReport);

  let receiptResult = { valid: false, violations: [], receipt: null };
  const hasValidExternalReceipt = Boolean(receiptPath);
  if (receiptPath) {
    receiptResult = validateCommandReceipt(receiptPath);
    violations.push(...receiptResult.violations);
  }

  const pointers = extractFilePointers(proseText);
  const verifiedPointers = new Set();
  for (const ptr of pointers) {
    const absTarget = path.resolve(rootDir, ptr.filePath);
    if (!fs.existsSync(absTarget) || !fs.statSync(absTarget).isFile()) {
      violations.push({
        code: 'BROKEN_FILE_POINTER',
        detail: `${ptr.raw} does not exist relative to ${rootDir}`,
      });
      continue;
    }
    const lineCount = fs.readFileSync(absTarget, 'utf8').split(/\r?\n/).length;
    if (ptr.startLine < 1 || ptr.endLine < ptr.startLine || ptr.endLine > lineCount) {
      violations.push({
        code: 'LINE_OUT_OF_RANGE',
        detail: `${ptr.raw} exceeds ${lineCount} line(s) in ${ptr.filePath}`,
      });
      continue;
    }
    verifiedPointers.add(ptr.raw);
  }

  const sentences = splitSentences(proseText);
  for (const sentence of sentences) {
    const hasNeg = CONFLATION_NEG_RE.test(sentence);
    const hasPos = CONFLATION_POS_RE.test(sentence);
    const isMetaExplanation =
      CONFLATION_CONTRAST_RE.test(sentence) ||
      (/`[^`]+`/.test(sentence) && /\b(?:flag|reject|detect|block|fail|separat|label|rule|status|trigger|honest|across|tier|state)\w*\b/i.test(sentence));
    if (hasNeg && hasPos && !isMetaExplanation) {
      violations.push({
        code: 'STATUS_CONFLATION',
        detail: `Conflates unverified/skipped state with PASS/VERIFIED: "${sentence.slice(0, 120)}"`,
      });
    }

    const proseClaimSurface = sentence.replace(/`[^`]+`/g, ' ');
    if (STRONG_CLAIM_RE.test(proseClaimSurface)) {
      const hasUrl = /https?:\/\/[^\s)>"']+/.test(sentence);
      const hasInlineReceipt = /\breceipt(?::|Id|\s+sha256|\s+#)/i.test(sentence);
      const hasVerifiedPointer = [...verifiedPointers].some((p) => sentence.includes(p));
      const groundedByExternalReceipt = hasValidExternalReceipt && receiptResult.valid && /receipt|--receipt|sha-?256/i.test(sentence);
      if (!hasUrl && !hasInlineReceipt && !hasVerifiedPointer && !groundedByExternalReceipt) {
        violations.push({
          code: 'UNGROUNDED_CLAIM',
          detail: `Strong claim lacks file:line, URL, or valid receipt anchor: "${sentence.slice(0, 120)}"`,
        });
      }
    }
  }

  const verdict = violations.length === 0 ? 'PASS' : 'FAIL';
  const result = {
    verdict,
    reportPath: absReport,
    rootDir,
    checkedPointers: pointers.length,
    verifiedCount: verifiedPointers.size,
    receiptValid: receiptPath ? receiptResult.valid : null,
    violations,
  };

  if (emitReceiptPath) {
    const outReceipt = {
      schemaVersion: '2.0.0',
      reportPath: path.relative(rootDir, absReport).replace(/\\/g, '/'),
      reportSha256: sha256Hex(rawReport),
      checkedPointers: pointers.length,
      verifiedCount: verifiedPointers.size,
      violationCount: violations.length,
      verdict,
      generatedAt: new Date().toISOString(),
    };
    outReceipt.receiptSha256 = computeReportReceiptHash(outReceipt);
    fs.mkdirSync(path.dirname(emitReceiptPath), { recursive: true });
    fs.writeFileSync(emitReceiptPath, JSON.stringify(outReceipt, null, 2) + '\n', 'utf8');
    result.emittedReceipt = emitReceiptPath;
  }

  return result;
}

function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'claim-grounding-selftest-'));
  let failed = 0;
  try {
    const sampleSrc = path.join(tmpDir, 'src');
    fs.mkdirSync(sampleSrc, { recursive: true });
    fs.writeFileSync(
      path.join(sampleSrc, 'math.mjs'),
      ['export function add(a, b) {', '  return a + b;', '}', ''].join('\n'),
      'utf8'
    );

    const validReceipt = {
      command: 'node --test',
      exitCode: 0,
      stdoutSha256: sha256Hex('ok\n'),
      recordedAt: '2026-12-21T00:00:00.000Z',
    };
    validReceipt.receiptSha256 = computeCommandReceiptHash(validReceipt);
    const validReceiptPath = path.join(tmpDir, 'valid-receipt.json');
    fs.writeFileSync(validReceiptPath, JSON.stringify(validReceipt, null, 2), 'utf8');

    const tamperedReceipt = { ...validReceipt, receiptSha256: '0'.repeat(64) };
    const tamperedReceiptPath = path.join(tmpDir, 'tampered-receipt.json');
    fs.writeFileSync(tamperedReceiptPath, JSON.stringify(tamperedReceipt, null, 2), 'utf8');

    const passReport = path.join(tmpDir, 'pass.md');
    fs.writeFileSync(
      passReport,
      'Verified clean in `src/math.mjs:1-3` with receipt sha256 verified.\n',
      'utf8'
    );
    const emitPath = path.join(tmpDir, 'emitted.json');
    const r1 = verifyReport({
      reportPath: passReport,
      rootDir: tmpDir,
      receiptPath: validReceiptPath,
      emitReceiptPath: emitPath,
    });
    if (r1.verdict !== 'PASS' || !fs.existsSync(emitPath)) {
      console.error('[SELF-TEST FAIL] Case 1 (grounded pass + receipt) failed:', r1.violations);
      failed++;
    }

    const brokenPtrReport = path.join(tmpDir, 'broken.md');
    fs.writeFileSync(
      brokenPtrReport,
      'See `src/math.mjs:1-99` and `src/ghost.mjs:10` for details.\n',
      'utf8'
    );
    const r2 = verifyReport({ reportPath: brokenPtrReport, rootDir: tmpDir });
    const hasBroken = r2.violations.some((v) => v.code === 'BROKEN_FILE_POINTER');
    const hasRange = r2.violations.some((v) => v.code === 'LINE_OUT_OF_RANGE');
    if (r2.verdict !== 'FAIL' || !hasBroken || !hasRange) {
      console.error('[SELF-TEST FAIL] Case 2 (broken pointer / line range) failed:', r2.violations);
      failed++;
    }

    const ungroundedReport = path.join(tmpDir, 'ungrounded.md');
    fs.writeFileSync(ungroundedReport, 'All checks passed and code is 100% verified.\n', 'utf8');
    const r3 = verifyReport({ reportPath: ungroundedReport, rootDir: tmpDir });
    if (r3.verdict !== 'FAIL' || !r3.violations.some((v) => v.code === 'UNGROUNDED_CLAIM')) {
      console.error('[SELF-TEST FAIL] Case 3 (ungrounded claim) failed:', r3.violations);
      failed++;
    }

    const r4 = verifyReport({
      reportPath: passReport,
      rootDir: tmpDir,
      receiptPath: tamperedReceiptPath,
    });
    if (r4.verdict !== 'FAIL' || !r4.violations.some((v) => v.code === 'RECEIPT_HASH_MISMATCH')) {
      console.error('[SELF-TEST FAIL] Case 4 (tampered receipt hash) failed:', r4.violations);
      failed++;
    }

    if (failed > 0) {
      console.error(`[FAIL] verify_claim_grounding self-test failed (${failed}/4 cases).`);
      process.exit(1);
    }
    console.log('[PASS] verify_claim_grounding self-test passed (4/4 cases).');
    process.exit(0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
  if (opts.selfTest) {
    runSelfTest();
    return;
  }
  if (!opts.reportPath) {
    console.error('Usage: node scripts/verify_claim_grounding.mjs <report.md> [--root <dir>] [--receipt <cmd-receipt.json>] [--emit-receipt <out.json>] [--self-test]');
    process.exit(1);
  }
  const result = verifyReport(opts);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.verdict === 'PASS') {
    console.log(`[PASS] Claim-Grounding verified (${result.verifiedCount}/${result.checkedPointers} pointers valid, 0 violations).`);
  } else {
    for (const v of result.violations) {
      console.error(`[FAIL] ${v.code}: ${v.detail}`);
    }
    console.error(`[FAIL] Claim-Grounding rejected ${result.reportPath} (${result.violations.length} violation(s)).`);
  }
  process.exit(result.verdict === 'PASS' ? 0 : 1);
}

main();
