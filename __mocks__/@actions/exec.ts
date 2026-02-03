/**
 * Mock implementation of @actions/exec for Jest testing.
 * 
 * This mock provides stub implementations of command execution functions.
 * In tests, these mocks are configured to simulate npm installs, CLI lookups,
 * and other shell commands without actually executing them.
 * 
 * Common test patterns:
 * ```typescript
 * mockExec.exec.mockImplementation(async (cmd, args, options) => {
 *   if (cmd === 'npm') return 0;  // Simulate successful npm command
 *   options?.listeners?.stdout?.(Buffer.from('output'));  // Provide stdout
 *   return 0;
 * });
 * ```
 * 
 * @see https://github.com/actions/toolkit/tree/main/packages/exec
 */

/** 
 * Mock for exec() - executes a command with optional arguments and options.
 * Returns a Promise<number> representing the exit code.
 */
export const exec = jest.fn();

/**
 * Mock for getExecOutput() - executes a command and captures stdout/stderr.
 * Returns a Promise<ExecOutput> with stdout, stderr, and exitCode.
 */
export const getExecOutput = jest.fn();
