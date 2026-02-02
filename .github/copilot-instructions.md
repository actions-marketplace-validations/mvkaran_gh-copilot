# Copilot Instructions for gh-copilot

This repository is a **GitHub Action** that enables using GitHub Copilot within CI/CD workflows via the official GitHub Copilot SDK. It provides flexible prompts, structured outputs, and repository context via the Model Context Protocol (MCP).

## 🏗 Architecture & Core Components

- **Entry Point**: [`src/index.ts`](src/index.ts) orchestrates the action. It **MUST** remain the single source of truth for the action's execution flow.
- **Build System**: Uses `@vercel/ncc` to bundle TypeScript into `dist/index.js`.
  - **Rule**: `dist/` is a build artifact. NEVER edit it manually. ALWAYS run `npm run build` before committing.
- **Dependencies**: 
  - `@github/copilot-sdk`: Manages LLM interactions and sessions.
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
- **Token Validator** ([`src/utils/token-validator.ts`](src/utils/token-validator.ts)): Pre-validates GitHub tokens before SDK initialization to ensure fail-fast behavior.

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
- When debugging MCP issues, check if `GITHUB_TOKEN` has appropriate permissions (Issues: Read, Contents: Read).
- The `GitHubMCPConfigurator` sets specific env vars that the `@github/copilot-sdk` automatically detects.

## ⚠️ AI Coding Rules
1. **Mocking**: Heavily mock `@actions/core`, `@actions/github`, and `@github/copilot-sdk` in unit tests (`__tests__/`). Do not attempt real API calls in unit tests.
2. **Path Handling**: Use `path.resolve` for file inputs to ensure cross-platform compatibility.
3. **Error Handling**: Wrap `run()` logic in `try/catch` and use `core.setFailed()` to surface errors to the GitHub Actions UI.
4. **Refactoring**: If refactoring `src/index.ts`, ensure the step sequence (Token -> CLI Install -> MCP -> Session) remains intact as order matters for environment setup. The CLI must be installed before creating the SDK session.
5. **Output Schema**: When editing `src/utils/output-validator.ts`, ensure parsers are robust against LLM "chatty" intros (e.g., "Here is the JSON..."). The validator should extract the structured content.
