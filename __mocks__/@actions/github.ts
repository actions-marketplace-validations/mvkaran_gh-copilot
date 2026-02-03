/**
 * Mock implementation of @actions/github for Jest testing.
 * 
 * This mock provides:
 * - A stub for getOctokit() to create GitHub API clients
 * - A pre-configured context object simulating a GitHub Actions environment
 * 
 * The context values below represent a typical 'push' event scenario.
 * Tests can override these values as needed for specific scenarios.
 * 
 * @see https://github.com/actions/toolkit/tree/main/packages/github
 */

/**
 * Mock for creating an authenticated Octokit client.
 * In tests, configure this to return mock API responses.
 */
export const getOctokit = jest.fn();

/**
 * Simulated GitHub Actions context.
 * Contains information about the workflow run and repository.
 * 
 * This default configuration represents:
 * - A push event to the main branch
 * - Repository: test-owner/test-repo
 * - Run ID: 12345
 */
export const context = {
  // Event information
  payload: {},  // Event-specific payload (e.g., PR details, issue data)
  eventName: 'push',  // The name of the event that triggered the workflow
  sha: 'test-sha',  // The commit SHA that triggered the workflow
  ref: 'refs/heads/main',  // The branch or tag ref that triggered the workflow
  
  // Workflow information
  workflow: 'test-workflow',  // Name of the workflow
  action: 'test-action',  // Name of the action running
  actor: 'test-actor',  // Username of the user who triggered the workflow
  job: 'test-job',  // Name of the current job
  runNumber: 1,  // A unique number for each run of a particular workflow
  runId: 12345,  // A unique identifier for the run
  
  // GitHub URLs
  apiUrl: 'https://api.github.com',  // The URL of the GitHub API
  serverUrl: 'https://github.com',  // The URL of the GitHub server
  graphqlUrl: 'https://api.github.com/graphql',  // The URL of the GitHub GraphQL API
  
  // Repository context
  repo: {
    owner: 'test-owner',
    repo: 'test-repo'
  },
  
  // Issue context (populated when triggered by issue-related events)
  issue: {
    owner: 'test-owner',
    repo: 'test-repo',
    number: 1
  }
};
