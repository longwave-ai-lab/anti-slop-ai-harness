# 05 - Claim-Grounding Receipt Protocol (`RULE-CLAIM-GROUNDING`)
> **Bilingual Edition (English & Tiếng Việt)** | Compatible with Google Antigravity, Cursor, Claude Code, and ChatGPT.
> *Part of the [Anti-Slop AI Harness](https://longwave04.gumroad.com/l/anti-slop-ai-harness) - Module 05 of 07 (Included in Free Starter MIT & Pro).*

---

## PART A: ENGLISH SPECIFICATION

### 1. Core Invariant: Every Completion Claim Needs a Verifiable Anchor

AI coding agents often announce success before running checks. They cite imaginary line numbers, summarize skipped tests as green, or write "100% verified" without a single command output. In production engineering, an ungrounded claim costs more than a known failure because it hides broken work behind polite confidence.

`RULE-CLAIM-GROUNDING` locks every delivery note, audit summary, and pull request description to three deterministic rules:

1. **Five-Tier Honesty Ladder (`Zero Status Conflation`)**: Separate every statement into one exact state before reporting results.
   - `PROPOSED`: An idea or plan that has not touched disk.
   - `TRIED`: A command or edit attempted, including failed attempts.
   - `EXECUTED`: A script or command that ran and exited with a recorded exit code.
   - `OBSERVED`: Concrete stdout, stderr, diff, or metric read directly from the tool output.
   - `VERIFIED`: An assertion backed by a valid file pointer, canonical source URL, or SHA-256 execution receipt.
   Never merge `NOT_RUN`, `SKIPPED`, or `PROPOSED` with `PASS` or `VERIFIED` inside the same assertion.

2. **Real `file:line` Pointer Verification**: Whenever a report cites a code location such as `scripts/app.mjs:12-30`, the file must exist on disk. Its line range must satisfy `1 <= startLine <= endLine <= totalLines`. Ghost paths and out-of-range lines trigger an immediate `exit code 1` rejection.

3. **Cryptographic Execution Receipts (`SHA-256`)**: A high-stakes release or audit report binds completion claims to a JSON receipt computed with `node:crypto`. Recomputing `SHA-256(command|exitCode|stdoutSha256|recordedAt)` detects manual tampering immediately.

4. **Atomic Claim Extraction Before Delivery**: Break broad paragraphs into single checkable facts before pressing send. Remove vague adjectives like "rock-solid" or "fully polished" when no measurement exists. Report the exact count of checks executed and name every gate left unrun.

5. **Zero Fake Receipt Fabrication**: When a command could not run because of missing credentials, offline state, or read-only permissions, emit `NOT_RUN` plainly. Never invent a dummy hash, placeholder timestamp, or assumed exit code zero to satisfy a checklist.

---

### 2. Operational Grounding Decision Matrix

Use this matrix to match each report claim to the minimum acceptable evidence before shipping:

| Report Claim Category | Required Status Tier | Minimum Grounding Anchor | Failure Mode Caught | Automated Verifier Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **1. "Updated config validation logic."** | `OBSERVED` | Exact `file:start-end` path existing on disk | Ghost file path or stale line number | `BROKEN_FILE_POINTER` / `LINE_OUT_OF_RANGE` (`exit 1`) |
| **2. "All checks passed with zero failures."** | `VERIFIED` | Valid `--receipt` JSON or inline `receiptId` plus URL/`file:line` | Confident claim with no tool output | `UNGROUNDED_CLAIM` (`exit 1`) |
| **3. "Skipped integration suite, release verified."** | Blocked | Cannot emit `VERIFIED` while scope is `SKIPPED` | Status conflation hiding blind spots | `STATUS_CONFLATION` (`exit 1`) |
| **4. "Command ran cleanly under Node 20."** | `EXECUTED` | Canonical SHA-256 over `command`, `exitCode`, `stdoutSha256`, `recordedAt` | Hand-edited receipt hash | `RECEIPT_HASH_MISMATCH` (`exit 1`) |
| **5. "Suggest splitting the monolith next sprint."** | `PROPOSED` | Clear label stating no files were changed | Proposal mistaken for completed work | Passes cleanly when labeled `PROPOSED` |
| **6. "External API audit blocked by missing token."** | `NOT_RUN` | Exact error reason and required user action | Fake pass score on offline service | Passes honesty audit when marked `NOT_RUN` |
| **7. "Benchmark latency stayed under 200ms."** | `OBSERVED` | Recorded sample count, method, and raw timing value | Rounded marketing estimate | Rejected if missing anchor or receipt |
| **8. "Documentation matches production source code."** | `VERIFIED` | Paired `doc:line` and `code:line` pointers checked on disk | Documentation drift after refactor | Fails if either pointer falls out of bounds |

---

### 3. 10-Pair Side-by-Side Comparison: ❌ Forbidden vs. ✅ Required

| # | Reporting Scenario | ❌ Forbidden (Ungrounded AI Habit) | ✅ Required (Claim-Grounding Receipt Standard) |
| :--- | :--- | :--- | :--- |
| **1** | **Reporting test results** | "All checks passed 100% and everything looks completely clean." | "Ran `node scripts/verify_claim_grounding.mjs --self-test` (`exit 0`, 4/4 cases passed, receipt SHA-256 attached)." |
| **2** | **Citing a changed function** | "Fixed the bug in `src/auth/session_helper.ts:940`." (file only has 120 lines) | "Updated `src/auth/session.ts:42-68` verified against disk line count before sending." |
| **3** | **Handling skipped live tests** | "Skipped network tests, so the full system is verified ready." | "Local L1 suite passed (`exit 0`). Live network suite is `NOT_RUN` pending API credentials." |
| **4** | **Summarizing a plan** | "We refactored the checkout pipeline and removed duplicate helpers." (not yet edited) | "`PROPOSED`: Split checkout validation after you approve the diff scope." |
| **5** | **Sharing performance metrics** | "The CLI now runs blazingly fast with near-zero latency." | "Measured `node scripts/verify_claim_grounding.mjs --self-test` completing in 48ms on local SSD." |
| **6** | **Tampered audit artifact** | Editing `exitCode` or `receiptSha256` manually inside a JSON log | Re-running the real command so `node:crypto` generates a fresh canonical SHA-256 receipt. |
| **7** | **Missing file reference** | Linking to `docs/architecture-overview.md:15` from stale memory | Checking file existence on disk first and removing any pointer that fails resolution. |
| **8** | **Reporting partial fixes** | "Fixed all 5 security issues across the repository." (only fixed 2) | "Fixed 2/5 issues in `src/api.ts:18-32` and `src/db.ts:55-61`. Three remain open." |
| **9** | **Summarizing external specs** | "Industry standards confirm our contrast ratio works everywhere." | "W3C WCAG 2.1 SC 1.4.6 (`https://www.w3.org/TR/WCAG21/#contrast-enhanced`) specifies enhanced contrast thresholds." |
| **10** | **Writing CI delivery notes** | Pasting prose confidence with zero reproducible command | Appending a machine-checked verification receipt emitted via `--emit-receipt` alongside the exact CLI command. |

---

### 4. Edge-Case Recovery Protocol

1. **Reports Containing Code Examples With Fake Paths**:
   - The verifier strips fenced Markdown code blocks before scanning `file:line` pointers. Place illustrative snippets inside triple-backtick fences so example paths never cause false failures.
2. **URLs, Timestamps, and Aspect Ratios**:
   - Inline URLs (`https://...`), clocks (`09:30:00`), semantic versions, and contrast ratios (`12.6:1`) are excluded automatically. Only real source extensions (`.mjs`, `.js`, `.ts`, `.tsx`, `.json`, `.md`, `.py`, `.css`, `.html`, `.yml`, `.ps1`) trigger disk resolution.
3. **Cross-Platform Path Separators**:
   - Always write relative POSIX forward slashes (`scripts/foo.mjs:10-20`) inside reports. Emitted receipts normalize Windows backslashes automatically so SHA-256 records remain portable.
4. **External Command Receipt Rotation**:
   - Store emitted receipts outside tracked source directories (for example in `os.tmpdir()` or an ignored `reports/` folder) unless your repository explicitly archives release receipts.

---

### 5. Standalone Node.js Verifier (`scripts/verify_claim_grounding.mjs`)

Run the pre-packaged zero-dependency verifier directly from the Starter or Pro bundle:

```bash
node scripts/verify_claim_grounding.mjs REPORT.md --root .
node scripts/verify_claim_grounding.mjs REPORT.md --root . --receipt cmd-receipt.json --emit-receipt out-receipt.json
node scripts/verify_claim_grounding.mjs --self-test
```

Minimal fail-closed guard pattern used inside the standalone engine (`exit code 1` on any missing pointer, ungrounded strong claim, or hash mismatch):

```javascript
#!/usr/bin/env node
/**
 * Module 05 Reference Guard: Canonical SHA-256 Command Receipt Check (Exit Code 1)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const receiptPath = process.argv[2] || 'receipt.json';
if (!fs.existsSync(receiptPath)) {
  console.error(`[FAIL] Missing receipt file: ${receiptPath}`);
  process.exit(1);
}
const r = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
const canonical = `${r.command}|${r.exitCode}|${r.stdoutSha256}|${r.recordedAt}`;
const expected = crypto.createHash('sha256').update(canonical).digest('hex');
if (String(r.receiptSha256).toLowerCase() !== expected) {
  console.error('[FAIL] RECEIPT_HASH_MISMATCH: receipt content does not match SHA-256.');
  process.exit(1);
}
console.log('[PASS] Receipt SHA-256 verified.');
```

---

### 6. Pre-Delivery Verification Checklist
- [ ] Did I separate every claim into `PROPOSED`, `TRIED`, `EXECUTED`, `OBSERVED`, or `VERIFIED`?
- [ ] Does every `file:line` pointer exist inside `--root` with valid line bounds?
- [ ] Did I avoid combining `NOT_RUN` or `SKIPPED` with `PASS` or `VERIFIED` in the same claim?
- [ ] Did I run `node scripts/verify_claim_grounding.mjs <report.md> --root .` and receive `exit code 0`?
- [ ] If referencing an execution receipt, does its SHA-256 pass canonical recomputation?

---

## PHẦN B: QUY CHUẨN TIẾNG VIỆT (VIETNAMESE SPECIFICATION)

### 1. Nguyên Tắc Bất Biến: Mọi Khẳng Định Hoàn Tất Đều Phải Có Bằng Chứng

Trợ lý AI rất hay báo cáo "xong hết rồi" trước khi chạy kiểm tra. Nó tự bịa số dòng code, gộp bài test chưa chạy thành đã qua, hoặc viết "pass 100%" mà không dẫn lệnh nào. Trong dự án thật, một báo cáo thiếu bằng chứng nguy hiểm hơn lỗi lộ rõ vì nó che giấu bug sau câu trả lời rất tự tin.

`RULE-CLAIM-GROUNDING` khóa chặt mọi báo cáo bàn giao, biên bản audit và mô tả PR theo 3 quy tắc cứng:

1. **Thang Trung Thực 5 Bậc (Cấm Trộn Trạng Thái)**: Tách bạch từng câu theo đúng trạng thái thực tế.
   - `PROPOSED`: Đề xuất mới trên giấy, chưa chạm file nào.
   - `TRIED`: Đã thử chạy lệnh hoặc sửa file, kể cả lúc fail.
   - `EXECUTED`: Đã chạy lệnh và thu được mã thoát cụ thể.
   - `OBSERVED`: Đọc trực tiếp kết quả stdout, stderr, diff hoặc con số đo được.
   - `VERIFIED`: Có con trỏ `file:line` đúng, URL nguồn gốc hoặc biên nhận SHA-256 hợp lệ.
   Tuyệt đối cấm đặt `NOT_RUN`, `SKIPPED` hay `PROPOSED` chung câu khẳng định `PASS` hoặc `VERIFIED`.

2. **Kiểm Tra Con Trỏ `file:line` Thực Tế**: Khi báo cáo nhắc tới `scripts/app.mjs:12-30`, file phải tồn tại trên đĩa. Số dòng phải nằm trong phạm vi `1 <= dòng đầu <= dòng cuối <= tổng số dòng`. Đường dẫn ảo hoặc lệch dòng lập tức bị chặn với `exit code 1`.

3. **Biên Nhận Lệnh SHA-256**: Với bản phát hành quan trọng, báo cáo đính kèm biên nhận JSON băm bằng `node:crypto`. Tool sẽ băm lại `SHA-256(command|exitCode|stdoutSha256|recordedAt)` để chặn mọi hành vi sửa tay.

4. **Tách Ý Nhỏ Trước Khi Báo Cáo**: Chia các đoạn dài thành từng câu ngắn có thể kiểm chứng riêng. Bỏ sạch tính từ khen chung chung khi chưa có số đo đi kèm. Ghi thẳng số cổng đã chạy và liệt kê rõ phần nào chưa chạy.

5. **Cấm Bịa Biên Nhận Giả**: Nếu thiếu token, mất mạng hoặc bị giới hạn chỉ đọc, ghi thẳng `NOT_RUN`. Không bao giờ điền mã băm giả hay mặc định exit code bằng 0 cho đẹp báo cáo.

---

### 2. Ma Trận Phân Loại Bằng Chứng Cho Báo Cáo Kỹ Thuật

| Loại Khẳng Định Trong Báo Cáo | Bậc Trung Thực | Bằng Chứng Tối Thiểu | Lỗi Bị Chặn | Kết Quả Tool |
| :--- | :--- | :--- | :--- | :--- |
| **1. "Đã sửa logic kiểm tra cấu hình."** | `OBSERVED` | Con trỏ `file:dòng` tồn tại thật trên đĩa | Đường dẫn ảo hoặc số dòng sai | `BROKEN_FILE_POINTER` / `LINE_OUT_OF_RANGE` (`exit 1`) |
| **2. "Mọi kiểm tra đều pass 100%."** | `VERIFIED` | `--receipt` hợp lệ hoặc `file:line` / URL trong cùng câu | Khoe kết quả không dẫn nguồn | `UNGROUNDED_CLAIM` (`exit 1`) |
| **3. "Bỏ qua test mạng, bản phát hành đã đạt."** | Bị chặn | Không được gọi `VERIFIED` khi còn `SKIPPED` | Trộn trạng thái che điểm mù | `STATUS_CONFLATION` (`exit 1`) |
| **4. "Lệnh đã chạy xanh trên Node 20."** | `EXECUTED` | Mã SHA-256 khớp `command`, `exitCode`, `stdoutSha256`, `recordedAt` | Sửa tay kết quả biên nhận | `RECEIPT_HASH_MISMATCH` (`exit 1`) |
| **5. "Đề xuất tách file lớn ở sprint sau."** | `PROPOSED` | Ghi rõ đây là kế hoạch chưa sửa file | Nhầm ý tưởng với việc đã làm | Pass hợp lệ khi gắn nhãn `PROPOSED` |
| **6. "Audit API ngoài bị chặn vì thiếu key."** | `NOT_RUN` | Ghi rõ lý do lỗi và điều kiện chạy tiếp | Gán điểm pass giả khi offline | Pass trung thực khi gắn `NOT_RUN` |
| **7. "Độ trễ CLI dưới 200ms."** | `OBSERVED` | Lệnh đo thật và số mili giây thực tế | Ước lượng cảm tính | Bị chặn nếu thiếu nguồn neo |
| **8. "Tài liệu khớp 100% với code."** | `VERIFIED` | Cặp con trỏ `doc:line` và `code:line` còn sống | Tài liệu cũ lệch sau refactor | Fail ngay khi 1 trong 2 con trỏ gãy |

---

### 3. Bảng 10 Cặp Đối Sánh: ❌ Cấm Viết vs. ✅ Bắt Buộc Viết

| # | Tình Huống Báo Cáo | ❌ Cấm Viết (Báo Cáo Miệng Thiếu Bằng Chứng) | ✅ Bắt Buộc Viết (Chuẩn Claim-Grounding) |
| :--- | :--- | :--- | :--- |
| **1** | **Báo kết quả chạy test** | "Mọi bài kiểm tra đều pass 100%, hệ thống sạch hoàn toàn." | "Đã chạy `node scripts/verify_claim_grounding.mjs --self-test` (`exit 0`, 4/4 ca đạt, có biên nhận SHA-256)." |
| **2** | **Trích dẫn hàm đã sửa** | "Đã sửa lỗi ở `src/auth/session_helper.ts:940`." (file chỉ có 120 dòng) | "Đã cập nhật `src/auth/session.ts:42-68` sau khi kiểm tra tổng số dòng thật trên đĩa." |
| **3** | **Báo bài test bị bỏ qua** | "Tạm bỏ qua test mạng nên coi như bản build đã xác nhận đạt." | "L1 nội bộ đạt (`exit 0`). Bộ test mạng đang `NOT_RUN` vì chưa có token API." |
| **4** | **Trình bày kế hoạch** | "Đã tách nhỏ luồng thanh toán và xóa code trùng." (thực tế chưa sửa) | "`PROPOSED`: Đề xuất tách logic thanh toán sau khi bạn duyệt phạm vi file." |
| **5** | **Nêu hiệu năng CLI** | "Tool chạy cực nhanh, gần như không có độ trễ." | "Đo trực tiếp lệnh `node scripts/verify_claim_grounding.mjs --self-test` hết 48ms trên SSD cục bộ." |
| **6** | **Kiểm tra biên nhận JSON** | Sửa tay trường `exitCode` hoặc `receiptSha256` trong file log | Chạy lại lệnh thật để `node:crypto` sinh mã SHA-256 mới khớp hoàn toàn. |
| **7** | **Nhắc tên file tài liệu** | Dẫn `docs/architecture-overview.md:15` từ trí nhớ cũ | Kiểm tra file thật tồn tại trước rồi mới ghi vào báo cáo. |
| **8** | **Sửa lỗi từng phần** | "Đã vá xong toàn bộ 5 lỗi bảo mật trong repo." (mới vá 2) | "Đã vá 2/5 lỗi tại `src/api.ts:18-32` và `src/db.ts:55-61`. Còn 3 lỗi đang mở." |
| **9** | **Trích dẫn chuẩn quốc tế** | "Chuẩn ngành đều xác nhận tỷ lệ tương phản này đủ tốt." | "W3C WCAG 2.1 SC 1.4.6 (`https://www.w3.org/TR/WCAG21/#contrast-enhanced`) quy định ngưỡng tương phản nâng cao." |
| **10** | **Ghi chú bàn giao CI** | Chỉ viết lời trấn an mà không kèm lệnh tái lập | Đính kèm biên nhận tạo từ `--emit-receipt` kèm câu lệnh chạy lại được ngay. |

---

### 4. Xử Lý Tình Huống Ngoại Lệ

1. **Ví dụ minh họa nằm trong khối code**:
   - Verifier tự bỏ qua các khối code fenced khi quét con trỏ `file:line`. Bạn cứ đặt đường dẫn ví dụ trong ba dấu backtick để tránh báo lỗi nhầm.
2. **Đường dẫn web, mốc giờ và tỷ lệ tương phản**:
   - URL `https://...`, đồng hồ `09:30:00`, số phiên bản và tỷ lệ `12.6:1` đều được loại khỏi danh sách quét. Tool chỉ kiểm tra các đuôi file code và cấu hình thật.
3. **Định dạng đường dẫn đa hệ điều hành**:
   - Viết đường dẫn dùng dấu gạch xuôi (`scripts/foo.mjs:10-20`) trong báo cáo. File receipt tự chuẩn hóa gạch ngược của Windows để mã SHA-256 dùng chung tốt trên mọi máy.
4. **Nơi lưu file biên nhận**:
   - Xuất biên nhận tạm ra `os.tmpdir()` hoặc thư mục bị ignore để giữ `git status` luôn sạch sẽ.

---

### 5. Quy Trình Kiểm Tra Tự Động Trước Khi Bàn Giao

```bash
node scripts/verify_claim_grounding.mjs REPORT.md --root .
node scripts/verify_claim_grounding.mjs REPORT.md --root . --receipt cmd-receipt.json --emit-receipt out-receipt.json
node scripts/verify_claim_grounding.mjs --self-test
```

### 6. Checklist Kiểm Chứng Trước Khi Gửi Báo Cáo
- [ ] Mọi câu đã gắn đúng 1 trong 5 nhãn `PROPOSED`, `TRIED`, `EXECUTED`, `OBSERVED`, `VERIFIED` chưa?
- [ ] Mọi con trỏ `file:line` có tồn tại thật và đúng số dòng trong `--root` chưa?
- [ ] Có câu nào trộn `NOT_RUN` hoặc `SKIPPED` chung với `PASS` hoặc `VERIFIED` không?
- [ ] Đã chạy `node scripts/verify_claim_grounding.mjs <report.md> --root .` và nhận `exit code 0` chưa?
- [ ] Nếu kèm biên nhận lệnh, mã SHA-256 đã khớp khi băm lại chưa?
