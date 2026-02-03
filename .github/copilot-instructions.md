# Copilot Instructions for gh-copilot

This repository is a **GitHub Action** that enables using GitHub Copilot within CI/CD workflows via the official GitHub Copilot SDK. It provides flexible prompts, structured outputs, and repository context via the Model Context Protocol (MCP).

## 🏗 Architecture & Core Components

- **Entry Point**: [`src/index.ts`](src/index.ts) orchestrates the action. It **MUST** remain the single source of truth for the action's execution flow.
- **Build System**: Uses `@vercel/ncc` to bundle TypeScript into `dist/index.js`.
  - **Rule**: `dist/` is a build artifact. NEVER edit it manually. ALWAYS run `npm run build` before committing.
- **Dependencies**: 
  - [`@github/copilot-sdk`](https://github.com/github/copilot-sdk/blob/main/nodejs/README.md): Manages LLM interactions and sessions.
  - `@actions/toolkit`: Handles inputs/outputs and GitHub environment.

### Component Responsibilities
- **MCP Configurator** ([`src/utils/mcp-configurator.ts`](src/utils/mcp-configurator.ts)): Sets up the Model Context Protocol. It bridges the Action with the repository's issues, PRs, and files to provide context to the LLM.
- **Prompt Processor** ([`src/utils/prompt-processor.ts`](src/utils/prompt-processor.ts)):
  - Handles **interpolation** (GitHub Actions `${{ }}` syntax is native, but system prompts must be merged).
  - Enforces exclusivity: Only `prompt` OR `prompt-file` can be used, not both.
- **Output Validator** ([`src/utils/output-validator.ts`](src/utils/output-validator.ts)): 
  - Validates JSON/YAML/Markdown against schemas.
  - Returns `validation-status` and `validation-errors` to action outputs.
- **CLI Installer** ([`src/utils/cli-installer.ts`](src/utils/cli-installer.ts)): Installs and configures the Copilot CLI, which is required by the SDK for operation. The SDK communicates with the CLI in server mode.

## 🔑 Token Management

The action uses distinct tokens for different purposes. Ensure you understand the difference to avoid permission issues:

1.  **`COPILOT_TOKEN`** (Input: `copilot-token`)
    -   **Context**: The token used by `CopilotClient` and CLI to talk to the Copilot API.
    -   **Requirement**: Must be a PAT (Fine-grained) with `Copilot Requests` permission. Standard workflow `GITHUB_TOKEN` does NOT work.
    
2.  **`GITHUB_MCP_TOKEN`** (Input: `github-mcp-token`)
    -   **Context**: The token passed to the GitHub MCP server to read repository data (files, issues, PRs).
    -   **Requirement**: Can be `GITHUB_TOKEN` (workflow) or a PAT with Repo/Read permissions.
    
3.  **`GITHUB_TOKEN`** (Env Var)
    -   **Context**: The default workflow token provided by GitHub Actions.
    -   **Usage**: Usually passed as `github-mcp-token` if context access is needed.

## 🛠 Development Standards

### Build & Test Cycle
- **Build**: `npm run build` generates the distribution.
- **Test**: `npm test` runs Jest.
- **CI**: `.github/workflows/test.yml` covers end-to-end scenarios (inline/file prompts, JSON validation, model selection).

### Security & Quality Guidelines
- **Input Validation**: Validate all user inputs to prevent injection attacks.
- **Secrets**: Never log tokens. Use `core.setSecret` if handling raw sensitive data (though the SDK handles this mostly).
- **Updates**: When adding inputs to `action.yml`, ensure corresponding parsing logic exists in `src/index.ts`.
- **Type Safety**: Strictly adhere to TypeScript types; avoid `any`.

### Known Limitations
- **Node Version**: The Action runs on Node 24, satisfying the Copilot SDK requirement for Node 22+.
- **Vulnerabilities**: Transitive dependencies (e.g., `undici`) may show low-severity alerts; these are generally non-exploitable in this context but should be monitored.

## 🧩 Integration Patterns

### Prompting Strategy
- **Text vs File**: If `prompt-file` is used, ensure `fs.existsSync` checks are in place.
- **System Prompts**: The `system-prompt` input is additive to the base system prompt derived from `output-format`. Do not overwrite the base format instructions.

### MCP (Model Context Protocol) Implementation
- The action configures MCP execution environment variables before the Copilot Session starts.
- When debugging MCP issues, check if `GITHUB_MCP_TOKEN` has appropriate permissions (Issues: Read, Contents: Read).
- The `GitHubMCPConfigurator` generates the configuration object that is passed to the SDK.

## ⚠️ AI Coding Rules
1. **Mocking**: Heavily mock `@actions/core`, `@actions/github`, and `@github/copilot-sdk` in unit tests (`__tests__/`). Do not attempt real API calls in unit tests.
2. **Environment Variables**: NEVER overwrite `GITHUB_TOKEN` in the action environment. Pass the Copilot token explicitly to the SDK constructor via the `env` option (setting `GITHUB_TOKEN` only for the SDK process).
3. **Path Handling**: Use `path.resolve` for file inputs to ensure cross-platform compatibility.
4. **Error Handling**: Wrap `run()` logic in `try/catch` and use `core.setFailed()` to surface errors to the GitHub Actions UI.
5. **Refactoring**: If refactoring `src/index.ts`, ensure the step sequence (Token -> CLI Install -> MCP -> Session) remains intact.
