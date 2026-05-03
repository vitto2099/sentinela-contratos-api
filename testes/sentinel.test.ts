import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { formatJUnitXml, formatMarkdownReport } from '../src/relatorios/reporters.ts';
import { runContractSuite } from '../src/nucleo/runner.ts';
import type { ContractSuite } from '../src/nucleo/types.ts';

describe('SpecSentinel contract runner & CI reporters', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/auth' && req.method === 'POST') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff'
        });
        return res.end(JSON.stringify({ token: 'tok_live_987', role: 'qa' }));
      }
      if (req.url === '/items/42' && req.headers.authorization === 'Bearer tok_live_987') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ item: { id: 42, tags: ['api', 'qa'], active: true } }));
      }
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'unauthorized' }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('chains captured variables across steps and validates headers, types, and latency', async () => {
    const suite: ContractSuite = {
      suiteName: 'E2E Contract Verification',
      baseUrl,
      variables: { itemId: '42' },
      tests: [
        {
          name: 'Authenticate and capture token',
          method: 'POST',
          path: '/auth',
          expect: {
            status: 200,
            maxLatencyMs: 500,
            headers: { 'x-content-type-options': 'nosniff' },
            json: [
              { path: 'token', type: 'string', exists: true },
              { path: 'role', equals: 'qa' }
            ]
          },
          capture: { authToken: 'token' }
        },
        {
          name: 'Fetch protected resource using captured token',
          method: 'GET',
          path: '/items/{{itemId}}',
          headers: { Authorization: 'Bearer {{authToken}}' },
          expect: {
            status: 200,
            json: [
              { path: 'item.id', type: 'number', equals: 42 },
              { path: 'item.tags', type: 'array' },
              { path: 'item.active', type: 'boolean', equals: true }
            ]
          }
        }
      ]
    };

    const report = await runContractSuite(suite);
    assert.equal(report.passed, 2);
    assert.equal(report.failed, 0);
    assert.ok(report.p95LatencyMs >= 0);

    const xml = formatJUnitXml(report);
    assert.match(xml, /<testsuite name="E2E Contract Verification" tests="2" failures="0"/);

    const md = formatMarkdownReport(report);
    assert.match(md, /## SpecSentinel Report — E2E Contract Verification/);
    assert.match(md, /\| PASS \| `GET` \| Fetch protected resource/);
  });

  it('captures contract and status failures cleanly', async () => {
    const report = await runContractSuite({
      suiteName: 'Negative Security Check',
      baseUrl,
      tests: [
        {
          name: 'Reject missing token',
          method: 'GET',
          path: '/items/42',
          expect: {
            status: 200,
            json: [{ path: 'item.id', exists: true }]
          }
        }
      ]
    });
    assert.equal(report.failed, 1);
    assert.equal(report.results[0].statusCode, 401);
    assert.match(report.results[0].failures[0], /Expected HTTP 200, received 401/);
  });
});
