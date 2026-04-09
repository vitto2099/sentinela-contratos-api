#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { formatJUnitXml, formatMarkdownReport, formatTerminalReport } from './relatorios/reporters.ts';
import { runContractSuite } from './nucleo/runner.ts';
import type { ContractSuite } from './nucleo/types.ts';

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = 'true';
      }
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.suite || args.help) {
    console.log(
      'Usage: node src/cli.ts --suite <path.json> [--base-url <url>] [--junit <out.xml>] [--markdown <out.md>]'
    );
    process.exit(args.help ? 0 : 1);
  }

  const suitePath = path.resolve(process.cwd(), args.suite);
  const suite = JSON.parse(fs.readFileSync(suitePath, 'utf8')) as ContractSuite;
  const report = await runContractSuite(suite, { baseUrl: args['base-url'] });

  console.log(formatTerminalReport(report));

  if (args.junit) {
    fs.mkdirSync(path.dirname(path.resolve(args.junit)), { recursive: true });
    fs.writeFileSync(args.junit, formatJUnitXml(report), 'utf8');
  }
  if (args.markdown) {
    fs.mkdirSync(path.dirname(path.resolve(args.markdown)), { recursive: true });
    fs.writeFileSync(args.markdown, formatMarkdownReport(report), 'utf8');
  }

  process.exit(report.failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
