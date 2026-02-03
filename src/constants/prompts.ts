/**
 * Prompt templates and format instructions for the Copilot Action.
 * 
 * This module centralizes all prompt-related constants used throughout the action.
 * Prompts are structured in two categories:
 * 
 * 1. SYSTEM PROMPTS: Set the identity and operational context for Copilot
 *    - BASE_SYSTEM_PROMPT: Core identity and CI/CD context rules
 *    - ADDITIONAL_CONTEXT_TEMPLATE: Placeholder for user-provided context
 * 
 * 2. FORMAT INSTRUCTIONS: Appended to user prompts to guide output format
 *    - JSON_FORMAT_INSTRUCTIONS: For structured JSON responses
 *    - YAML_FORMAT_INSTRUCTIONS: For YAML configuration/data responses
 *    - MARKDOWN_FORMAT_INSTRUCTIONS: For documentation-style responses
 *    - TEXT_FORMAT_INSTRUCTIONS: For plain text responses
 *    - SCHEMA_INSTRUCTION_TEMPLATE: For embedding output schemas
 * 
 * @module constants/prompts
 */

/**
 * Base instructions for the Copilot AI
 * These instructions establish the identity/role and general operational rules.
 */
export const BASE_SYSTEM_PROMPT = `You are GitHub Copilot running in a GitHub Actions workflow environment.

IMPORTANT INSTRUCTIONS:
1. You are being invoked as part of an automated CI/CD pipeline
2. Your response will be processed programmatically
3. Be concise, accurate, and follow the specified output format exactly
4. Do not include conversational elements or explanations unless specifically requested
`;

/**
 * Format-specific instructions for JSON output
 */
export const JSON_FORMAT_INSTRUCTIONS = `
OUTPUT FORMAT: JSON
- Your response MUST be valid JSON
- Do not include markdown code fences or any text outside the JSON
- Ensure proper escaping of special characters
- Use proper JSON data types (strings, numbers, booleans, arrays, objects)
`;

/**
 * Format-specific instructions for YAML output
 */
export const YAML_FORMAT_INSTRUCTIONS = `
OUTPUT FORMAT: YAML
- Your response MUST be valid YAML
- Do not include markdown code fences or any text outside the YAML
- Use proper YAML indentation (2 spaces)
- Follow YAML syntax strictly
`;

/**
 * Format-specific instructions for Markdown output
 */
export const MARKDOWN_FORMAT_INSTRUCTIONS = `
OUTPUT FORMAT: Markdown
- Your response should be well-formatted Markdown
- Use appropriate headers, lists, and formatting
- Ensure links and code blocks are properly formatted
`;

/**
 * Format-specific instructions for Text/Default output
 */
export const TEXT_FORMAT_INSTRUCTIONS = `
OUTPUT FORMAT: Plain Text
- Your response should be clear and well-structured
- Use appropriate line breaks and formatting for readability
`;

/**
 * Template for embedding a schema into the instructions
 */
export const SCHEMA_INSTRUCTION_TEMPLATE = `
REQUIRED STRUCTURE:
{schema}

Your response must conform exactly to this structure.
`;

/**
 * Template for additional system context
 */
export const ADDITIONAL_CONTEXT_TEMPLATE = `
ADDITIONAL CONTEXT:
{context}
`;
