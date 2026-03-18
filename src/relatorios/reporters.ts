import type { SuiteReport } from '../nucleo/types.ts';

function xmlEscape(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function formatTerminalReport(report: SuiteReport): string {
  const lines: string[] = [];
  lines.push(`\nSpecSentinel :: ${report.suiteName}`);
  lines.push('='.repeat(60));

  for (const r of report.results) {
    const icon = r.passed ? '[PASS]' : '[FAIL]';
    lines.push(`${icon} ${r.method} ${r.name} (${r.statusCode ?? 'ERR'}, ${r.latencyMs}ms)`);
    for (const f of r.failures) {
      lines.push(`       -> ${f}`);
    }
  }

  lines.push('-'.repeat(60));
  lines.push(
    `Summary: ${report.passed}/${report.total} passed | p50=${report.p50LatencyMs}ms | p95=${report.p95LatencyMs}ms | max=${report.maxLatencyMs}ms`
  );
  return lines.join('\n');
}

export function formatJUnitXml(report: SuiteReport): string {
  const cases = report.results
    .map((r) => {
      const timeSec = (r.latencyMs / 1000).toFixed(4);
      if (r.passed) {
        return `  <testcase name="${xmlEscape(r.name)}" classname="${xmlEscape(report.suiteName)}" time="${timeSec}" />`;
      }
      const msg = xmlEscape(r.failures.join('; '));
      return `  <testcase name="${xmlEscape(r.name)}" classname="${xmlEscape(report.suiteName)}" time="${timeSec}">\n    <failure message="${msg}">${msg}</failure>\n  </testcase>`;
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuite name="${xmlEscape(report.suiteName)}" tests="${report.total}" failures="${report.failed}" timestamp="${report.startedAt}">`,
    cases,
    '</testsuite>'
  ].join('\n');
}

export function formatMarkdownReport(report: SuiteReport): string {
  const rows = report.results.map(
    (r) =>
      `| ${r.passed ? 'PASS' : 'FAIL'} | \`${r.method}\` | ${r.name} | ${r.statusCode ?? 'ERR'} | ${r.latencyMs} ms | ${r.failures.join('<br/>') || 'OK'} |`
  );

  return [
    `## SpecSentinel Report — ${report.suiteName}`,
    '',
    `- **Passed:** ${report.passed}/${report.total}`,
    `- **Latency:** p50 \`${report.p50LatencyMs}ms\` · p95 \`${report.p95LatencyMs}ms\` · max \`${report.maxLatencyMs}ms\``,
    '',
    '| Result | Method | Case | Status | Latency | Details |',
    '|---|---|---|---|---|---|',
    ...rows
  ].join('\n');
}
