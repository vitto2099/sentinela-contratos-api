# Sentinela Contratos API (SpecSentinel)

🇺🇸 English | 🇧🇷 [Ler em Português](./README.md)

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![QA Engineering](https://img.shields.io/badge/QA-Contract%20Testing-8B5CF6)
![CI Ready](https://img.shields.io/badge/CI-JUnit%20%2B%20Markdown-22C55E)
![License](https://img.shields.io/badge/License-MIT-green)

Zero-dependency **API Contract, Security Header & Latency Budget CLI** written in **TypeScript + Node.js** for Quality Engineering pipelines. Write declarative JSON contract suites, chain tokens/IDs across requests, enforce p95 latency budgets, and emit **JUnit XML** and **GitHub Actions Markdown** summaries.

## Pipeline Flow

```mermaid
flowchart LR
  Suite["Contract Suite (JSON)"] --> Runner["Contract Runner"]
  Runner -->|Variable Capture| Chain["Chained Requests ({{token}})"]
  Runner --> Checks["Status + JSON Types/Values + Headers + Latency Budget"]
  Checks --> Term["Terminal Output"]
  Checks --> JUnit["JUnit XML (--junit)"]
  Checks --> MD["Markdown Report (--markdown)"]
```

## Folder Structure

```text
sentinela-contratos-api/
├── src/
│   ├── nucleo/        # Suite types, dot-path resolver, variable interpolation & runner
│   ├── relatorios/    # Terminal, JUnit XML & Markdown CI reporters
│   └── cli.ts         # Command-line entrypoint
├── exemplos/          # Sample REST contract suite & GitHub Actions workflow template
└── testes/            # E2E tests against an ephemeral HTTP server
```

## Features

- **Chained Variable Capture:** Extract values from one response (`capture: { token: "accessToken" }`) and interpolate them into downstream headers, paths, or JSON bodies.
- **Contract Assertions:** Validate HTTP status codes, nested JSON dot-paths (`item.tags`), primitive/array types, security header substrings, and per-route latency budgets.
- **Latency Percentiles:** Automatically computes `p50`, `p95`, and `max` latency across the run.
- **CI-Native Reporters:** Terminal output, JUnit XML, and GitHub Actions Markdown tables.

## Usage & Tests

```bash
node src/cli.ts --suite exemplos/sample-suite.json --base-url http://127.0.0.1:3001 --junit reports/junit.xml --markdown reports/summary.md

npm test
```

## License

MIT © Vitor Camargo Kunicki (`vitto2099`)
