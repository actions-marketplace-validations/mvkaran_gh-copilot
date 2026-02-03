import * as core from '@actions/core';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Configuration for MCP servers
 */
export interface MCPOptions {
  githubMcpToken?: string;
  githubMcpServerUrl?: string;
  mcpServers?: string; // Inline JSON string for mcpServers
  mcpServersFile?: string; // Path to file for mcpServers
}

/**
 * Configures MCP servers for the Copilot session
 */
export class GitHubMCPConfigurator {
  /**
   * Generates the mcpServers configuration object for the Copilot session
   * @param options - Configuration options
   * @returns Record of MCP server configurations
   */
  async generateConfig(options: MCPOptions): Promise<Record<string, any>> {
    const mcpServersConfig: Record<string, any> = {};

    // 1. Default GitHub MCP Server
    if (options.githubMcpToken) {
      const url = options.githubMcpServerUrl || 'https://api.githubcopilot.com/mcp/readonly';
      mcpServersConfig['github-mcp-server'] = {
        type: 'http',
        url: url,
        headers: {
          'Authorization': `Bearer ${options.githubMcpToken}`,
          'X-MCP-Toolsets': 'repos,issues,users,pull_requests,code_security,actions',
          'X-MCP-Host': 'copilot-cli'
        },
        tools: ['*']
      };
      core.info(`Configured default GitHub MCP server at ${url}`);
    } else {
      core.info('No GITHUB_MCP_TOKEN provided. Skipping default GitHub MCP server configuration.');
    }

    // 2. User provided config (File)
    if (options.mcpServersFile) {
      // Resolve path relative to GITHUB_WORKSPACE if needed, but usually absolute or relative to cwd works
      const configPath = path.resolve(options.mcpServersFile);
      if (fs.existsSync(configPath)) {
        try {
          core.info(`Loading MCP config from ${configPath}`);
          const fileContent = fs.readFileSync(configPath, 'utf8');
          const fileConfig = JSON.parse(fileContent);
          
          // Handle both { "mcpServers": { ... } } and direct { "server": { ... } }
          const serversFromFile = fileConfig.mcpServers || fileConfig;
          Object.assign(mcpServersConfig, serversFromFile);
        } catch (error: any) {
          core.warning(`Failed to load MCP config file: ${error.message}`);
        }
      } else {
        core.warning(`MCP config file not found: ${configPath}`);
      }
    }

    // 3. User provided config (Inline JSON)
    if (options.mcpServers) {
      try {
        const inlineConfig = JSON.parse(options.mcpServers);
        const serversFromInline = inlineConfig.mcpServers || inlineConfig;
        Object.assign(mcpServersConfig, serversFromInline);
        core.info('Loaded inline MCP configuration');
      } catch (error: any) {
        core.warning(`Failed to parse inline MCP config: ${error.message}`);
      }
    }

    return mcpServersConfig;
  }
}
