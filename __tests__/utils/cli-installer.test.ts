/**
 * Unit tests for CopilotCLIInstaller
 * 
 * This test suite verifies the CLI installation and management functionality:
 * - Version validation (semver format, pre-release suffixes)
 * - npm package installation (@github/copilot)
 * - Cross-platform CLI discovery (Unix 'which' vs Windows 'where')
 * - Server readiness verification
 * - Error handling for installation failures
 * 
 * Tests use mocked @actions/exec to simulate command execution without
 * actually running npm or system commands.
 */

import { CopilotCLIInstaller } from '../../src/utils/cli-installer';
import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as os from 'os';

// Mock the modules
jest.mock('@actions/core');
jest.mock('@actions/exec');
jest.mock('os');

const mockCore = core as jest.Mocked<typeof core>;
const mockExec = exec as jest.Mocked<typeof exec>;
const mockOs = os as jest.Mocked<typeof os>;

describe('CopilotCLIInstaller', () => {
  let installer: CopilotCLIInstaller;

  beforeEach(() => {
    installer = new CopilotCLIInstaller();
    jest.clearAllMocks();
    
    // Default to Unix platform
    mockOs.platform.mockReturnValue('darwin');
    mockOs.arch.mockReturnValue('x64');
  });

  describe('install', () => {
    it('should install latest version when specified', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          // Simulate finding the CLI
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      const result = await installer.install('latest');

      expect(result).toBe('/usr/local/bin/copilot');
      expect(mockExec.exec).toHaveBeenCalledWith(
        'npm',
        ['install', '-g', '@github/copilot'],
        expect.any(Object)
      );
      expect(mockCore.info).toHaveBeenCalledWith('Installing Copilot CLI version: latest');
    });

    it('should install specific version when specified', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      const result = await installer.install('1.2.3');

      expect(result).toBe('/usr/local/bin/copilot');
      expect(mockExec.exec).toHaveBeenCalledWith(
        'npm',
        ['install', '-g', '@github/copilot@1.2.3'],
        expect.any(Object)
      );
    });

    it('should install version with pre-release suffix', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      const result = await installer.install('1.0.0-beta.1');

      expect(result).toBe('/usr/local/bin/copilot');
      expect(mockExec.exec).toHaveBeenCalledWith(
        'npm',
        ['install', '-g', '@github/copilot@1.0.0-beta.1'],
        expect.any(Object)
      );
    });

    it('should throw error for invalid version format', async () => {
      await expect(installer.install('invalid'))
        .rejects.toThrow('Invalid CLI version format: invalid. Expected format: X.Y.Z or X.Y.Z-suffix');
    });

    it('should throw error for malformed version with only dots', async () => {
      await expect(installer.install('1..2'))
        .rejects.toThrow('Invalid CLI version format');
    });

    it('should throw error for version without all three parts', async () => {
      await expect(installer.install('1.2'))
        .rejects.toThrow('Invalid CLI version format');
    });

    it('should throw error when CLI cannot be located after installation', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          // Simulate not finding the CLI (empty output)
          return 1;
        }
        return 0;
      });

      await expect(installer.install('latest'))
        .rejects.toThrow('Could not locate installed Copilot CLI');
    });

    it('should throw error when npm install fails', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          throw new Error('npm install failed');
        }
        return 0;
      });

      await expect(installer.install('latest'))
        .rejects.toThrow('Failed to install Copilot CLI: npm install failed');
    });

    it('should use "where" command on Windows', async () => {
      mockOs.platform.mockReturnValue('win32');
      
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'where') {
          options?.listeners?.stdout?.(Buffer.from('C:\\Program Files\\nodejs\\copilot.cmd'));
          return 0;
        }
        return 0;
      });

      const result = await installer.install('latest');

      expect(result).toBe('C:\\Program Files\\nodejs\\copilot.cmd');
      expect(mockExec.exec).toHaveBeenCalledWith(
        'where',
        ['copilot'],
        expect.any(Object)
      );
    });

    it('should handle multiple paths from "where" on Windows', async () => {
      mockOs.platform.mockReturnValue('win32');
      
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'where') {
          // Windows 'where' returns multiple paths separated by newlines
          options?.listeners?.stdout?.(Buffer.from('C:\\first\\path\\copilot.cmd\nC:\\second\\path\\copilot.cmd'));
          return 0;
        }
        return 0;
      });

      const result = await installer.install('latest');

      // Should use the first path only
      expect(result).toBe('C:\\first\\path\\copilot.cmd');
    });

    it('should log npm warnings when present', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          // Simulate stderr with actual warning
          options?.listeners?.stderr?.(Buffer.from('Some serious warning'));
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      await installer.install('latest');

      expect(mockCore.warning).toHaveBeenCalledWith('CLI installation warnings: Some serious warning');
    });

    it('should not log npm warn messages as warnings', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          // Simulate stderr with npm warn (should be ignored)
          options?.listeners?.stderr?.(Buffer.from('npm warn old lockfile'));
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      await installer.install('latest');

      expect(mockCore.warning).not.toHaveBeenCalled();
    });
  });

  describe('ensureServerRunning', () => {
    it('should verify CLI is ready when path is set', async () => {
      // First install to set the path
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        if (cmd === '/usr/local/bin/copilot') {
          return 0;
        }
        return 0;
      });

      await installer.install('latest');
      await installer.ensureServerRunning();

      expect(mockCore.info).toHaveBeenCalledWith('Copilot CLI is ready');
    });

    it('should throw error when CLI path not set', async () => {
      // Don't call install first
      await expect(installer.ensureServerRunning())
        .rejects.toThrow('CLI path not set. Call install() first.');
    });

    it('should throw error when CLI version check fails', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        if (cmd === '/usr/local/bin/copilot') {
          throw new Error('CLI not executable');
        }
        return 0;
      });

      await installer.install('latest');

      await expect(installer.ensureServerRunning())
        .rejects.toThrow('Failed to verify Copilot CLI: CLI not executable');
    });
  });

  describe('getCliPath', () => {
    it('should return empty string before installation', () => {
      expect(installer.getCliPath()).toBe('');
    });

    it('should return path after successful installation', async () => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });

      await installer.install('latest');

      expect(installer.getCliPath()).toBe('/usr/local/bin/copilot');
    });
  });

  describe('version validation edge cases', () => {
    beforeEach(() => {
      mockExec.exec.mockImplementation(async (cmd, args, options) => {
        if (cmd === 'npm') {
          return 0;
        }
        if (cmd === 'which') {
          options?.listeners?.stdout?.(Buffer.from('/usr/local/bin/copilot'));
          return 0;
        }
        return 0;
      });
    });

    it('should accept version 0.0.1', async () => {
      await expect(installer.install('0.0.1')).resolves.toBe('/usr/local/bin/copilot');
    });

    it('should accept version with alpha suffix', async () => {
      await expect(installer.install('2.0.0-alpha')).resolves.toBe('/usr/local/bin/copilot');
    });

    it('should accept version with rc suffix', async () => {
      await expect(installer.install('3.1.4-rc.1')).resolves.toBe('/usr/local/bin/copilot');
    });

    it('should reject version starting with dot', async () => {
      await expect(installer.install('.1.2.3'))
        .rejects.toThrow('Invalid CLI version format');
    });

    it('should reject version with letters in numeric part', async () => {
      await expect(installer.install('1.2a.3'))
        .rejects.toThrow('Invalid CLI version format');
    });

    it('should reject empty string version', async () => {
      await expect(installer.install(''))
        .rejects.toThrow('Invalid CLI version format');
    });

    it('should reject just a suffix without version', async () => {
      await expect(installer.install('-beta'))
        .rejects.toThrow('Invalid CLI version format');
    });
  });
});
