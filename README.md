# 🤖 GitHub Copilot Action

> Use GitHub Copilot in your CI/CD workflows with flexible prompts, structured outputs, and seamless GitHub integration.

[![GitHub Action](https://img.shields.io/badge/GitHub-Action-blue?logo=github)](https://github.com/mvkaran/gh-copilot)
[![SDK Powered](https://img.shields.io/badge/Powered%20by-Copilot%20SDK-purple)](https://github.com/github/copilot-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📑 Table of Contents

- [✨ Features](#-features)
- [🚀 Quick Start](#-quick-start)
- [📖 Usage Examples](#-usage-examples)
  - [Basic Example](#basic-example)
  - [Prompt from File](#prompt-from-file)
  - [Structured JSON Output](#structured-json-output)
  - [Custom System Prompt](#custom-system-prompt)
  - [Complete Workflow](#complete-workflow)
- [⚙️ Configuration](#️-configuration)
  - [Inputs](#inputs)
  - [Outputs](#outputs)
  - [Token Setup](#-token-setup)
- [📋 Output Formats & Schemas](#-output-formats--schemas)
- [🔌 GitHub MCP Integration](#-github-mcp-integration)
- [🎯 Data Access Strategies](#-data-access-strategies)
- [📚 Use Case Examples](#-use-case-examples)
- [🔧 Troubleshooting](#-troubleshooting)
- [🔒 Security](#-security)
- [📄 License & Contributing](#-license--contributing)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔗 **SDK-Powered** | Built on the official [GitHub Copilot SDK](https://github.com/github/copilot-sdk) |
| ⚡ **Automatic Setup** | Installs and configures Copilot CLI automatically |
| 📝 **Flexible Prompts** | Inline text or file-based with GitHub Actions expression support |
| 🧠 **Model Selection** | Choose specific Copilot models available in your Copilot subscription (GPT-5, Claude, etc.) |
| 📊 **Structured Output** | Define exact JSON/YAML/Markdown schemas for reliable parsing |
| ✅ **Format Validation** | Automatic syntax validation for JSON, YAML, Markdown |
| 🌐 **GitHub MCP** | Access repos, issues, PRs via Model Context Protocol |
| 💾 **Output Persistence** | Save responses to files for downstream steps |

---

## 🚀 Quick Start

```yaml
- name: Ask Copilot
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Explain what this repository does in 3 sentences"
```

> 💡 **Need a token?** Create a [Fine-grained PAT](https://github.com/settings/tokens?type=beta) with `Copilot Requests` permission.

---

## 📖 Usage Examples

### Basic Example

```yaml
- name: Ask Copilot
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Explain what this repository does in 3 sentences"
    output-format: text
```

### Prompt from File

```yaml
- name: Generate Documentation
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt-file: .github/prompts/generate-docs.txt
    output-format: markdown
    output-file: docs/generated.md
```

### Structured JSON Output

Use `output-schema` to get reliable, parseable responses:

```yaml
- name: Triage Issue
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: |
      Analyze issue #${{ github.event.issue.number }}
      Title: ${{ github.event.issue.title }}
    output-format: json
    output-schema: |
      {
        "type": "bug|feature|documentation|question",
        "severity": "critical|high|medium|low",
        "affected_areas": ["string array"],
        "needs_more_info": boolean
      }
```

### Custom System Prompt

```yaml
- name: Generate Code
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Create a TypeScript function to validate email addresses"
    system-prompt: |
      You are a senior TypeScript developer.
      Follow these conventions:
      - Use strict type checking
      - Include JSDoc comments
      - Follow functional programming patterns
    output-format: text
```

### Complete Workflow

<details>
<summary>📄 Click to expand full workflow example</summary>

```yaml
name: AI Issue Triage
on:
  issues:
    types: [opened]

jobs:
  triage:
    runs-on: ubuntu-latest
    permissions:
      issues: write
    steps:
      - name: Analyze Issue
        uses: mvkaran/gh-copilot@v1
        id: triage
        with:
          copilot-token: ${{ secrets.COPILOT_TOKEN }}
          github-mcp-token: ${{ secrets.GITHUB_TOKEN }}
          prompt: |
            Analyze issue #${{ github.event.issue.number }}
            Title: ${{ github.event.issue.title }}
            Body: ${{ toJSON(github.event.issue.body) }}
            
            Determine the type, priority, and suggest labels.
          output-format: json
          output-schema: |
            {
              "type": "bug|feature|question|documentation",
              "priority": "critical|high|medium|low",
              "labels": ["array of suggested labels"],
              "summary": "one-line summary",
              "needs_more_info": true/false
            }
      
      - name: Apply Labels
        if: steps.triage.outputs.validation-status == 'valid'
        uses: actions/github-script@v7
        with:
          script: |
            const triage = JSON.parse(`${{ steps.triage.outputs.response }}`);
            
            // Add suggested labels
            await github.rest.issues.addLabels({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              labels: triage.labels
            });
            
            // Post triage summary as comment
            await github.rest.issues.createComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              body: `### 🤖 AI Triage Summary\n\n**Type:** ${triage.type}\n**Priority:** ${triage.priority}\n**Summary:** ${triage.summary}`
            });
```

</details>

---

## ⚙️ Configuration

### Inputs

| Input | Required | Default | Description |
|:------|:--------:|:-------:|:------------|
| `copilot-token` | ✅ | - | GitHub token with `Copilot Requests` permission |
| `github-mcp-token` | - | - | Token for MCP server (enables GitHub context access) |
| `github-mcp-server-url` | - | *see [action.yml](action.yml)* | MCP server URL |
| `mcp-servers` | - | - | Additional MCP servers (inline JSON) |
| `mcp-servers-file` | - | - | Path to MCP servers config file |
| `prompt` | ⚠️ | - | Inline prompt text |
| `prompt-file` | ⚠️ | - | Path to prompt file |
| `model` | - | - | Model to use (e.g., `gpt-5.2`, `claude-sonnet-4.5`) |
| `output-format` | - | `text` | Format: `text`, `json`, `yaml`, `markdown` |
| `output-schema` | - | - | Schema for structured output |
| `output-schema-file` | - | - | Path to schema file |
| `output-file` | - | - | Save response to file |
| `cli-version` | - | `latest` | Copilot CLI version |
| `timeout` | - | `5` | Timeout in minutes (1-30) |
| `system-prompt` | - | - | Additional system context |

> ⚠️ Either `prompt` or `prompt-file` must be provided (but not both)

### Outputs

| Output | Description |
|:-------|:------------|
| `response` | The complete response from Copilot |
| `validation-status` | `valid`, `invalid`, or `error` |
| `validation-errors` | Details if validation failed |

---

### 🔑 Token Setup

This action uses **three distinct tokens**:

```mermaid
flowchart LR
    subgraph Tokens
        A[🔐 COPILOT_TOKEN]
        B[📖 GITHUB_MCP_TOKEN]
        C[🔧 GITHUB_TOKEN]
    end
    
    A -->|"Copilot API"| D[Generate Responses]
    B -->|"MCP Server"| E[Read GitHub Context]
    C -->|"Workflow"| F[Other Steps]
```

#### 1. `COPILOT_TOKEN` (Required)

| Property | Value |
|----------|-------|
| **Purpose** | Authenticate with Copilot API |
| **Type** | Fine-grained PAT |
| **Permission** | `Copilot Requests` (Read/Write) |
| **Input** | `copilot-token` |

> ⚠️ Standard `GITHUB_TOKEN` does **not** have Copilot permissions

#### 2. `GITHUB_MCP_TOKEN` (Recommended)

| Property | Value |
|----------|-------|
| **Purpose** | Read GitHub context (files, issues, PRs) |
| **Type** | `GITHUB_TOKEN` or PAT |
| **Permissions** | Contents, Issues, PRs (Read) |
| **Input** | `github-mcp-token` |

#### 3. `GITHUB_TOKEN` (Standard)

Use for other workflow steps. Pass as `github-mcp-token` if you want Copilot to access repo context.

---

### 🔧 Custom MCP Configuration

Add custom MCP servers using `mcp-servers` or `mcp-servers-file`:

```json
{
  "mcpServers": {
    "my-custom-server": {
      "type": "http",
      "url": "https://mcp.example.com",
      "tools": ["custom_tool"]
    }
  }
}
```

---

## 📋 Output Formats & Schemas

### Supported Formats

| Format | Validation | Use Case |
|:-------|:-----------|:---------|
| `json` | JSON.parse() | Structured data, API responses |
| `yaml` | js-yaml parser | Config files, structured docs |
| `markdown` | Non-empty check | Documentation, reports |
| `text` | None (always valid) | Freeform responses |

### Using Output Schema

The `output-schema` parameter guides Copilot to return exact structures:

<details>
<summary>📊 JSON Schema Example</summary>

```yaml
output-format: json
output-schema: |
  {
    "labels": ["bug", "feature"],
    "priority": "high|medium|low",
    "reasoning": "string explanation"
  }
```

</details>

<details>
<summary>📝 YAML Schema Example</summary>

```yaml
output-format: yaml
output-schema: |
  metadata:
    version: "1.0"
    type: "analysis"
  results:
    - item: "string"
      score: 0-100
```

</details>

<details>
<summary>📄 Markdown Schema Example</summary>

```yaml
output-format: markdown
output-schema: |
  # Title
  
  ## Section 1
  Content here
  
  ## Section 2
  Content here
```

</details>

### Benefits of Using Schemas

- ✅ Consistent response structure
- ✅ Reliable parsing
- ✅ Fewer validation errors
- ✅ Self-documenting expected format

### Validation Behavior

If validation fails:
1. Sets `validation-status` to `invalid`
2. Populates `validation-errors` with details
3. **Still outputs the response** (for manual handling)
4. Logs a warning (doesn't fail the workflow)

---

## 🔌 GitHub MCP Integration

The action automatically configures the GitHub MCP server, enabling Copilot to:

| Capability | Description |
|:-----------|:------------|
| 📁 **Repository Access** | Read repo info, files, and code |
| 🐛 **Issues** | Query and analyze issues |
| 🔀 **Pull Requests** | Review PRs and changes |
| ⚡ **Actions Context** | Access workflow information |

> 💡 Just provide `github-mcp-token` — no additional setup required!

---

## 🎯 Data Access Strategies

Choose the right method for accessing GitHub data:

```mermaid
flowchart TD
    A{What data do you need?} --> B[Basic metadata?]
    A --> C[Specific data point?]
    A --> D[AI explores context?]
    
    B -->|"PR number, title, author"| E[📦 GitHub Actions Context]
    C -->|"Filtered/transformed data"| F[🔧 GitHub REST API]
    D -->|"Dynamic discovery"| G[🌐 GitHub MCP]
    
    E --> H["${{ github.event.* }}"]
    F --> I[actions/github-script]
    G --> J[github-mcp-token]
```

### Comparison

| Method | Best For | Pros | Cons |
|:-------|:---------|:-----|:-----|
| **Actions Context** | Static metadata | ⚡ Instant, no API calls | Limited to event payload |
| **REST API** | Specific data | 🎯 Precise control | More boilerplate |
| **GitHub MCP** | Dynamic discovery | 🤖 AI-driven fetching | Less control |

### Decision Guide

<details>
<summary>📦 <strong>Use GitHub Actions Context when...</strong></summary>

- You need basic metadata (PR number, author, title)
- Data is in the workflow event payload
- You want zero latency

```yaml
prompt: |
  Review PR #${{ github.event.pull_request.number }}
  Title: ${{ github.event.pull_request.title }}
```

</details>

<details>
<summary>🔧 <strong>Use GitHub REST API when...</strong></summary>

- You need specific, filtered data
- You want to pre-process before sending to AI
- You need precise control over API calls

```yaml
- uses: actions/github-script@v7
  id: data
  with:
    script: |
      const comments = await github.rest.issues.listComments({...});
      return comments.data.filter(c => c.user.login === 'bot');
```

</details>

<details>
<summary>🌐 <strong>Use GitHub MCP when...</strong></summary>

- AI needs to explore/discover context
- Dealing with large datasets
- Building agentic workflows

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    github-mcp-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: "Summarize all discussions on this issue"
```

</details>

### Best Practice: Combine Strategies

```yaml
- name: Analyze PR
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    github-mcp-token: ${{ secrets.GITHUB_TOKEN }}  # MCP for context
    prompt: |
      Analyze PR #${{ github.event.pull_request.number }}  # Actions context
      in repository ${{ github.repository }}
      
      Use GitHub MCP tools to review code changes and check related issues.
```

> 💡 **Tip**: Use `toJSON()` for multiline data: `${{ toJSON(github.event.issue.body) }}`

---

## 📚 Use Case Examples

### 🏷️ Issue Triage

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this issue and suggest labels and priority"
    output-format: json
    output-schema: |
      {
        "labels": ["array of label names"],
        "priority": "high|medium|low",
        "reasoning": "brief explanation"
      }
```

### 📝 Issue Summarizer

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Summarize this issue discussion into a TLDR"
    output-format: markdown
    output-schema: |
      # TLDR
      
      ## Overview
      [summary]
      
      ## Key Points
      - [point 1]
      
      ## Next Steps
      - [action 1]
```

### 👥 CODEOWNERS Suggester

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze new files in this PR and suggest CODEOWNERS entries"
    output-format: json
    output-schema: |
      {
        "suggestions": [
          {"pattern": "path/*", "owners": ["@username"], "reasoning": "why"}
        ]
      }
```

### 🔗 PR Dependency Analyzer

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Identify dependencies and conflicts for this PR"
    output-format: json
    output-schema: |
      {
        "depends_on": [{"type": "issue|pr", "number": 123}],
        "conflicts_with": [{"pr_number": 456, "severity": "high"}],
        "merge_risk": "low|medium|high"
      }
```

### 📋 Release Notes Generator

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Generate release notes from commits since last release"
    output-format: markdown
    output-file: RELEASE_NOTES.md
```

### ⚙️ Config File Generator

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Create a GitHub Actions CI/CD workflow with tests"
    output-format: yaml
    output-file: .github/workflows/ci.yml
```

---

## 🔧 Troubleshooting

### ❌ Token Issues

| Problem | Solution |
|:--------|:---------|
| `GITHUB_TOKEN` doesn't work | Use a Fine-grained PAT with `Copilot Requests` permission |
| Token expired | Regenerate your PAT |
| Wrong permissions | Ensure `Copilot Requests` is enabled |

### ❌ Output Validation Fails

| Problem | Solution |
|:--------|:---------|
| Response not in expected format | Add clearer format instructions to prompt |
| JSON parsing errors | Use `output-schema` to guide structure |
| Unexpected content | Add `system-prompt` with formatting rules |

---

## 🔒 Security

| Guideline | Description |
|:----------|:------------|
| 🚫 Never commit tokens | Use GitHub Secrets |
| 🔐 Use secrets | `${{ secrets.COPILOT_TOKEN }}` |
| 🔒 Secure communication | All traffic via GitHub infrastructure |

---

## 📄 License & Contributing

### License

MIT — see [LICENSE](LICENSE)

### Contributing

Contributions welcome! Please open an issue or submit a pull request.

For details on how this action works internally, see [IMPLEMENTATION.md](IMPLEMENTATION.md).

### Support

- 📝 [Open an issue](https://github.com/mvkaran/gh-copilot/issues)
- 📚 [GitHub Copilot Docs](https://docs.github.com/copilot)
- 🔧 [Copilot SDK Docs](https://github.com/github/copilot-sdk)

---

<div align="center">

**[⬆ Back to top](#-github-copilot-action)**

Made with ❤️ for the GitHub community

🤝 *Crafted by humans with their AI sidekick — yes, I used Copilot to build a Copilot action. Very meta.*

</div>
