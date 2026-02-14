import { performance } from 'node:perf_hooks';
import type { ContractSuite, SuiteReport, TestCaseResult } from './types.ts';
import {
  detectType,
  interpolateString,
  interpolateUnknown,
  percentile,
  resolvePath
} from './utils.ts';

export async function runContractSuite(
  suite: ContractSuite,
  overrides: { baseUrl?: string; variables?: Record<string, string> } = {}
): Promise<SuiteReport> {
  const vars: Record<string, string> = {
    ...(suite.variables ?? {}),
    ...(overrides.variables ?? {})
  };
  const baseUrl = (overrides.baseUrl ?? interpolateString(suite.baseUrl, vars)).replace(/\/+$/, '');
  const startedAt = new Date().toISOString();
  const results: TestCaseResult[] = [];

  for (const tc of suite.tests) {
    const resolvedPath = interpolateString(tc.path, vars);
    const url = `${baseUrl}${resolvedPath.startsWith('/') ? '' : '/'}${resolvedPath}`;
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(tc.headers ?? {})) {
      headers[k] = interpolateString(v, vars);
    }

    let bodyStr: string | undefined;
    if (tc.body !== undefined) {
      bodyStr = JSON.stringify(interpolateUnknown(tc.body, vars));
      if (!Object.keys(headers).some((h) => h.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const failures: string[] = [];
    let statusCode: number | null = null;
    const t0 = performance.now();

    try {
      const response = await fetch(url, {
        method: tc.method,
        headers,
        body: bodyStr
      });
      const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
      statusCode = response.status;

      if (response.status !== tc.expect.status) {
        failures.push(`Expected HTTP ${tc.expect.status}, received ${response.status}`);
      }

      if (tc.expect.maxLatencyMs !== undefined && latencyMs > tc.expect.maxLatencyMs) {
        failures.push(`Latency ${latencyMs}ms exceeded budget of ${tc.expect.maxLatencyMs}ms`);
      }

      for (const [headerName, expectedSubstr] of Object.entries(tc.expect.headers ?? {})) {
        const actual = response.headers.get(headerName);
        if (actual === null || !actual.toLowerCase().includes(expectedSubstr.toLowerCase())) {
          failures.push(
            `Header "${headerName}" expected to include "${expectedSubstr}", got "${actual ?? '<missing>'}"`
          );
        }
      }

      const rawText = await response.text();
      let parsedJson: unknown = undefined;
      const needsJson = Boolean(tc.expect.json?.length || tc.capture);
      if (needsJson) {
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          failures.push('Response body is not valid JSON');
        }
      }

      if (parsedJson !== undefined) {
        for (const check of tc.expect.json ?? []) {
          const val = resolvePath(parsedJson, check.path);
          if (check.exists === true && val === undefined) {
            failures.push(`JSON path "${check.path}" does not exist`);
          }
          if (check.exists === false && val !== undefined) {
            failures.push(`JSON path "${check.path}" expected not to exist, got ${JSON.stringify(val)}`);
          }
          if (check.type && detectType(val) !== check.type) {
            failures.push(
              `JSON path "${check.path}" expected type "${check.type}", got "${detectType(val)}"`
            );
          }
          if (check.equals !== undefined) {
            const expectedVal = interpolateUnknown(check.equals, vars);
            if (JSON.stringify(val) !== JSON.stringify(expectedVal)) {
              failures.push(
                `JSON path "${check.path}" expected ${JSON.stringify(expectedVal)}, got ${JSON.stringify(val)}`
              );
            }
          }
        }

        for (const [varName, jsonPath] of Object.entries(tc.capture ?? {})) {
          const extracted = resolvePath(parsedJson, jsonPath);
          if (extracted !== undefined && extracted !== null) {
            vars[varName] = String(extracted);
          }
        }
      }

      results.push({
        name: tc.name,
        method: tc.method,
        url,
        passed: failures.length === 0,
        statusCode,
        latencyMs,
        failures
      });
    } catch (err) {
      const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
      failures.push(`Network error: ${err instanceof Error ? err.message : String(err)}`);
      results.push({
        name: tc.name,
        method: tc.method,
        url,
        passed: false,
        statusCode,
        latencyMs,
        failures
      });
    }
  }

  const latencies = results.map((r) => r.latencyMs);
  const passed = results.filter((r) => r.passed).length;

  return {
    suiteName: suite.suiteName,
    startedAt,
    total: results.length,
    passed,
    failed: results.length - passed,
    p50LatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    maxLatencyMs: latencies.length ? Math.max(...latencies) : 0,
    results
  };
}
