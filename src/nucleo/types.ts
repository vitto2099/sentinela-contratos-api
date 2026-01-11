export interface JsonAssertion {
  path: string;
  equals?: unknown;
  type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
  exists?: boolean;
}

export interface ContractTestCase {
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
  expect: {
    status: number;
    maxLatencyMs?: number;
    headers?: Record<string, string>;
    json?: JsonAssertion[];
  };
  capture?: Record<string, string>;
}

export interface ContractSuite {
  suiteName: string;
  baseUrl: string;
  variables?: Record<string, string>;
  tests: ContractTestCase[];
}

export interface TestCaseResult {
  name: string;
  method: string;
  url: string;
  passed: boolean;
  statusCode: number | null;
  latencyMs: number;
  failures: string[];
}

export interface SuiteReport {
  suiteName: string;
  startedAt: string;
  total: number;
  passed: number;
  failed: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  maxLatencyMs: number;
  results: TestCaseResult[];
}
