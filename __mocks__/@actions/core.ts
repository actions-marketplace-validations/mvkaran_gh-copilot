/**
 * Mock implementation of @actions/core for Jest testing.
 * 
 * This mock provides stub implementations of all commonly used GitHub Actions
 * core functions. Each function is replaced with a Jest mock function that:
 * - Can be tracked for call counts and arguments
 * - Can be configured with custom return values or implementations
 * - Is automatically cleared between tests via jest.clearAllMocks()
 * 
 * @see https://github.com/actions/toolkit/tree/main/packages/core
 */

// Logging functions - used to output messages in the Actions runner
export const info = jest.fn();
export const debug = jest.fn();  // Debug-level logging (only visible when ACTIONS_STEP_DEBUG is true)
export const warning = jest.fn();  // Warning annotations that appear in the Actions UI
export const error = jest.fn();  // Error annotations that appear in the Actions UI
// Action control functions
export const setFailed = jest.fn();  // Marks the action as failed and sets exit code
export const setOutput = jest.fn();  // Sets action outputs accessible by subsequent steps
export const getInput = jest.fn();  // Retrieves input values from action.yml
export const getBooleanInput = jest.fn();  // Retrieves boolean input values
export const setSecret = jest.fn();  // Masks a value in logs
export const exportVariable = jest.fn();  // Sets an environment variable for subsequent steps
export const addPath = jest.fn();  // Adds a directory to PATH for subsequent steps
export const getMultilineInput = jest.fn();  // Retrieves multiline input values

// Grouping functions for organizing log output
export const startGroup = jest.fn();
export const endGroup = jest.fn();

// State persistence across action runs
export const saveState = jest.fn();
export const getState = jest.fn();

// OIDC token generation
export const getIDToken = jest.fn();

// Job summary (markdown rendered in the Actions UI)
export const summary = {
  addRaw: jest.fn().mockReturnThis(),
  addEOL: jest.fn().mockReturnThis(),
  addCodeBlock: jest.fn().mockReturnThis(),
  addList: jest.fn().mockReturnThis(),
  addTable: jest.fn().mockReturnThis(),
  addDetails: jest.fn().mockReturnThis(),
  addImage: jest.fn().mockReturnThis(),
  addHeading: jest.fn().mockReturnThis(),
  addSeparator: jest.fn().mockReturnThis(),
  addBreak: jest.fn().mockReturnThis(),
  addQuote: jest.fn().mockReturnThis(),
  addLink: jest.fn().mockReturnThis(),
  write: jest.fn().mockResolvedValue(undefined),
  clear: jest.fn().mockResolvedValue(undefined),
  stringify: jest.fn().mockReturnValue(''),
  isEmptyBuffer: jest.fn().mockReturnValue(false),
  emptyBuffer: jest.fn(),
  filePath: ''
};

export const markdownSummary = summary;
