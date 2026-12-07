/**
 * 意图识别测试运行器
 * 用法：node tests/run-intent-tests.mjs [verbose]
 * 输出：总体/分类准确率 + 全部失败用例明细
 */

import { detectIntent } from '../src/utils/intentDetector.js';
import { CASES } from './intent.cases.mjs';

const verbose = process.argv.includes('verbose');

let pass = 0, fail = 0;
const failures = [];
const byCategory = {}; // {expected: {pass, fail, misroutedTo:{}}}

for (const [question, expected] of CASES) {
  const accept = Array.isArray(expected) ? expected : [expected];
  const got = detectIntent(question);
  const ok = accept.includes(got);

  const cat = Array.isArray(expected) ? expected.join('|') : expected;
  byCategory[cat] = byCategory[cat] || { pass: 0, fail: 0, misrouted: {} };
  byCategory[cat][ok ? 'pass' : 'fail']++;
  if (!ok) {
    byCategory[cat].misrouted[got] = (byCategory[cat].misrouted[got] || 0) + 1;
    failures.push({ question, expected: accept.join('/'), got });
  }
  ok ? pass++ : fail++;
}

console.log('='.repeat(60));
console.log(`意图识别测试：${pass}/${CASES.length} 通过，准确率 ${(pass / CASES.length * 100).toFixed(1)}%`);
console.log('='.repeat(60));
console.log('\n【分类明细】');
for (const [cat, s] of Object.entries(byCategory)) {
  const total = s.pass + s.fail;
  const rate = (s.pass / total * 100).toFixed(0);
  const mis = Object.entries(s.misrouted).map(([k, v]) => `${k}×${v}`).join(', ');
  console.log(`  ${cat.padEnd(18)} ${s.pass}/${total} (${rate}%)${mis ? '  误判→ ' + mis : ''}`);
}
console.log('\n【失败用例】');
for (const f of failures) {
  console.log(`  ✗ "${f.question}"  期望 ${f.expected}  实得 ${f.got}`);
}
if (!failures.length) console.log('  （无）');

if (verbose) {
  console.log('\n【全部用例输出】');
  for (const [q] of CASES) console.log(`  ${detectIntent(q).padEnd(14)} ← ${q}`);
}
process.exit(failures.length > 8 ? 1 : 0); // 超过8个失败返回非零，便于脚本化
