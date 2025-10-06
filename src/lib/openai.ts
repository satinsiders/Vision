export interface Message {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  attachments?: Array<{
    type: "file" | "image";
    name: string;
    content: string;
    mimeType?: string;
  }>;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

// Improved JSON repair function with comprehensive error handling
function attemptJSONRepair(jsonStr: string): string | null {
  try {
    let cleaned = jsonStr.trim();
    
    console.log('[OpenAI] Attempting to repair JSON, original length:', cleaned.length);

    // Step 1: Fix missing comma between property-value and next property
    // Pattern: "value"nextProp": should be "value","nextProp":
    // Use a more precise regex that handles escaped quotes
    cleaned = cleaned.replace(
      /("(?:[^"\\]|\\.)*")(\s*)([a-z_][a-z0-9_]*":\s*)/gi,
      '$1,$2"$3',
    );

    // Step 2: Fix missing comma before property names that aren't quoted
    // Pattern: }content or "value"content should have comma before content
    cleaned = cleaned.replace(
      /(["}\]])(\s*)([a-z_][a-z0-9_]*":\s*)/gi,
      '$1,$2"$3',
    );

    // Step 3: Fix missing colon after property name
    // Pattern: "property" "value" should be "property": "value"
    cleaned = cleaned.replace(
      /("(?:[a-z_][a-z0-9_]*)"\s+)(?![:,\s])/gi,
      '$1: ',
    );

    // Step 4: Fix missing quotes around property names
    // Pattern: {property: or ,property: should be {"property": or ,"property":
    cleaned = cleaned.replace(
      /([{,]\s*)([a-z_][a-z0-9_]*)(\s*:)/gi,
      '$1"$2"$3',
    );

    // Step 5: Handle truncated content (most common issue)
    // Check if the string is truncated mid-value
    const quoteCount = (cleaned.match(/"/g) || []).length;
    if (quoteCount % 2 !== 0) {
      console.log('[OpenAI] Detected odd number of quotes, attempting to fix truncation');
      
      // If the JSON doesn't end properly, it's likely truncated
      // Try to close the string intelligently
      if (!cleaned.trim().endsWith('}') && !cleaned.trim().endsWith('"')) {
        // We're in the middle of a string, close it
        cleaned += '"';
        console.log('[OpenAI] Added closing quote for truncated string');
      }
    }

    // Step 6: Fix double quotes without proper separation
    // Pattern: """" should be ","
    cleaned = cleaned.replace(/"{2,}/g, '","');

    // Step 7: Close unclosed objects
    let openBraces = (cleaned.match(/{/g) || []).length;
    let closeBraces = (cleaned.match(/}/g) || []).length;
    if (openBraces > closeBraces) {
      console.log(`[OpenAI] Adding ${openBraces - closeBraces} closing braces`);
      cleaned += '}'.repeat(openBraces - closeBraces);
    }

    // Step 8: Remove trailing commas before closing braces
    cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');

    // Final validation
    const parsed = JSON.parse(cleaned);
    console.log('[OpenAI] ✓ Successfully repaired JSON');
    return cleaned;
  } catch (e) {
    console.error('[OpenAI] ✗ Repair failed:', e instanceof Error ? e.message : String(e));
    // Try one more time with aggressive truncation handling
    try {
      let aggressive = jsonStr.trim();
      // Find the last complete property
      const lastComma = aggressive.lastIndexOf(',');
      const lastColon = aggressive.lastIndexOf(':');
      
      if (lastColon > lastComma) {
        // We're in the middle of a value, truncate to last complete property
        aggressive = aggressive.substring(0, lastComma);
      }
      
      // Close everything
      const openBraces = (aggressive.match(/{/g) || []).length;
      const closeBraces = (aggressive.match(/}/g) || []).length;
      aggressive += '}'.repeat(openBraces - closeBraces);
      
      JSON.parse(aggressive);
      console.log('[OpenAI] ✓ Aggressive repair succeeded');
      return aggressive;
    } catch (e2) {
      console.error('[OpenAI] ✗ Aggressive repair also failed');
      return null;
    }
  }
}

export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface ReasoningContent {
  type: "reasoning";
  reasoning: string;
}

// Model configuration
// Updated to gpt-5-mini (newest model)
const AI_MODEL = "gpt-4o-mini";

// Sanitize messages to remove corrupted tool calls and orphaned tool responses
function sanitizeMessages(messages: Message[]): Message[] {
  // First pass: identify valid tool call IDs
  const validToolCallIds = new Set<string>();

  messages.forEach((msg) => {
    if (msg.tool_calls && msg.tool_calls.length > 0) {
      msg.tool_calls.forEach((tc) => {
        // Only track tool calls with valid names
        if (
          tc.function?.name &&
          tc.function.name.trim().length > 0 &&
          tc.id
        ) {
          validToolCallIds.add(tc.id);
        }
      });
    }
  });

  // Second pass: filter and clean messages
  const cleanedMessages: Message[] = [];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];

    // Handle assistant messages with tool_calls
    if (msg.tool_calls && msg.tool_calls.length > 0) {
      const validToolCalls = msg.tool_calls.filter((tc) => {
        const isValid =
          tc.function?.name &&
          tc.function.name.trim().length > 0;
        if (!isValid) {
          console.warn(
            "[OpenAI] Filtered out invalid tool call:",
            tc,
          );
        }
        return isValid;
      });

      // If all tool calls were invalid, remove the entire assistant message
      // and skip any following tool response messages
      if (validToolCalls.length === 0) {
        console.warn(
          "[OpenAI] Removed assistant message with all invalid tool calls",
        );
        continue; // Skip this message entirely
      }

      cleanedMessages.push({
        ...msg,
        tool_calls: validToolCalls,
      });
      continue;
    }

    // Handle tool response messages
    if (msg.role === "tool") {
      // Only keep tool responses that have a valid corresponding tool call
      if (
        msg.tool_call_id &&
        validToolCallIds.has(msg.tool_call_id)
      ) {
        cleanedMessages.push(msg);
      } else {
        console.warn(
          "[OpenAI] Removed orphaned tool response:",
          msg.tool_call_id,
        );
      }
      continue;
    }

    // Keep all other messages (user, assistant without tool_calls, system)
    cleanedMessages.push(msg);
  }

  return cleanedMessages;
}

export async function sendMessageToOpenAI(
  messages: Message[],
  apiKey: string,
  onChunk?: (chunk: string) => void,
  onReasoning?: (reasoning: string) => void,
  onToolCall?: (toolCall: ToolCall) => void,
): Promise<string> {
  console.log("[OpenAI] Sending request to OpenAI API");
  console.log("[OpenAI] Model:", AI_MODEL);
  console.log("[OpenAI] Messages count:", messages.length);
  console.log("[OpenAI] Tools count:", AI_TOOLS.length);
  console.log("[OpenAI] API Key present:", !!apiKey);
  console.log(
    "[OpenAI] API Key starts with:",
    apiKey?.substring(0, 10) + "...",
  );

  // Sanitize messages to remove corrupted tool calls
  const sanitizedMessages = sanitizeMessages(messages);
  console.log(
    "[OpenAI] Sanitized messages count:",
    sanitizedMessages.length,
  );

  // Format messages for OpenAI API
  const formattedMessages = sanitizedMessages.map((msg) => {
    const formatted: any = {
      role: msg.role,
      content: msg.content || "",
    };

    // Add tool_calls if present (for assistant messages)
    if (msg.tool_calls) {
      formatted.tool_calls = msg.tool_calls;
    }

    // Add tool_call_id and name for tool messages
    if (msg.role === "tool") {
      formatted.tool_call_id = msg.tool_call_id;
      if (msg.name) {
        formatted.name = msg.name;
      }
    }

    return formatted;
  });

  console.log(
    "[OpenAI] Message roles:",
    formattedMessages.map((m) => m.role).join(" → "),
  );
  console.log(
    "[OpenAI] Last 3 messages:",
    formattedMessages.slice(-3).map((m) => ({
      role: m.role,
      has_tool_calls: !!m.tool_calls,
      tool_call_id: m.tool_call_id,
    })),
  );

  const requestBody = {
    model: AI_MODEL,
    messages: formattedMessages,
    tools: AI_TOOLS.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    })),
    tool_choice: "auto",
    stream: true,
    stream_options: {
      include_usage: true,
    },
    max_completion_tokens: 16000, // Ensure enough tokens for complex responses with multiple tool calls
  };

  // Log a summary instead of full body to avoid JSON issues
  console.log(
    "[OpenAI] Request configured with",
    AI_TOOLS.length,
    "tools:",
    AI_TOOLS.map((t) => t.name).join(", "),
  );

  const response = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    },
  );

  if (!response.ok) {
    let errorMessage = `OpenAI API error: ${response.status} ${response.statusText}`;
    try {
      const error = await response.json();
      errorMessage = error.error?.message || errorMessage;
    } catch (e) {
      // If we can't parse the error response, use the status text
      console.error(
        "[OpenAI] Failed to parse error response:",
        e,
      );
    }
    console.error("[OpenAI] API Error:", errorMessage);
    throw new Error(errorMessage);
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let fullResponse = "";
  let fullReasoning = "";
  const toolCalls: Map<number, ToolCall> = new Map();
  let hasFinishReason = false;

  if (!reader) {
    throw new Error("No response body");
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n");

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices[0]?.delta;

          // Handle reasoning (if present in the response)
          if (delta?.reasoning) {
            fullReasoning += delta.reasoning;
            onReasoning?.(delta.reasoning);
          }

          // Handle tool calls
          if (delta?.tool_calls) {
            console.log(
              "[OpenAI] Received tool call delta:",
              delta.tool_calls,
            );
            for (const toolCallDelta of delta.tool_calls) {
              const index = toolCallDelta.index;
              const existing = toolCalls.get(index);

              if (!existing) {
                // Only create tool call if we have at least an ID
                if (toolCallDelta.id) {
                  toolCalls.set(index, {
                    id: toolCallDelta.id,
                    type: toolCallDelta.type || "function",
                    function: {
                      name: toolCallDelta.function?.name || "",
                      arguments:
                        toolCallDelta.function?.arguments || "",
                    },
                  });
                }
              } else {
                // Append to existing tool call
                if (toolCallDelta.function?.arguments) {
                  existing.function.arguments +=
                    toolCallDelta.function.arguments;
                }
                if (toolCallDelta.function?.name) {
                  existing.function.name =
                    toolCallDelta.function.name;
                }
              }
            }
          }

          // Handle regular content
          if (delta?.content) {
            fullResponse += delta.content;
            onChunk?.(delta.content);
          }

          // Check if this is the final message with finish_reason
          const finishReason = parsed.choices[0]?.finish_reason;
          if (finishReason) {
            console.log(
              "[OpenAI] Finish reason:",
              finishReason,
            );
            hasFinishReason = true;

            // Warn if response was truncated due to length
            if (finishReason === "length") {
              console.warn(
                "[OpenAI] ⚠️ Response truncated due to max_completion_tokens limit!",
              );
              console.warn(
                "[OpenAI] Tool calls may be incomplete. Count:",
                toolCalls.size,
              );
              console.warn(
                "[OpenAI] Consider breaking this into smaller operations or increasing max_completion_tokens",
              );
            }

            if (finishReason === "tool_calls") {
              console.log(
                "[OpenAI] Tool calls detected, count:",
                toolCalls.size,
              );
            }
          }
        } catch (e) {
          // Skip invalid JSON chunks (this is normal during streaming)
          // Only log if it's a significant chunk that might indicate an actual error
          if (data && data.length > 500) {
            console.warn(
              "[OpenAI] Skipping large unparseable chunk (length:",
              data.length,
              ")",
            );
          }
        }
      }
    }
  }

  // After streaming completes, send any accumulated tool calls
  if (toolCalls.size > 0) {
    console.log(
      "[OpenAI] Processing accumulated tool calls:",
      toolCalls.size,
    );
    
    let successCount = 0;
    let failureCount = 0;
    
    toolCalls.forEach((toolCall, index) => {
      try {
        // Validate that the tool call has a valid name
        if (
          !toolCall.function.name ||
          toolCall.function.name.trim().length === 0
        ) {
          console.error(
            `[OpenAI] ✗ Tool call ${index + 1}: Skipping - empty name`,
          );
          failureCount++;
          return;
        }

        // Check if arguments are truncated (common issue)
        const argsLength = toolCall.function.arguments?.length || 0;
        if (argsLength > 10000) {
          console.warn(
            `[OpenAI] ⚠️ Tool call ${index + 1}: Very large arguments (${argsLength} chars), may be truncated`,
          );
        }

        // Validate that arguments are valid JSON before sending
        let parsedArgs;
        try {
          parsedArgs = JSON.parse(
            toolCall.function.arguments || "{}",
          );
          console.log(
            `[OpenAI] ✓ Tool call ${index + 1}: ${toolCall.function.name}`,
            Object.keys(parsedArgs),
          );
        } catch (parseError) {
          // Try to repair common JSON issues
          console.warn(
            `[OpenAI] ⚠️ Tool call ${index + 1}: Malformed JSON detected, attempting repair...`,
          );
          
          const repaired = attemptJSONRepair(
            toolCall.function.arguments || "",
          );
          
          if (repaired) {
            parsedArgs = JSON.parse(repaired);
            console.log(`[OpenAI] ✓ Tool call ${index + 1}: Successfully repaired and parsed JSON`);
            // Update the tool call with repaired arguments
            toolCall.function.arguments = repaired;
          } else {
            throw parseError;
          }
        }

        onToolCall?.(toolCall);
        successCount++;
      } catch (e) {
        console.error(
          `[OpenAI] ✗ Tool call ${index + 1}: Invalid JSON, cannot execute`,
        );
        console.error(
          "[OpenAI] Tool name:",
          toolCall.function.name,
        );
        console.error(
          "[OpenAI] Arguments length:",
          toolCall.function.arguments?.length || 0,
        );
        console.error(
          "[OpenAI] First 200 chars:",
          toolCall.function.arguments?.substring(0, 200),
        );
        console.error(
          "[OpenAI] Last 200 chars:",
          toolCall.function.arguments?.substring(
            Math.max(0, (toolCall.function.arguments?.length || 0) - 200),
          ),
        );
        console.error(
          "[OpenAI] Parse error:",
          e instanceof Error ? e.message : String(e),
        );
        failureCount++;
        // Don't send tool calls with invalid arguments
      }
    });
    
    console.log(
      `[OpenAI] Tool call summary: ${successCount} succeeded, ${failureCount} failed`,
    );
    
    if (failureCount > 0) {
      console.warn(
        "[OpenAI] Some tool calls failed. This may indicate:",
        "\n  1. Response was truncated (check finish_reason above)",
        "\n  2. AI generated malformed JSON (needs better prompting)",
        "\n  3. Token limit was hit mid-generation",
      );
    }
  } else if (hasFinishReason) {
    console.log("[OpenAI] No tool calls in response");
  }

  return fullResponse;
}

