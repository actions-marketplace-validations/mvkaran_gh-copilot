/**
 * Unit tests for GitHubMCPConfigurator
 * 
 * This test suite verifies MCP (Model Context Protocol) server configuration:
 * - Default GitHub MCP server setup with authentication headers
 * - Custom MCP server URL configuration
 * - Inline JSON configuration parsing and merging
 * - File-based configuration loading and merging
 * - Configuration priority (inline > file > defaults)
 * - Error handling for invalid configurations
 * 
 * The MCP configurator enables Copilot to access GitHub resources (repos, issues,
 * pull requests) during workflow execution.
 */

import { GitHubMCPConfigurator } from '../../src/utils/mcp-configurator';
import * as core from '@actions/core';
import * as fs from 'fs';
import * as path from 'path';

jest.mock('@actions/core');
jest.mock('fs');

describe('GitHubMCPConfigurator', () => {
  let configurator: GitHubMCPConfigurator;

  beforeEach(() => {
    configurator = new GitHubMCPConfigurator();
    jest.clearAllMocks();
  });

  describe('generateConfig', () => {
    it('should generate default GitHub MCP config when token is provided', async () => {
      const config = await configurator.generateConfig({
        githubMcpToken: 'test-token'
      });

      expect(config).toEqual({
        'github-mcp-server': {
          type: 'http',
          url: 'https://api.githubcopilot.com/mcp/readonly',
          headers: {
            'Authorization': 'Bearer test-token',
            'X-MCP-Toolsets': 'repos,issues,users,pull_requests,code_security,actions',
            'X-MCP-Host': 'copilot-cli'
          },
          tools: ['*']
        }
      });
    });

    it('should use custom server URL if provided', async () => {
      const config = await configurator.generateConfig({
        githubMcpToken: 'test-token',
        githubMcpServerUrl: 'https://custom-url.com'
      });

      expect(config['github-mcp-server'].url).toBe('https://custom-url.com');
    });

    it('should skip default config if no token is provided', async () => {
      const config = await configurator.generateConfig({});
      expect(Object.keys(config)).toHaveLength(0);
      expect(core.info).toHaveBeenCalledWith(expect.stringContaining('Skipping default GitHub MCP server configuration'));
    });

    it('should merge inline JSON config', async () => {
      const inlineConfig = JSON.stringify({
        'custom-server': { type: 'stdio', command: 'node', args: ['server.js'] }
      });

      const config = await configurator.generateConfig({
        githubMcpToken: 'test-token',
        mcpServers: inlineConfig
      });

      expect(config['github-mcp-server']).toBeDefined();
      expect(config['custom-server']).toBeDefined();
    });

    it('should handle inline config with mcpServers wrapper', async () => {
      const inlineConfig = JSON.stringify({
        mcpServers: {
            'custom-server': { type: 'http', url: '...' }
        }
      });

      const config = await configurator.generateConfig({
        mcpServers: inlineConfig
      });

      expect(config['custom-server']).toBeDefined();
    });

    it('should merge file config', async () => {
      const mockFileContent = JSON.stringify({
        'file-server': { type: 'http', url: 'http://file-server' }
      });
      
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue(mockFileContent);
      
      const config = await configurator.generateConfig({
        mcpServersFile: 'config.json'
      });

      expect(config['file-server']).toBeDefined();
    });

    it('should throw error if config file does not exist', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      await expect(configurator.generateConfig({
        mcpServersFile: 'non-existent.json'
      })).rejects.toThrow('MCP config file not found');
    });

    it('should throw error if config file cannot be parsed', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue('invalid json {');

      await expect(configurator.generateConfig({
        mcpServersFile: 'invalid.json'
      })).rejects.toThrow('Failed to load MCP config file');
    });

    it('should throw error if inline config cannot be parsed', async () => {
      await expect(configurator.generateConfig({
        mcpServers: 'invalid json {'
      })).rejects.toThrow('Failed to parse inline MCP config');
    });
  });
});
