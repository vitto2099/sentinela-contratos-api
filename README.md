# Sentinela Contratos API

🇧🇷 Português | 🇺🇸 [Read in English](./README.en.md)

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Engenharia de QA](https://img.shields.io/badge/QA-Contract%20Testing-8B5CF6)
![CI Ready](https://img.shields.io/badge/CI-JUnit%20%2B%20Markdown-22C55E)
![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-green)

CLI declarativa sem dependências externas para **testes de contrato de API, verificação de cabeçalhos de segurança e orçamento de latência (p95)**, escrita em **TypeScript + Node.js**. Projetada para pipelines de Engenharia de Qualidade (QA/CI), permite encadear requisições capturando tokens/IDs e emitir relatórios em **JUnit XML** e **Markdown** para GitHub Actions.

## Fluxo do Pipeline

```mermaid
flowchart LR
  Suite["Suíte de Contrato (JSON)"] --> Runner["Executor Sentinela"]
  Runner -->|Captura de Variáveis| Cadeia["Requisições Encadeadas ({{token}})"]
  Runner --> Validacoes["Status + Tipos/Valores JSON + Headers + Latência"]
  Validacoes --> Term["Relatório no Terminal"]
  Validacoes --> JUnit["JUnit XML (--junit)"]
  Validacoes --> MD["Resumo Markdown (--markdown)"]
```

## Estrutura de Pastas

```text
sentinela-contratos-api/
├── src/
│   ├── nucleo/        # Tipos, interpolação de variáveis, dot-path e runner HTTP
│   ├── relatorios/    # Formatadores Terminal, JUnit XML e Markdown
│   └── cli.ts         # Interface de linha de comando
├── exemplos/          # Suíte JSON de exemplo e template de workflow GitHub Actions
└── testes/            # Testes E2E contra servidor HTTP efêmero
```

## Recursos

- **Captura Encadeada de Variáveis:** Extrai campos de uma resposta (`capture: { token: "accessToken" }`) e injeta via `{{token}}` nos passos seguintes.
- **Asserções de Contrato:** Valida status HTTP, caminhos JSON aninhados (`item.tags`), tipos primitivos/arrays, headers de segurança e orçamento máximo de latência por rota.
- **Percentis de Latência:** Calcula automaticamente `p50`, `p95` e latência máxima da suíte.
- **Relatórios prontos para CI:** Terminal, JUnit XML e tabelas Markdown.

## Uso

```bash
node src/cli.ts --suite exemplos/sample-suite.json --base-url http://127.0.0.1:3001 --junit reports/junit.xml --markdown reports/summary.md
```

## Testes

```bash
npm test
```

## Licença

MIT © Vitor Camargo Kunicki (`vitto2099`)
