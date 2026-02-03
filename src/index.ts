import * as core from '@actions/core';
import * as fs from 'fs';
import { CopilotClient, type SessionConfig } from '@github/copilot-sdk';
import { CopilotCLIInstaller } from './utils/cli-installer';
import { ActionPromptProcessor } from './utils/prompt-processor';
import { FormatValidator } from './utils/output-validator';
import { GitHubMCPConfigurator } from './utils/mcp-configurator';

/**
 * Main entry point for the GitHub Copilot CLI Action.
 * 
 * This function orchestrates the entire workflow:
 * 1. Reads and validates inputs from action.yml
 * 2. Installs and verifies the Copilot CLI
 * 3. Configures MCP server for GitHub resource access
 * 4. Processes prompts and schemas
 * 5. Creates a Copilot session and sends the prompt
 * 6. Collects and validates the response
 * 7. Outputs results and handles errors
 */
async function run(): Promise<void> {
  // Track client and session for cleanup on error
  let client: CopilotClient | null = null;
  let session: Awaited<ReturnType<CopilotClient['createSession']>> | null = null;

  try {
    // ===== Input Collection =====
    // Collect all inputs from the GitHub Actions workflow
    const copilotToken = core.getInput('copilot-token', { required: true });

    // MCP inputs
    const githubMcpToken = core.getInput('github-mcp-token');
    const githubMcpServerUrl = core.getInput('github-mcp-server-url');
    const mcpServers = core.getInput('mcp-servers');
    const mcpServersFile = core.getInput('mcp-servers-file');

    const promptText = core.getInput('prompt');
    const promptFile = core.getInput('prompt-file');
    const model = core.getInput('model');
    const outputFormat = core.getInput('output-format') || 'text';
    const outputSchemaText = core.getInput('output-schema');
    const outputSchemaFile = core.getInput('output-schema-file');
    const outputFile = core.getInput('output-file');
    const cliVersion = core.getInput('cli-version') || 'latest';
    const systemPrompt = core.getInput('system-prompt');
    const timeoutMinutes = parseInt(core.getInput('timeout') || '5', 10);

    core.info('Starting GitHub Copilot Action...');
    core.info(`Output format: ${outputFormat}`);
    if (model) {
      core.info(`Model: ${model}`);
    }
    if (outputSchemaText || outputSchemaFile) {
      core.info('Output schema provided for structured response');
    }
    if (timeoutMinutes < 1 || timeoutMinutes > 30) {
      core.warning(`Timeout ${timeoutMinutes} minutes is outside recommended range (1-30). Using provided value.`);
    }

    // ===== Step 1: CLI Installation =====
    // Install the specified version of the Copilot CLI and verify it's accessible
    const cliInstaller = new CopilotCLIInstaller();
    const cliPath = await cliInstaller.install(cliVersion);
    await cliInstaller.ensureServerRunning();

    // ===== Step 2: MCP Server Configuration =====
    // Configure the Model Context Protocol (MCP) server which enables Copilot
    // to access GitHub resources (repos, issues, PRs, etc.) during execution
    const mcpConfigurator = new GitHubMCPConfigurator();
    const mcpConfig = await mcpConfigurator.generateConfig({
      githubMcpToken,
      githubMcpServerUrl,
      mcpServers,
      mcpServersFile
    });

    // ===== Step 3: Prompt and Schema Processing =====
    // Process the user's prompt (from text or file) and output schema (from text or file)
    // Build the system prompt (identity + context) and user prompt (query + format instructions)
    const promptProcessor = new ActionPromptProcessor();
    const userPrompt = await promptProcessor.processPrompt(promptText, promptFile);
    const outputSchema = await promptProcessor.processSchema(outputSchemaText, outputSchemaFile);
    
    // Construct the prompts
    const finalSystemPrompt = promptProcessor.buildSystemPrompt(systemPrompt);
    const finalUserPrompt = promptProcessor.buildUserPrompt(userPrompt, outputFormat, outputSchema);

    // ===== Step 4: Copilot Client Initialization =====
    // Initialize the Copilot client with the CLI path and start the connection
    core.info('Initializing Copilot client...');
    client = new CopilotClient({
      cliPath: cliPath,
      githubToken: copilotToken
    });

    await client.start();
    core.info('Copilot client started');

    // ===== Step 5: Session Creation =====
    // Create a Copilot session, optionally specifying a model and system message
    const sessionOptions: Partial<SessionConfig> = {};
    if (model) {
      sessionOptions.model = model;
    }
    
    // Add system message if constructed
    // This sets the identity and context for the AI
    if (finalSystemPrompt) {
      sessionOptions.systemMessage = {
        content: finalSystemPrompt
      };
      core.info('System prompt configured via systemMessage');
    }
    
    // Add MCP servers to the session configuration
    if (Object.keys(mcpConfig).length > 0) {
      sessionOptions.mcpServers = mcpConfig;
      core.info(`MCP servers configured: ${Object.keys(mcpConfig).join(', ')}`);
    }

    session = await client.createSession(sessionOptions);
    core.info('Copilot session created');

    // ===== Step 6: Send Prompt and Collect Response =====
    core.info('Sending prompt to Copilot...');
    
    // Timeout for Copilot response (configurable, default 5 minutes)
    const RESPONSE_TIMEOUT_MS = timeoutMinutes * 60 * 1000;

    const responseEvent = await session.sendAndWait({ 
      prompt: `USER REQUEST:\n${finalUserPrompt}` 
    }, RESPONSE_TIMEOUT_MS);

    if (!responseEvent || !responseEvent.data || !responseEvent.data.content) {
      throw new Error('No response received from Copilot');
    }

    let response = responseEvent.data.content;
    core.info(`Received response from Copilot (${response.length} characters)`);

    // Strip markdown code fences if present (for JSON/YAML formats)
    // Copilot sometimes wraps responses in ```json ... ``` or ```yaml ... ```
    if (outputFormat === 'json' || outputFormat === 'yaml') {
      const codeFenceRegex = /^```(?:\w+)?\s*\n?([\s\S]*?)\n?```$/;
      const trimmed = response.trim();
      const match = trimmed.match(codeFenceRegex);
      if (match) {
        response = match[1].trim();
        core.info('Stripped markdown code fences from response');
      }
    }

    // Step 7: Validate output format
    const validator = new FormatValidator();
    const validationResult = validator.validate(response, outputFormat);

    core.setOutput('validation-status', validationResult.valid ? 'valid' : 'invalid');
    
    if (!validationResult.valid) {
      const errors = validationResult.errors?.join(', ') || 'Unknown validation error';
      core.setOutput('validation-errors', errors);
      core.warning(`Output validation failed: ${errors}`);
      
      // Still output the response, but warn the user
      core.warning('Response may not be in the expected format, but will be returned anyway');
    } else {
      core.setOutput('validation-errors', '');
    }

    // Step 8: Set outputs
    core.setOutput('response', response);

    // Step 9: Save to file if requested
    if (outputFile) {
      core.info(`Writing response to file: ${outputFile}`);
      fs.writeFileSync(outputFile, response, 'utf-8');
      core.info('Response written to file');
    }

    // Step 10: Cleanup
    await session.destroy();
    await client.stop();

    core.info('✓ Copilot CLI Action completed successfully');
    
    // Force exit to ensure no hanging handles from SDK
    process.exit(0);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    core.setFailed(`Action failed: ${errorMessage}`);
    
    // Set error outputs
    core.setOutput('validation-status', 'error');
    core.setOutput('validation-errors', errorMessage);
    
    // Cleanup: attempt to stop client if it was started
    // Note: session and client are captured in the outer scope
    try {
      if (session) {
        await session.destroy();
      }
      if (client) {
        await client.stop();
      }
    } catch (cleanupError) {
      core.warning(`Cleanup error: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`);
    }
    
    // Force exit with error code
    process.exit(1);
  }
}

run();