// Tool definitions for AI agents
export const AI_TOOLS = [
  {
    name: "view_file",
    description:
      "View the contents of a file in the project. ALWAYS use this before editing a file to see its current state.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description:
            'The path to the file to view (e.g., "/App.tsx", "/components/Header.tsx")',
        },
      },
      required: ["path"],
    },
  },
  {
    name: "write_file",
    description:
      "Create a new file or completely overwrite an existing file with new content. Use this for creating new files or major rewrites (>30% changes).",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description:
            'The path to the file (e.g., "/App.tsx", "/components/NewComponent.tsx")',
        },
        content: {
          type: "string",
          description:
            "The complete content to write to the file",
        },
      },
      required: ["path", "content"],
    },
  },
  {
    name: "edit_file",
    description:
      "Make precise edits to a file by replacing specific text. Use this for targeted changes (<30% of file). The old_text must match exactly.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The path to the file to edit",
        },
        old_text: {
          type: "string",
          description:
            "The exact text to replace (must match exactly, including whitespace)",
        },
        new_text: {
          type: "string",
          description:
            "The new text to insert in place of old_text",
        },
      },
      required: ["path", "old_text", "new_text"],
    },
  },
  {
    name: "delete_file",
    description:
      "Delete a file from the project. Cannot delete App.tsx.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The path to the file to delete",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "search_files",
    description:
      "Search for text patterns across all files in the project. Useful for finding where code is used.",
    parameters: {
      type: "object",
      properties: {
        pattern: {
          type: "string",
          description:
            "The text or regex pattern to search for",
        },
        file_pattern: {
          type: "string",
          description:
            'Optional: filter files by name pattern (e.g., "*.tsx", "components/**")',
        },
      },
      required: ["pattern"],
    },
  },
  {
    name: "search_images",
    description:
      "Search for free stock images using Unsplash. Returns image URLs that can be used in img tags.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            'Search query for images (2-3 relevant keywords, e.g., "sunset beach", "modern office")',
        },
      },
      required: ["query"],
    },
  },
  {
    name: "think",
    description:
      "Use this to think through complex problems, show your reasoning process, or organize your thoughts before taking action.",
    parameters: {
      type: "object",
      properties: {
        thought: {
          type: "string",
          description: "Your reasoning or thought process",
        },
      },
      required: ["thought"],
    },
  },
];