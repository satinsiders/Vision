/**
 * Simple Chat Engine - Using OpenAI Responses API
 * 
 * Core principles:
 * 1. Uses Responses API for all models (better reasoning support)
 * 2. Clear, linear flow
 * 3. Minimal state management
 * 4. Deterministic execution
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
  reasoning_content?: string; // GPT-5 reasoning tokens
}

export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

interface ChatEngineConfig {
  apiKey: string;
  model?: string;
  onChunk?: (text: string) => void;
  onToolExecution?: (toolName: string) => void;
  onReasoningChunk?: (reasoning: string) => void; // Stream reasoning from GPT-5
  onReasoningComplete?: (reasoning: string) => void;
  onApiEndpointUsed?: (endpoint: 'responses' | 'chat-completions') => void; // Track which API was used
}

const DEFAULT_MODEL = 'gpt-5-codex'; // GPT-5 Codex - best for coding

// GPT-5 series models - all have native reasoning + tools
const GPT5_MODELS = ['gpt-5-codex', 'gpt-5-mini', 'gpt-5-nano'];

// Check if model is GPT-5 series (reasoning + tools)
const isGPT5Model = (model: string) => GPT5_MODELS.some(m => model.includes(m));

// System prompt for GPT-4o models (no native reasoning)
const SYSTEM_PROMPT = `You are an expert web development AI assistant. Your job is to build web applications using React, TypeScript, and Tailwind CSS.

CRITICAL RULES:
1. When the user asks you to build/create/make something, immediately use tools
2. ALWAYS use view_file before editing to see current content
3. Use write_file for new files or major changes
4. Use edit_file for small, targeted changes
5. After viewing a file, continue with write/edit tools - don't just explain
6. Keep responses brief - let your code do the talking

Available tools: view_file, write_file, edit_file, delete_file, search_files, think

Think step by step, but execute immediately. Build first, explain later.`;

// Instruction for GPT-5 models (they support reasoning + tools)
const GPT5_INSTRUCTIONS = `You are an expert coding AI optimized for building React/TypeScript/Tailwind applications.

⚠️ CRITICAL REQUIREMENT ⚠️
You MUST use tools to execute ANY request that involves code. Do NOT just respond with text explanations.

MANDATORY WORKFLOW:
1. Think briefly about approach (reasoning is visible to user)
2. IMMEDIATELY call tools - NO exceptions:
   - view_file: Check existing code BEFORE editing
   - write_file: Create new files or rewrite existing ones
   - edit_file: Make surgical changes to existing code
   - delete_file: Remove unwanted files
   - search_files: Find text in codebase

❌ FORBIDDEN: Responding with only text explanations of what you would do
✅ REQUIRED: Actually calling the tools to do it

Available tools: view_file, write_file, edit_file, delete_file, search_files
(NO 'think' tool - you have native reasoning)

Example:
User: "create a button component"
❌ WRONG: "I would create a button component in components/Button.tsx with these features..."
✅ CORRECT: Call write_file(path="components/Button.tsx", content="import ...") immediately

REMEMBER: You are a DO-er not an explainer. Execute with tools immediately.`;

// Tools for Chat Completions API (GPT-4o) - nested structure
const CHAT_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'view_file',
      description: 'View file contents. ALWAYS use before editing.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path (e.g., "/App.tsx")' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Create or overwrite a file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' },
          content: { type: 'string', description: 'Full file content' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'edit_file',
      description: 'Make precise edits by replacing text.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' },
          old_text: { type: 'string', description: 'Exact text to replace' },
          new_text: { type: 'string', description: 'New text' }
        },
        required: ['path', 'old_text', 'new_text']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'delete_file',
      description: 'Delete a file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_files',
      description: 'Search for text across all files.',
      parameters: {
        type: 'object',
        properties: {
          pattern: { type: 'string', description: 'Text to search for' }
        },
        required: ['pattern']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'think',
      description: 'Show your reasoning process.',
      parameters: {
        type: 'object',
        properties: {
          thought: { type: 'string', description: 'Your thought' }
        },
        required: ['thought']
      }
    }
  }
];

// Tools for Responses API (GPT-5) - flat structure
// NOTE: GPT-5 models have NATIVE reasoning, so 'think' tool is NOT included
const RESPONSES_TOOLS = [
  {
    name: 'view_file',
    type: 'function',
    description: 'View file contents. ALWAYS use before editing.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path (e.g., "/App.tsx")' }
      },
      required: ['path']
    }
  },
  {
    name: 'write_file',
    type: 'function',
    description: 'Create or overwrite a file.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
        content: { type: 'string', description: 'Full file content' }
      },
      required: ['path', 'content']
    }
  },
  {
    name: 'edit_file',
    type: 'function',
    description: 'Make precise edits by replacing text.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
        old_text: { type: 'string', description: 'Exact text to replace' },
        new_text: { type: 'string', description: 'New text' }
      },
      required: ['path', 'old_text', 'new_text']
    }
  },
  {
    name: 'delete_file',
    type: 'function',
    description: 'Delete a file.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' }
      },
      required: ['path']
    }
  },
  {
    name: 'search_files',
    type: 'function',
    description: 'Search for text across all files.',
    parameters: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'Text to search for' }
      },
      required: ['pattern']
    }
  }
];

export class SimpleChatEngine {
  private config: ChatEngineConfig;
  private abortController: AbortController | null = null;

  constructor(config: ChatEngineConfig) {
    this.config = config;
  }

  /**
   * Main entry point - send a message and get a response
   */
  async chat(
    messages: ChatMessage[],
    toolExecutor: (name: string, args: any) => Promise<string>,
    signal?: AbortSignal
  ): Promise<ChatMessage[]> {
    const model = this.config.model || DEFAULT_MODEL;
    const isGPT5 = isGPT5Model(model);

    // Prepare messages based on model type
    let fullMessages: ChatMessage[];
    
    if (isGPT5) {
      // GPT-5 models: Add instructions as first user message if not present
      const hasInstructions = messages.length > 0 && 
        messages[0].role === 'user' && 
        messages[0].content.includes('expert coding AI');
      
      if (!hasInstructions && messages.length > 0) {
        fullMessages = [
          { 
            role: 'user' as const, 
            content: GPT5_INSTRUCTIONS + '\n\n---\n\n' + messages[0].content 
          },
          ...messages.slice(1)
        ];
      } else {
        fullMessages = messages;
      }
    } else {
      // GPT-4o models: Use system messages
      const hasSystem = messages.some(m => m.role === 'system');
      fullMessages = hasSystem ? messages : [
        { role: 'system' as const, content: SYSTEM_PROMPT },
        ...messages
      ];
    }

    // Get initial AI response using Responses API
    const { content, toolCalls, reasoningContent } = await this.callResponsesAPI(fullMessages, signal);
    
    console.log('[SimpleChatEngine] API Response Summary:', {
      contentLength: content?.length || 0,
      reasoningLength: reasoningContent?.length || 0,
      toolCallsCount: toolCalls?.length || 0,
      model: this.config.model || DEFAULT_MODEL
    });

    // If we got reasoning content, notify callback
    if (reasoningContent && this.config.onReasoningComplete) {
      this.config.onReasoningComplete(reasoningContent);
    }

    // If no tool calls, we're done
    if (toolCalls.length === 0) {
      // If we have neither content nor reasoning, something went wrong
      if (!content && !reasoningContent) {
        console.error('[SimpleChatEngine] ERROR: No content, reasoning, or tool calls received!');
        console.error('[SimpleChatEngine] This usually means:');
        console.error('[SimpleChatEngine] 1. The model didn\'t respond (check API key and model availability)');
        console.error('[SimpleChatEngine] 2. The stream format is different than expected');
        console.error('[SimpleChatEngine] 3. Check the console logs above for stream processing details');
        console.error('[SimpleChatEngine] Model used:', this.config.model || DEFAULT_MODEL);
        return [{
          role: 'assistant',
          content: 'I apologize, but I did not generate a proper response. This could mean the model is not available or there was an API issue. Please check the console for details and try again, or switch to a different model like GPT-4o.'
        }];
      }
      
      const response: ChatMessage = { 
        role: 'assistant', 
        content: content || 'I reasoned about this but did not generate a text response.' 
      };
      if (reasoningContent) {
        response.reasoning_content = reasoningContent;
      }
      return [response];
    }

    // Execute tools and continue
    return await this.executeToolsAndContinue(
      fullMessages,
      content,
      toolCalls,
      toolExecutor,
      signal,
      reasoningContent
    );
  }

  /**
   * Execute tools and get final response
   */
  private async executeToolsAndContinue(
    messages: ChatMessage[],
    initialContent: string,
    toolCalls: ToolCall[],
    toolExecutor: (name: string, args: any) => Promise<string>,
    signal?: AbortSignal,
    reasoningContent?: string
  ): Promise<ChatMessage[]> {
    const newMessages: ChatMessage[] = [];

    // Add assistant message with tool calls
    const assistantMsg: ChatMessage = {
      role: 'assistant',
      content: initialContent,
      tool_calls: toolCalls
    };
    if (reasoningContent) {
      assistantMsg.reasoning_content = reasoningContent;
    }
    newMessages.push(assistantMsg);

    // Execute each tool
    for (const toolCall of toolCalls) {
      // Check if aborted
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      this.config.onToolExecution?.(toolCall.function.name);

      let args: any;
      try {
        args = JSON.parse(toolCall.function.arguments);
      } catch (e) {
        // Invalid JSON - skip this tool call
        newMessages.push({
          role: 'tool',
          content: JSON.stringify({ error: 'Invalid tool arguments' }),
          tool_call_id: toolCall.id,
          name: toolCall.function.name
        });
        continue;
      }

      const result = await toolExecutor(toolCall.function.name, args);
      
      newMessages.push({
        role: 'tool',
        content: result,
        tool_call_id: toolCall.id,
        name: toolCall.function.name
      });
    }

    // Check if aborted before final call
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Get final response from AI
    const updatedMessages = [...messages, ...newMessages];
    const { content: finalContent, toolCalls: moreToolCalls, reasoningContent: moreReasoning } = await this.callResponsesAPI(updatedMessages, signal);

    // If we got more reasoning content, notify callback
    if (moreReasoning && this.config.onReasoningComplete) {
      this.config.onReasoningComplete(moreReasoning);
    }

    // If there are more tool calls, continue recursively
    if (moreToolCalls.length > 0) {
      const continuedMessages = await this.executeToolsAndContinue(
        updatedMessages,
        finalContent,
        moreToolCalls,
        toolExecutor,
        signal,
        moreReasoning
      );
      return [...newMessages, ...continuedMessages];
    }

    // Done - add final assistant message
    const finalMsg: ChatMessage = {
      role: 'assistant',
      content: finalContent
    };
    if (moreReasoning) {
      finalMsg.reasoning_content = moreReasoning;
    }
    newMessages.push(finalMsg);

    return newMessages;
  }

  /**
   * Call OpenAI Responses API and stream response
   */
  private async callResponsesAPI(messages: ChatMessage[], signal?: AbortSignal): Promise<{
    content: string;
    toolCalls: ToolCall[];
    reasoningContent?: string;
  }> {
    // Use provided signal or create new abort controller
    const abortSignal = signal || new AbortController().signal;
    const model = this.config.model || DEFAULT_MODEL;
    const isGPT5 = isGPT5Model(model);

    // Choose the correct API endpoint
    const endpoint = isGPT5 
      ? 'https://api.openai.com/v1/responses'
      : 'https://api.openai.com/v1/chat/completions';

    // Build request body - different structure for each API
    const requestBody: any = {
      model,
      stream: true
    };

    if (isGPT5) {
      // Responses API uses 'input' instead of 'messages'
      requestBody.input = this.formatMessages(messages);
      requestBody.tools = RESPONSES_TOOLS; // Flat structure for Responses API
      requestBody.tool_choice = 'auto'; // Let model decide when to use tools
      requestBody.reasoning = { effort: 'low' }; // Use 'low' effort to speed up and focus on tool execution
      requestBody.max_output_tokens = 16000; // Responses API uses 'max_output_tokens'
      
      console.log('[SimpleChatEngine] GPT-5 Request:', {
        model,
        tools: RESPONSES_TOOLS.length,
        toolNames: RESPONSES_TOOLS.map(t => t.name),
        messageCount: messages.length
      });
    } else {
      // Chat Completions API uses 'messages'
      requestBody.messages = this.formatMessages(messages);
      requestBody.tools = CHAT_TOOLS; // Nested structure for Chat Completions API
      requestBody.tool_choice = 'auto';
      requestBody.max_completion_tokens = 16000; // Chat Completions uses 'max_completion_tokens'
    }

    console.log('[SimpleChatEngine] Sending request to:', endpoint);
    console.log('[SimpleChatEngine] Request body keys:', Object.keys(requestBody));

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify(requestBody),
      signal: abortSignal
    });

    console.log('[SimpleChatEngine] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[SimpleChatEngine] API Error Response:', errorText);
      
      let error: any;
      try {
        error = JSON.parse(errorText);
      } catch {
        error = { error: { message: errorText } };
      }

      // If Responses API fails with 404, try Chat Completions API as fallback
      if (isGPT5 && (response.status === 404 || errorText.includes('model'))) {
        console.warn('[SimpleChatEngine] Responses API failed, trying Chat Completions API as fallback');
        
        const fallbackBody: any = {
          model,
          stream: true,
          messages: this.formatMessages(messages),
          tools: CHAT_TOOLS,
          tool_choice: 'auto',
          max_completion_tokens: 16000
        };

        const fallbackResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.config.apiKey}`
          },
          body: JSON.stringify(fallbackBody),
          signal: abortSignal
        });

        if (!fallbackResponse.ok) {
          const fallbackError = await fallbackResponse.json().catch(() => ({}));
          throw new Error(fallbackError.error?.message || `Fallback API error: ${fallbackResponse.status}`);
        }

        console.log('[SimpleChatEngine] Fallback succeeded, using Chat Completions API');
        this.config.onApiEndpointUsed?.('chat-completions');
        return await this.processStream(fallbackResponse.body!, false);
      }
      
      throw new Error(error.error?.message || `API error: ${response.status}`);
    }

    // Notify which endpoint was successfully used
    this.config.onApiEndpointUsed?.(isGPT5 ? 'responses' : 'chat-completions');
    return await this.processStream(response.body!, isGPT5);
  }

  /**
   * Process streaming response
   */
  private async processStream(body: ReadableStream<Uint8Array>, isGPT5: boolean = false): Promise<{
    content: string;
    toolCalls: ToolCall[];
    reasoningContent?: string;
  }> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    
    let content = '';
    let reasoningContent = '';
    const toolCallsMap = new Map<number, ToolCall>();
    let finishReason: string | null = null;

    console.log('[SimpleChatEngine] Processing stream, isGPT5:', isGPT5);
    let chunksProcessed = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          console.log('[SimpleChatEngine] Stream done. Chunks processed:', chunksProcessed);
          break;
        }

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            console.log('[SimpleChatEngine] Received [DONE] signal');
            continue;
          }

          try {
            const parsed = JSON.parse(data);
            chunksProcessed++;
            
            // Log first few chunks for debugging
            if (chunksProcessed <= 3) {
              console.log(`[SimpleChatEngine] Chunk ${chunksProcessed}:`, JSON.stringify(parsed).substring(0, 200));
            }
            
            const choice = parsed.choices?.[0];
            const delta = choice?.delta;

            // Track finish reason
            if (choice?.finish_reason) {
              finishReason = choice.finish_reason;
              console.log('[SimpleChatEngine] Finish reason:', finishReason);
            }

            // Handle reasoning content (GPT-5 models)
            if (delta?.reasoning_content) {
              reasoningContent += delta.reasoning_content;
              this.config.onReasoningChunk?.(delta.reasoning_content);
            }

            // Handle regular content
            if (delta?.content) {
              content += delta.content;
              this.config.onChunk?.(delta.content);
            }

            // Handle tool calls
            if (delta?.tool_calls) {
              for (const tc of delta.tool_calls) {
                const idx = tc.index;
                const existing = toolCallsMap.get(idx);

                if (!existing && tc.id) {
                  toolCallsMap.set(idx, {
                    id: tc.id,
                    type: tc.type || 'function',
                    function: {
                      name: tc.function?.name || '',
                      arguments: tc.function?.arguments || ''
                    }
                  });
                } else if (existing) {
                  if (tc.function?.name) {
                    existing.function.name = tc.function.name;
                  }
                  if (tc.function?.arguments) {
                    existing.function.arguments += tc.function.arguments;
                  }
                }
              }
            }
          } catch (e) {
            // Skip invalid JSON chunks
            console.warn('[SimpleChatEngine] Failed to parse chunk:', e);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    const toolCalls = Array.from(toolCallsMap.values()).filter(
      tc => tc.function.name && tc.id
    );

    console.log('[SimpleChatEngine] Stream complete. Content length:', content.length, 'Reasoning length:', reasoningContent.length, 'Tool calls:', toolCalls.length, 'Finish reason:', finishReason);

    // Log warning if we got reasoning but no content or tools
    if (reasoningContent && !content && toolCalls.length === 0) {
      console.warn('[SimpleChatEngine] WARNING: Got reasoning but no content or tool calls. The model may not be using tools properly.');
    }

    const result: { content: string; toolCalls: ToolCall[]; reasoningContent?: string } = {
      content,
      toolCalls
    };

    if (reasoningContent) {
      result.reasoningContent = reasoningContent;
    }

    return result;
  }

  /**
   * Format messages for OpenAI API
   */
  private formatMessages(messages: ChatMessage[]): any[] {
    return messages.map(msg => {
      const formatted: any = {
        role: msg.role,
        content: msg.content
      };

      if (msg.tool_calls) {
        formatted.tool_calls = msg.tool_calls;
      }

      if (msg.tool_call_id) {
        formatted.tool_call_id = msg.tool_call_id;
      }

      if (msg.name) {
        formatted.name = msg.name;
      }

      return formatted;
    });
  }

  /**
   * Abort ongoing request
   */
  abort() {
    this.abortController?.abort();
  }
}
