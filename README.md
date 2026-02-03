# GitHub Copilot Action

A reusable GitHub Action that enables you to use GitHub Copilot in your CI/CD workflows. Powered by the official [GitHub Copilot SDK](https://github.com/github/copilot-sdk/blob/main/nodejs/README.md), this action provides flexible prompt handling, model selection, structured output validation, and seamless integration with GitHub resources via the Model Context Protocol (MCP).

## Features

- **SDK-Powered**: Built on the official GitHub Copilot SDK for reliable AI integration in GitHub Actions
- **Automatic Setup**: Automatically installs and configures the Copilot CLI required by the SDK
- **Flexible Prompts**: Specify prompts as inline text or from files with full GitHub Actions expression interpolation support
- **Model Selection**: Choose specific Copilot models for your tasks
- **Structured Output**: Use output-schema to specify exact JSON/YAML/Markdown structure for reliable, parseable responses
- **Output Format Validation**: Validate responses in JSON, YAML, Markdown, or plain text with automatic syntax checking
- **Token Validation**: Verify GitHub token validity and Copilot access before execution
- **GitHub MCP Integration**: Access GitHub resources (repos, issues, PRs, etc.) using the Model Context Protocol
- **Output Persistence**: Save responses to files for downstream workflow steps

## Usage

### Basic Example

```yaml
- name: Ask Copilot
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Explain what this repository does in 3 sentences"
    output-format: text
```

### Using a Prompt File

```yaml
- name: Generate Documentation
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt-file: .github/prompts/generate-docs.txt
    output-format: markdown
    output-file: docs/generated.md
```

### With Model Selection and Structured JSON Output

```yaml
- name: Analyze Issue
  uses: mvkaran/gh-copilot@v1
  id: analyze
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this issue and suggest labels and priority"
    model: gpt-4
    output-format: json
    output-schema: |
      {
        "labels": ["array of suggested labels"],
        "priority": "high|medium|low",
        "reasoning": "explanation for suggestions"
      }
```

### With Output Schema for Structured Data

The `output-schema` parameter ensures Copilot returns data in your exact required structure:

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

### With Interpolated Variables

```yaml
- name: Review Pull Request
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    github-mcp-token: ${{ secrets.GITHUB_TOKEN }}
    prompt: |
      Review PR #${{ github.event.pull_request.number }} 
      Title: ${{ github.event.pull_request.title }}
      Author: ${{ github.event.pull_request.user.login }}
      
      Please provide a code review in markdown format.
    output-format: markdown
    output-file: review.md
```

### With Custom System Prompt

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

### Complete Workflow Example

```yaml
name: AI Code Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  ai-review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      
      - name: Get PR Diff
        id: diff
        run: |
          git diff origin/${{ github.base_ref }}...HEAD > pr-diff.txt
      
      - name: AI Review
        uses: mvkaran/gh-copilot@v1
        id: review
        with:
          copilot-token: ${{ secrets.COPILOT_TOKEN }}
          github-mcp-token: ${{ secrets.GITHUB_TOKEN }}
          prompt-file: .github/prompts/review-template.txt
          output-format: markdown
          output-file: review.md
      
      - name: Post Review Comment
        if: steps.review.outputs.validation-status == 'valid'
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('fs');
            const review = fs.readFileSync('review.md', 'utf8');
            await github.rest.issues.createComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              body: review
            });
```

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `copilot-token` | Yes | - | GitHub token for accessing Copilot API. Must have `Copilot Requests` permission |
| `github-mcp-token` | No | - | GitHub token for MCP server access (Read access). If omitted, context access is limited |
| `github-mcp-server-url` | No | `https://api.githubcopilot.com/mcp/readonly` | URL for the GitHub MCP server |
| `mcp-servers` | No | - | JSON configuration for additional MCP servers (merged with default) |
| `mcp-servers-file` | No | - | Path to JSON file containing MCP server configuration |
| `prompt` | No* | - | The prompt text to send to Copilot. Supports GitHub Actions expressions |
| `prompt-file` | No* | - | Path to a file containing the prompt. Content will be interpolated |
| `model` | No | (default) | The Copilot model to use (e.g., `gpt-4`, `claude-3.5-sonnet`) |
| `output-format` | No | `text` | Expected output format: `text`, `json`, `yaml`, or `markdown` |
| `output-schema` | No | - | Schema or structure specification for the output |
| `output-schema-file` | No | - | Path to a file containing the output schema |
| `output-file` | No | - | Path to save the Copilot response to a file |
| `cli-version` | No | `latest` | Version of Copilot CLI to install (e.g., `1.0.0`) |
| `timeout` | No | `5` | Timeout in minutes for Copilot response (1-30) |
| `system-prompt` | No | - | Additional system prompt to provide context |

\* Either `prompt` or `prompt-file` must be provided (but not both)

### Token Configuration

This action uses three types of tokens that serve distinct purposes:

1.  **`COPILOT_TOKEN`** (Input: `copilot-token`)
    *   **Purpose**: Authenticates with the GitHub Copilot API to generate responses.
    *   **Required**: Yes.
    *   **Generation**: Create a Fine-grained Personal Access Token (PAT).
    *   **Permissions**: Must have `Copilot Requests` (Read/Write) permission.
    *   **Note**: The standard GITHUB_TOKEN in workflows cannot currently be granted this permission. The action ensures the `GITHUB_TOKEN` environment variable used by workflows is **NOT** modified or overwritten.

2.  **`GITHUB_MCP_TOKEN`** (Input: `github-mcp-token`)
    *   **Purpose**: Authenticates with the GitHub MCP server to read repository context (files, issues, PRs).
    *   **Required**: No (but recommended for context-aware responses).
    *   **Generation**: Use `${{ secrets.GITHUB_TOKEN }}` or a PAT.
    *   **Permissions**: Metadata (Read), Contents (Read), Issues (Read), Pull Requests (Read).

3.  **`GITHUB_TOKEN`** (Standard Workflow Token)
    *   **Purpose**: Used by other steps in your workflow (e.g., checkout, creating comments).
    *   **Pass to Action**: Passed as `github-mcp-token` if you want Copilot to use it for context gathering.

### Custom MCP Configuration

You can configure additional MCP servers or override the default GitHub MCP server using `mcp-servers` (inline JSON) or `mcp-servers-file`.

Example `mcp-servers-file` (`mcp-settings.json`):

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

## Outputs

| Output | Description |
|--------|-------------|
| `response` | The complete response from Copilot |
| `validation-status` | Status of output format validation: `valid`, `invalid`, or `error` |
| `validation-errors` | Any validation errors encountered during format validation |

## Output Format and Schema

The action validates responses based on the specified `output-format`:

- **json**: Validates JSON syntax using `JSON.parse()`
- **yaml**: Validates YAML syntax using `js-yaml`
- **markdown**: Basic validation (non-empty content)
- **text**: No validation (always valid)

### Using Output Schema for Structured Data

The `output-schema` parameter is crucial for getting reliable, structured responses. When specified, the schema is included in the system prompt to guide Copilot:

```yaml
output-format: json
output-schema: |
  {
    "field1": "description of field1",
    "field2": ["array of items"],
    "nested": {
      "subfield": "value"
    }
  }
```

**Benefits:**
- Ensures consistent response structure
- Makes parsing more reliable
- Reduces validation errors
- Documents expected output format

**Examples:**

For JSON:
```yaml
output-schema: |
  {
    "labels": ["bug", "feature"],
    "priority": "high|medium|low",
    "reasoning": "string explanation"
  }
```

For YAML:
```yaml
output-schema: |
  metadata:
    version: "1.0"
    type: "analysis"
  results:
    - item: "string"
      score: 0-100
```

For Markdown:
```yaml
output-schema: |
  # Title
  
  ## Section 1
  Content here
  
  ## Section 2
  Content here
```

If validation fails, the action:
1. Sets `validation-status` to `invalid`
2. Sets `validation-errors` with error details
3. Still outputs the response (allows manual handling)
4. Logs a warning but doesn't fail the workflow

## System Prompt and Prompt Strategy

The action uses a structured approach to prompting to ensure reliable results:

1.  **System Prompts**: The action constructs a system prompt (identity & basic rules) + any content from the `system-prompt` input.
2.  **System Message**: This constructed system prompt is passed to the SDK via the `systemMessage` option when creating a session. The SDK automatically appends this to its own internal system prompts (which handle tool definitions and environment context).
3.  **User Prompt**: Your `prompt` or `prompt-file` content is combined with the `output-format` instructions and `output-schema`. This ensures the model receives the formatting requirements as part of the immediate task.

## GitHub MCP Server Integration

This action automatically configures the GitHub MCP (Model Context Protocol) server using your provided token. This enables Copilot to:

- Access repository information
- Read files and code
- Query issues and pull requests
- Review code changes
- Access GitHub Actions context
- And more!

The MCP server is configured automatically - you don't need any additional setup.

## Choosing Your Data Access Strategy

When building workflows with this action, you have three primary methods to access GitHub data and repository context. Each has distinct use cases, benefits, and trade-offs.

### Comparison Table

| Method | When to Use | Pros | Cons | Common Use Cases |
|--------|-------------|------|------|------------------|
| **GitHub Actions Context**<br/>(`github.*`, `env.*`) | Static, workflow-scoped data that's available at runtime | ✅ No API calls needed<br/>✅ Instant access<br/>✅ No token/permission concerns<br/>✅ Simple syntax | ❌ Limited to current workflow context<br/>❌ Can't access historical data<br/>❌ Multiline values need escaping with `toJSON()` | • PR/Issue metadata (title, author, number)<br/>• Repository info (name, owner, branch)<br/>• Workflow trigger details<br/>• Event payloads |
| **GitHub REST API**<br/>(via `actions/github-script`) | When you need specific data points or want full control over what's fetched | ✅ Precise control over what data to fetch<br/>✅ Can pre-process/filter data<br/>✅ Familiar API for developers<br/>✅ Good for small, specific queries | ❌ Requires separate workflow steps<br/>❌ More verbose (extra boilerplate)<br/>❌ Manual pagination management<br/>❌ Data needs to be serialized/passed between steps | • Fetching specific issue comments<br/>• Getting PR file diffs<br/>• Searching for specific labels<br/>• Pre-filtering large datasets<br/>• When you need exactly one data point |
| **GitHub MCP**<br/>(via `github-mcp-token`) | When the AI needs flexible context or you're unsure what data it will need | ✅ AI decides what data to fetch<br/>✅ Handles pagination automatically<br/>✅ More natural/agentic workflow<br/>✅ Fewer workflow steps<br/>✅ Can fetch related data dynamically | ❌ Requires `github-mcp-token` input<br/>❌ Less control over what's fetched<br/>❌ May fetch more than needed<br/>❌ Debugging is less transparent | • Issue/PR summarization (TLDR)<br/>• Code review analysis<br/>• Dependency detection<br/>• Documentation generation<br/>• When AI needs to explore context |

### Decision Guide

**Use GitHub Actions Context when:**
- You need basic metadata like PR number, author, title, or repository name
- The data is already in the workflow event payload
- You want zero latency and no API calls
- Example: `${{ github.event.issue.title }}`, `${{ github.repository }}`

**Use GitHub REST API when:**
- You need a specific, well-defined piece of data
- You want to pre-filter or transform data before sending to AI
- You're working with small datasets that fit in workflow variables
- You need precise control over API calls for performance/cost reasons
- Example: Fetching only comments from a specific user, getting files changed in last 3 commits

**Use GitHub MCP when:**
- The AI needs to explore or discover relevant context
- You're dealing with potentially large datasets (many comments, files, PRs)
- You want the AI to make intelligent decisions about what data to fetch
- You're building agentic/autonomous workflows where the AI determines its data needs
- Example: Summarizing a 50+ comment issue thread, analyzing PR dependencies

### Best Practices

**Combine strategies for optimal results:**

```yaml
- name: Analyze PR
  uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    github-mcp-token: ${{ secrets.GITHUB_TOKEN }}  # Enable MCP for flexible context access
    prompt: |
      Analyze PR #${{ github.event.pull_request.number }}  # Use Actions context for basic metadata
      in repository ${{ github.repository }}
      by author ${{ toJSON(github.event.pull_request.user.login) }}  # Sanitize with toJSON()
      
      Use the GitHub MCP tools to:  # Let AI fetch detailed data
      - Review the code changes
      - Check related issues
      - Analyze the discussion thread
```

**For multiline or special character data, always use `toJSON()`:**

```yaml
# ✅ Safe - handles newlines, quotes, special characters
Title: ${{ toJSON(github.event.issue.title) }}
Body: ${{ toJSON(github.event.issue.body) }}

# ❌ Unsafe - may break with multiline content
Body: ${{ github.event.issue.body }}
```

## Requirements

- GitHub Actions runner with Node.js 20+
- A GitHub token with Copilot access
- The token must have appropriate permissions for any GitHub resources you want to access

## Security Considerations

- Never commit tokens to your repository
- Use `secrets.GITHUB_TOKEN` or store PATs in GitHub Secrets
- The action validates tokens before making API calls
- All communication with Copilot uses GitHub's secure infrastructure

## Examples by Use Case

### 1. Issue Triage and Labeling

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze this issue and suggest appropriate labels and priority"
    output-format: json
    output-schema: |
      {
        "labels": ["array of label names"],
        "priority": "high|medium|low",
        "reasoning": "brief explanation"
      }
```

### 2. Issue Discussion Summarizer

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Summarize this lengthy issue discussion into a TLDR"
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

### 3. CODEOWNERS Suggester

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Analyze new files in this PR and suggest CODEOWNERS entries"
    output-format: json
    output-schema: |
      {
        "suggestions": [
          {
            "pattern": "path/*",
            "owners": ["@username"],
            "reasoning": "why"
          }
        ]
      }
```

### 4. PR Dependency Analyzer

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

### 5. Release Notes Generator

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Generate release notes from the commits since the last release"
    output-format: markdown
    output-file: RELEASE_NOTES.md
```

### 6. Configuration File Generator

```yaml
- uses: mvkaran/gh-copilot@v1
  with:
    copilot-token: ${{ secrets.COPILOT_TOKEN }}
    prompt: "Create a GitHub Actions workflow for CI/CD with tests and deployment"
    output-format: yaml
    output-file: .github/workflows/ci.yml
```

## Troubleshooting

### Token Validation Fails

Ensure your token has Copilot access. The `GITHUB_TOKEN` provided by GitHub Actions may not have Copilot access by default. Use a Personal Access Token (PAT) with Copilot permissions.

### Output Validation Fails

Check that your prompt clearly specifies the expected format. Use the `system-prompt` input to provide additional formatting instructions.

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

For details on how this action works internally, see [IMPLEMENTATION.md](IMPLEMENTATION.md).

## Support

For issues and questions:
- Open an issue in this repository
- Check GitHub Copilot documentation: https://docs.github.com/copilot
- Check Copilot SDK documentation: https://github.com/github/copilot-sdk