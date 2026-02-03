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
   * 
   * Configuration sources are processed in the following order (later sources override earlier ones):
   * 1. Default GitHub MCP Server (if githubMcpToken is provided)
   * 2. User-provided file configuration (mcpServersFile)
   * 3. User-provided inline configuration (mcpServers)
   * 
   * This means inline config takes precedence over file config, which takes precedence over defaults.
   * 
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
    // NOTE: File config is loaded before inline config. If both provide the same server key,
    // inline config will override the file config entry.
    if (options.mcpServersFile) {
      // Resolve path relative to GITHUB_WORKSPACE for proper path handling in Actions
      const workspaceRoot = process.env.GITHUB_WORKSPACE || process.cwd();
      const configPath = path.isAbsolute(options.mcpServersFile) 
        ? options.mcpServersFile 
        : path.resolve(workspaceRoot, options.mcpServersFile);
      
      if (fs.existsSync(configPath)) {
        try {
          core.info(`Loading MCP config from ${configPath}`);
          const fileContent = fs.readFileSync(configPath, 'utf8');
          const fileConfig = JSON.parse(fileContent);
          
          // Handle both { "mcpServers": { ... } } and direct { "server": { ... } }
          const serversFromFile = fileConfig.mcpServers || fileConfig;
          Object.assign(mcpServersConfig, serversFromFile);
        } catch (error: any) {
          // Fail the action if user explicitly provides a config file that can't be parsed
          throw new Error(`Failed to load MCP config file '${configPath}': ${error.message}`);
        }
      } else {
        // Fail if user explicitly provides a config file path that doesn't exist
        throw new Error(`MCP config file not found: ${configPath}`);
      }
    }

    // 3. User provided config (Inline JSON)
    // NOTE: Inline config is processed last and will override any matching keys from file config.
    if (options.mcpServers) {
      try {
        const inlineConfig = JSON.parse(options.mcpServers);
        const serversFromInline = inlineConfig.mcpServers || inlineConfig;
        Object.assign(mcpServersConfig, serversFromInline);
        core.info('Loaded inline MCP configuration');
      } catch (error: any) {
        // Fail the action if user explicitly provides inline config that can't be parsed
        throw new Error(`Failed to parse inline MCP config: ${error.message}`);
      }
    }

    return mcpServersConfig;
  }
}
