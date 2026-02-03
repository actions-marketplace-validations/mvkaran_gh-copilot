/**
 * Unit tests for ActionPromptProcessor
 * 
 * This test suite verifies prompt and schema processing functionality:
 * - Inline prompt text processing
 * - File-based prompt loading
 * - Exclusivity validation (cannot use both prompt and prompt-file)
 * - Output schema processing (inline and file-based)
 * - System prompt construction with base instructions and additional context
 * - User prompt augmentation with format instructions and schemas
 * 
 * The prompt processor handles the transformation of user inputs into
 * properly formatted prompts for the Copilot SDK.
 */

import { ActionPromptProcessor } from '../../src/utils/prompt-processor';
import * as fs from 'fs';
import * as core from '@actions/core';

// Mock the modules
jest.mock('fs');
jest.mock('@actions/core');

const mockFs = fs as jest.Mocked<typeof fs>;
const mockCore = core as jest.Mocked<typeof core>;

describe('ActionPromptProcessor', () => {
  let processor: ActionPromptProcessor;

  beforeEach(() => {
    processor = new ActionPromptProcessor();
    jest.clearAllMocks();
  });

  describe('processPrompt', () => {
    it('should process inline prompt text', async () => {
      const promptText = 'This is a test prompt';
      const result = await processor.processPrompt(promptText, undefined);
      
      expect(result).toBe(promptText);
      expect(mockCore.info).toHaveBeenCalledWith('Using inline prompt');
    });

    it('should process prompt from file', async () => {
      const promptFile = 'test-prompt.txt';
      const fileContent = 'File prompt content';
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(fileContent);
      
      const result = await processor.processPrompt(undefined, promptFile);
      
      expect(result).toBe(fileContent);
      expect(mockCore.info).toHaveBeenCalledWith(`Reading prompt from file: ${promptFile}`);
      expect(mockFs.readFileSync).toHaveBeenCalledWith(promptFile, 'utf-8');
    });

    it('should throw error if neither prompt text nor file provided', async () => {
      await expect(processor.processPrompt(undefined, undefined))
        .rejects.toThrow('Either prompt or prompt-file must be provided');
    });

    it('should throw error if both prompt text and file provided', async () => {
      await expect(processor.processPrompt('text', 'file.txt'))
        .rejects.toThrow('Cannot specify both prompt and prompt-file, choose one');
    });

    it('should throw error if prompt file does not exist', async () => {
      mockFs.existsSync.mockReturnValue(false);
      
      await expect(processor.processPrompt(undefined, 'missing.txt'))
        .rejects.toThrow('Prompt file not found: missing.txt');
    });
  });

  describe('processSchema', () => {
    it('should process inline schema text', async () => {
      const schemaText = '{"key": "value"}';
      const result = await processor.processSchema(schemaText, undefined);
      
      expect(result).toBe(schemaText);
      expect(mockCore.info).toHaveBeenCalledWith('Using inline output schema');
    });

    it('should process schema from file', async () => {
      const schemaFile = 'schema.json';
      const fileContent = '{"type": "object"}';
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(fileContent);
      
      const result = await processor.processSchema(undefined, schemaFile);
      
      expect(result).toBe(fileContent);
      expect(mockCore.info).toHaveBeenCalledWith(`Reading output schema from file: ${schemaFile}`);
    });

    it('should return undefined if neither schema text nor file provided', async () => {
      const result = await processor.processSchema(undefined, undefined);
      expect(result).toBeUndefined();
    });

    it('should throw error if both schema text and file provided', async () => {
      await expect(processor.processSchema('text', 'file.txt'))
        .rejects.toThrow('Cannot specify both output-schema and output-schema-file, choose one');
    });

    it('should throw error if schema file does not exist', async () => {
      mockFs.existsSync.mockReturnValue(false);
      
      await expect(processor.processSchema(undefined, 'missing.json'))
        .rejects.toThrow('Output schema file not found: missing.json');
    });
  });

  describe('buildSystemPrompt', () => {
    it('should build basic system prompt', () => {
      const result = processor.buildSystemPrompt();
      
      expect(result).toContain('GitHub Copilot');
      expect(result).toContain('IMPORTANT INSTRUCTIONS');
    });

    it('should include additional context', () => {
      const context = 'You are an expert developer';
      const result = processor.buildSystemPrompt(context);
      
      expect(result).toContain('GitHub Copilot');
      expect(result).toContain('ADDITIONAL CONTEXT');
      expect(result).toContain(context);
    });
  });

  describe('buildUserPrompt', () => {
    it('should append text format instructions to user prompt', () => {
      const userPrompt = 'Explain quantum physics';
      const result = processor.buildUserPrompt(userPrompt, 'text');
      
      expect(result).toContain(userPrompt);
      expect(result).toContain('OUTPUT FORMAT: Plain Text');
    });

    it('should append json format instructions to user prompt', () => {
      const userPrompt = 'List 5 fruits';
      const result = processor.buildUserPrompt(userPrompt, 'json');
      
      expect(result).toContain(userPrompt);
      expect(result).toContain('OUTPUT FORMAT: JSON');
    });

    it('should append schema to user prompt', () => {
      const userPrompt = 'List 5 fruits';
      const schema = '{ "name": "string" }';
      const result = processor.buildUserPrompt(userPrompt, 'json', schema);
      
      expect(result).toContain(userPrompt);
      expect(result).toContain('OUTPUT FORMAT: JSON');
      expect(result).toContain('REQUIRED STRUCTURE');
      expect(result).toContain(schema);
    });
  });
});
