import * as core from '@actions/core';
import * as fs from 'fs';
import * as path from 'path';
import { 
  BASE_SYSTEM_PROMPT,
  JSON_FORMAT_INSTRUCTIONS, 
  YAML_FORMAT_INSTRUCTIONS, 
  MARKDOWN_FORMAT_INSTRUCTIONS, 
  TEXT_FORMAT_INSTRUCTIONS, 
  SCHEMA_INSTRUCTION_TEMPLATE,
  ADDITIONAL_CONTEXT_TEMPLATE
} from '../constants/prompts';

/**
 * Interface for processing prompts and building system prompts
 */
export interface PromptProcessor {
  /**
   * Processes the user's prompt from either inline text or a file
   * @param promptText - Inline prompt text (optional)
   * @param promptFile - Path to file containing prompt (optional)
   * @returns The processed prompt text
   */
  processPrompt(promptText?: string, promptFile?: string): Promise<string>;
  
  /**
   * Processes the output schema from either inline text or a file
   * @param schemaText - Inline schema text (optional)
   * @param schemaFile - Path to file containing schema (optional)
   * @returns The processed schema text, or undefined if neither provided
   */
  processSchema(schemaText?: string, schemaFile?: string): Promise<string | undefined>;
  
  /**
   * Builds the system prompt with identity and additional context
   * @param additionalContext - Optional additional system prompt context (from user input)
   * @returns The complete system prompt
   */
  buildSystemPrompt(additionalContext?: string): string;

  /**
   * Builds the final user prompt with original query and format/schema instructions
   * @param userPrompt - The original user query
   * @param outputFormat - Desired output format (json, yaml, markdown, text)
   * @param outputSchema - Optional schema to guide output structure
   * @returns The augmented user prompt
   */
  buildUserPrompt(userPrompt: string, outputFormat: string, outputSchema?: string): string;
}

/**
 * Implementation of PromptProcessor for GitHub Actions workflows.
 * 
 * This class handles:
 * - Loading prompts from inline text or files
 * - Loading output schemas from inline text or files
 * - Building system prompts (Identity + Context)
 * - Building user prompts (Query + Format + Schema)
 */
export class ActionPromptProcessor implements PromptProcessor {
  /**
   * Processes the user's prompt from either inline text or a file.
   * 
   * GitHub Actions automatically interpolates expressions like ${{ }} before
   * the action receives the input, so no manual interpolation is needed.
   * 
   * @param promptText - Inline prompt text (optional)
   * @param promptFile - Path to file containing prompt (optional)
   * @returns The processed prompt text
   * @throws Error if neither or both parameters are provided
   * @throws Error if the specified file doesn't exist
   */
  async processPrompt(promptText?: string, promptFile?: string): Promise<string> {
    let finalPrompt = '';

    // Validate that exactly one input method is provided
    if (!promptText && !promptFile) {
      throw new Error('Either prompt or prompt-file must be provided');
    }

    if (promptText && promptFile) {
      throw new Error('Cannot specify both prompt and prompt-file, choose one');
    }

    // Load prompt from inline text
    if (promptText) {
      core.info('Using inline prompt');
      finalPrompt = promptText;
    } 
    // Load prompt from file
    else if (promptFile) {
      core.info(`Reading prompt from file: ${promptFile}`);
      
      if (!fs.existsSync(promptFile)) {
        throw new Error(`Prompt file not found: ${promptFile}`);
      }

      finalPrompt = fs.readFileSync(promptFile, 'utf-8');
    }

    // GitHub Actions expressions like ${{ }} are automatically interpolated
    // by GitHub Actions before our action receives the input, so no manual
    // interpolation is needed here

    core.debug(`Processed prompt (first 100 chars): ${finalPrompt.substring(0, 100)}...`);
    
    return finalPrompt;
  }

  /**
   * Processes the output schema from either inline text or a file.
   * 
   * @param schemaText - Inline schema text (optional)
   * @param schemaFile - Path to file containing schema (optional)
   * @returns The processed schema text, or undefined if neither provided
   * @throws Error if both parameters are provided
   * @throws Error if the specified file doesn't exist
   */
  async processSchema(schemaText?: string, schemaFile?: string): Promise<string | undefined> {
    // If neither is provided, return undefined (schema is optional)
    if (!schemaText && !schemaFile) {
      return undefined;
    }

    // Validate that only one input method is provided
    if (schemaText && schemaFile) {
      throw new Error('Cannot specify both output-schema and output-schema-file, choose one');
    }

    let finalSchema: string;

    // Load schema from inline text
    if (schemaText) {
      core.info('Using inline output schema');
      finalSchema = schemaText;
    } 
    // Load schema from file
    else if (schemaFile) {
      core.info(`Reading output schema from file: ${schemaFile}`);
      
      if (!fs.existsSync(schemaFile)) {
        throw new Error(`Output schema file not found: ${schemaFile}`);
      }

      finalSchema = fs.readFileSync(schemaFile, 'utf-8');
    } else {
      return undefined;
    }

    core.debug(`Processed schema (first 100 chars): ${finalSchema.substring(0, 100)}...`);
    
    return finalSchema;
  }

  /**
   * Builds the system prompt with identity and additional context.
   * 
   * @param additionalContext - Optional additional system prompt context
   * @returns The complete system prompt to send to Copilot
   */
  buildSystemPrompt(additionalContext?: string): string {
    // Base system prompt with general instructions
    let fullPrompt = BASE_SYSTEM_PROMPT;

    // Append additional context if provided
    if (additionalContext) {
      fullPrompt += ADDITIONAL_CONTEXT_TEMPLATE.replace('{context}', additionalContext);
    }

    return fullPrompt;
  }

  /**
   * Builds the final user prompt with original query and format/schema instructions.
   * 
   * @param userPrompt - The original user query
   * @param outputFormat - Desired output format (json, yaml, markdown, text)
   * @param outputSchema - Optional schema to guide output structure
   * @returns The augmented user prompt
   */
  buildUserPrompt(userPrompt: string, outputFormat: string, outputSchema?: string): string {
    let formatInstructions = '';
    
    // Build format-specific instructions based on output format
    switch (outputFormat.toLowerCase()) {
      case 'json':
        formatInstructions = JSON_FORMAT_INSTRUCTIONS;
        break;
      
      case 'yaml':
        formatInstructions = YAML_FORMAT_INSTRUCTIONS;
        break;
      
      case 'markdown':
        formatInstructions = MARKDOWN_FORMAT_INSTRUCTIONS;
        break;
      
      case 'text':
      default:
        formatInstructions = TEXT_FORMAT_INSTRUCTIONS;
        break;
    }

    // Embed schema if provided
    if (outputSchema) {
      formatInstructions += SCHEMA_INSTRUCTION_TEMPLATE.replace('{schema}', outputSchema);
    }

    // Combine user prompt with format instructions
    // We append the instructions to the end to ensure they are fresh in context
    return `${userPrompt}\n\n${formatInstructions}`;
  }
}
