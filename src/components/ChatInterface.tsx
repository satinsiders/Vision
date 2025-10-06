import { Sparkles, User, Send, Paperclip, Image, Key, Loader2, X, Wrench, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { useState, useRef, useEffect } from 'react';
import { sendMessageToOpenAI, Message, ToolCall } from '../lib/openai';
import { toast } from 'sonner@2.0.3';
import { getSmartSystemPrompt } from '../lib/systemPrompt-optimized';
import { ToolExecutor } from '../lib/aiTools';
import { ReasoningStep } from './ReasoningPanel';
import { 
  classifyMessage, 
  createClassificationStep, 
  createToolCallStep,
  createThinkingStep 
} from '../lib/reasoningTracking';
import { MessageRenderer } from './MessageRenderer';
import { TypingIndicator } from './TypingIndicator';
import { ToolExecutionIndicator } from './ToolExecutionIndicator';
import { PromptStatsDisplay } from './PromptStatsDisplay';

interface ChatInterfaceProps {
  apiKey: string | null;
  onRequestApiKey: () => void;
  messages: Message[];
  onMessagesChange: (messages: Message[]) => void;
  files: Record<string, string>;
  onFilesChange: (files: Record<string, string>) => void;
  onAddReasoningStep?: (step: ReasoningStep) => void;
}

export function ChatInterface({ 
  apiKey, 
  onRequestApiKey, 
  messages, 
  onMessagesChange,
  files,
  onFilesChange,
  onAddReasoningStep
}: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const filesRef = useRef(files);
  const [isLoading, setIsLoading] = useState(false);
  const [executingTool, setExecutingTool] = useState<string | null>(null);
  const [lastPromptStats, setLastPromptStats] = useState<{
    size: number;
    tokens: number;
    savings: number;
    sections: string[];
  } | null>(null);
  
  // Keep filesRef updated with latest files
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  const [attachments, setAttachments] = useState<Array<{
    type: 'file' | 'image';
    name: string;
    content: string;
    mimeType?: string;
  }>>([]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Sanitize messages on mount to remove any corrupted tool calls and orphaned tool responses
  useEffect(() => {
    const hasCorruptedToolCalls = messages.some(msg => 
      msg.tool_calls?.some(tc => !tc.function?.name || tc.function.name.trim().length === 0)
    );

    const hasOrphanedToolResponses = messages.some((msg, idx) => {
      if (msg.role !== 'tool') return false;
      // Check if there's a preceding assistant message with matching tool_call_id
      for (let i = idx - 1; i >= 0; i--) {
        if (messages[i].role === 'assistant' && messages[i].tool_calls) {
          const hasMatchingToolCall = messages[i].tool_calls!.some(tc => tc.id === msg.tool_call_id);
          if (hasMatchingToolCall) return false; // Found valid parent
        }
        if (messages[i].role === 'user') break; // Stop searching at user message
      }
      return true; // No valid parent found
    });

    if (hasCorruptedToolCalls || hasOrphanedToolResponses) {
      console.warn('[Chat] Found corrupted message history, sanitizing...');
      
      // First pass: identify valid tool call IDs
      const validToolCallIds = new Set<string>();
      messages.forEach((msg) => {
        if (msg.tool_calls && msg.tool_calls.length > 0) {
          msg.tool_calls.forEach((tc) => {
            if (tc.function?.name && tc.function.name.trim().length > 0 && tc.id) {
              validToolCallIds.add(tc.id);
            }
          });
        }
      });

      // Second pass: filter and clean messages
      const sanitized: Message[] = [];
      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        
        // Handle assistant messages with tool_calls
        if (msg.tool_calls && msg.tool_calls.length > 0) {
          const validToolCalls = msg.tool_calls.filter(tc => 
            tc.function?.name && tc.function.name.trim().length > 0
          );
          
          if (validToolCalls.length === 0) {
            continue; // Skip assistant messages with all invalid tool calls
          }
          
          sanitized.push({ ...msg, tool_calls: validToolCalls });
          continue;
        }
        
        // Handle tool response messages
        if (msg.role === 'tool') {
          if (msg.tool_call_id && validToolCallIds.has(msg.tool_call_id)) {
            sanitized.push(msg);
          }
          continue;
        }
        
        // Keep all other messages
        sanitized.push(msg);
      }
      
      onMessagesChange(sanitized);
      toast.info('Cleaned up corrupted message history');
    }
  }, []); // Only run on mount

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  const handleFileAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setAttachments([...attachments, {
        type: 'file',
        name: file.name,
        content,
        mimeType: file.type
      }]);
      toast.success(`Attached ${file.name}`);
    };
    reader.readAsText(file);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setAttachments([...attachments, {
        type: 'image',
        name: file.name,
        content,
        mimeType: file.type
      }]);
      toast.success(`Attached ${file.name}`);
    };
    reader.readAsDataURL(file);
    
    // Reset input
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  // Execute a tool call and return the result
  const executeTool = async (toolCall: ToolCall): Promise<string> => {
    const startTime = Date.now();
    
    try {
      setExecutingTool(toolCall.function.name);
      console.log('[ToolExecutor] Executing tool:', toolCall.function.name);
      console.log('[ToolExecutor] Raw arguments:', toolCall.function.arguments);
      
      let args;
      try {
        args = JSON.parse(toolCall.function.arguments);
        console.log('[ToolExecutor] Parsed arguments:', args);
      } catch (parseError) {
        console.error('[ToolExecutor] Failed to parse arguments:', parseError);
        console.error('[ToolExecutor] Full arguments string:', toolCall.function.arguments);
        console.error('[ToolExecutor] Arguments length:', toolCall.function.arguments.length);
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown error';
        
        // Show user-friendly error
        toast.error(`AI generated invalid tool call for ${toolCall.function.name}. This usually means the response was cut off.`);
        
        return JSON.stringify({ 
          success: false, 
          error: `Invalid tool arguments (JSON parse failed): ${errorMsg}. The AI's response may have been truncated. Try asking again with a simpler request.`
        });
      }
      
      const toolExecutor = new ToolExecutor(
        () => filesRef.current, 
        onFilesChange,
        (thought) => {
          // Handle think tool callback
          if (onAddReasoningStep) {
            onAddReasoningStep(createThinkingStep(thought));
          }
        }
      );
      
      const result = await toolExecutor.execute(toolCall.function.name, args);
      console.log('[ToolExecutor] Result:', result);
      
      // Track tool call in reasoning (for all tools except think, which is handled by callback)
      if (onAddReasoningStep && toolCall.function.name !== 'think') {
        const reasoningStep = createToolCallStep(toolCall.function.name, args, startTime);
        onAddReasoningStep(reasoningStep);
      }
      
      if (result.success) {
        return JSON.stringify({ success: true, result: result.result });
      } else {
        return JSON.stringify({ success: false, error: result.error });
      }
    } catch (error) {
      console.error('[ToolExecutor] Error:', error);
      return JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Tool execution failed' 
      });
    } finally {
      setExecutingTool(null);
    }
  };

  // Handle tool calls from the AI
  const handleToolCalls = async (toolCalls: ToolCall[], currentMessages: Message[]) => {
    console.log('[Chat] handleToolCalls - Processing', toolCalls.length, 'tool calls');
    console.log('[Chat] Current messages count:', currentMessages.length);
    
    // currentMessages should already include the assistant message with tool_calls at the end
    const lastMessage = currentMessages[currentMessages.length - 1];
    console.log('[Chat] Last message role:', lastMessage?.role, 'has tool_calls:', !!lastMessage?.tool_calls);
    
    // DON'T update state here - wait until we have tool results
    // This prevents sending incomplete message history to OpenAI

    // Execute each tool call and collect results
    const toolResults: Message[] = [];
    for (const toolCall of toolCalls) {
      console.log('[Chat] Executing tool:', toolCall.function.name, 'ID:', toolCall.id);
      const result = await executeTool(toolCall);
      
      // Track reasoning for think tool
      if (toolCall.function.name === 'think' && onAddReasoningStep) {
        try {
          const args = JSON.parse(toolCall.function.arguments);
          if (args.thought) {
            const thinkingStep = createThinkingStep(args.thought);
            onAddReasoningStep(thinkingStep);
          }
        } catch (e) {
          console.error('[Chat] Failed to parse think tool arguments:', e);
        }
      }
      
      const toolResultMessage: Message = {
        role: 'tool',
        content: result,
        tool_call_id: toolCall.id,
        name: toolCall.function.name
      };
      
      toolResults.push(toolResultMessage);
      console.log('[Chat] Tool result for', toolCall.id, ':', result.substring(0, 100));
    }

    // Now update UI with complete message history (assistant + tool results)
    // This ensures we NEVER have an assistant message with tool_calls without corresponding results
    const messagesWithResults = [...currentMessages, ...toolResults];
    console.log('[Chat] Tool execution complete. Updating messages with assistant + results...');
    console.log('[Chat] Message flow:', messagesWithResults.slice(-5).map(m => ({ 
      role: m.role, 
      has_tool_calls: !!m.tool_calls,
      tool_call_id: m.tool_call_id 
    })));
    
    // Validate before updating state
    const lastAssistant = messagesWithResults[messagesWithResults.length - toolResults.length - 1];
    if (lastAssistant?.role === 'assistant' && lastAssistant.tool_calls) {
      console.log('[Chat] ✓ Valid: Assistant with', lastAssistant.tool_calls.length, 'tool_calls followed by', toolResults.length, 'tool results');
    }
    
    onMessagesChange(messagesWithResults);

    // Continue conversation with tool results
    await continueConversation(messagesWithResults);
  };

  // Continue the conversation after tool execution
  const continueConversation = async (currentMessages: Message[]) => {
    try {
      if (!apiKey) return;

      let fullResponse = '';
      const collectedToolCalls: ToolCall[] = [];

      console.log('[Chat] Continuing conversation with tool results...');
      console.log('[Chat] Message count:', currentMessages.length);
      console.log('[Chat] Last 3 messages:', currentMessages.slice(-3).map(m => ({ role: m.role, tool_call_id: m.tool_call_id, has_tool_calls: !!m.tool_calls })));

      // Messages are already complete - don't add an empty assistant message
      const messagesForAPI = [...currentMessages];

      await sendMessageToOpenAI(
        messagesForAPI,
        apiKey,
        (chunk) => {
          fullResponse += chunk;
          onMessagesChange([...currentMessages, { role: 'assistant', content: fullResponse }]);
        },
        undefined,
        (toolCall) => {
          collectedToolCalls.push(toolCall);
        }
      );

      console.log('[Chat] Continue conversation complete. Tool calls:', collectedToolCalls.length);
      
      // Debug: Log if AI stopped without more tool calls after receiving tool results
      if (collectedToolCalls.length === 0 && fullResponse.length > 0) {
        console.warn('[Chat] ⚠️ After tool execution, AI responded with text but NO new tool calls');
        console.warn('[Chat] This suggests the AI may have stopped working instead of continuing the task');
        console.warn('[Chat] Response preview:', fullResponse.substring(0, 200));
        
        // Check if the response looks like the AI is explaining instead of building
        const isExplaining = fullResponse.includes("Here's") || 
                            fullResponse.includes("current content") ||
                            fullResponse.includes("Let me") ||
                            fullResponse.includes("I can") ||
                            fullResponse.includes("I'll") ||
                            fullResponse.includes("<code file=");
        
        if (isExplaining) {
          console.error('[Chat] 🚨 AI IS EXPLAINING AFTER TOOL EXECUTION (should continue building)!');
          console.error('[Chat] Attempting to auto-correct by sending continuation prompt...');
          
          // Save the AI's explanation
          onMessagesChange([...currentMessages, { role: 'assistant', content: fullResponse }]);
          
          // Automatically send a strong continuation message
          const continuationMessage: Message = {
            role: 'user',
            content: 'CLASSIFICATION ERROR: You are in BUILD MODE. After using view_file, you must immediately continue with write_file/edit_file tools. Use the tools RIGHT NOW to complete what I asked for. Do NOT output any more text - just use the tools to create the files.'
          };
          
          const messagesWithContinuation = [...currentMessages, 
            { role: 'assistant', content: fullResponse },
            continuationMessage
          ];
          
          // Try again with the continuation
          await continueConversation(messagesWithContinuation);
          return; // Exit early
        }
      }

      // If there are more tool calls, handle them
      if (collectedToolCalls.length > 0) {
        console.log('[Chat] Handling additional tool calls...');
        const assistantWithToolCalls: Message = {
          role: 'assistant',
          content: fullResponse,
          tool_calls: collectedToolCalls
        };
        const messagesWithAssistant = [...currentMessages, assistantWithToolCalls];
        
        // DON'T update state here - handleToolCalls will update with both assistant + results
        console.log('[Chat] Executing additional tools...');
        
        // Execute the tools - this will update state with both assistant + results together
        await handleToolCalls(collectedToolCalls, messagesWithAssistant);
      } else {
        console.log('[Chat] No more tool calls, conversation complete');
        // Save final response
        onMessagesChange([...currentMessages, { role: 'assistant', content: fullResponse }]);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('[Chat] Error continuing conversation:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to continue conversation');
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() && attachments.length === 0) return;

    if (!apiKey) {
      toast.error('Please set your OpenAI API key first');
      onRequestApiKey();
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: input.trim() || 'See attachments',
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    // Classify the user message and track reasoning
    if (onAddReasoningStep) {
      const classification = classifyMessage(userMessage.content);
      const classificationStep = createClassificationStep(userMessage.content, classification);
      onAddReasoningStep(classificationStep);
      console.log('[Chat] Classification:', classification);
    }

    // Add system prompt as the first message if this is the start of conversation
    // Use smart selection to only load relevant sections based on user's message
    const systemPrompt: Message = {
      role: 'system',
      content: getSmartSystemPrompt(userMessage.content)
    };

    const hasSystemPrompt = messages.some(m => m.role === 'system');
    const conversationMessages = hasSystemPrompt ? messages : [systemPrompt, ...messages];
    
    console.log('[Chat] Sending messages:', conversationMessages.length, 'messages');
    console.log('[Chat] System prompt included:', !hasSystemPrompt);
    console.log('[Chat] Smart prompt size:', Math.round(systemPrompt.content.length / 1024), 'KB (estimated ~', Math.round(systemPrompt.content.length / 4), 'tokens)');
    
    // Track prompt stats for display (estimate full prompt at ~115KB based on systemPrompt.ts)
    const FULL_PROMPT_SIZE = 115000; // Approximate size of full system prompt
    const smartSize = systemPrompt.content.length;
    const savings = Math.round(((FULL_PROMPT_SIZE - smartSize) / FULL_PROMPT_SIZE) * 100);
    
    // Extract selected sections from console logs (simplified - could parse from prompt)
    const sections: string[] = [];
    const lowerMsg = userMessage.content.toLowerCase();
    if (['create', 'build', 'make', 'add', 'implement', 'fix', 'update', 'change'].some(kw => lowerMsg.includes(kw))) {
      sections.push('BUILD');
    }
    if (['error', 'bug', 'broken', 'not working', 'issue'].some(kw => lowerMsg.includes(kw))) {
      sections.push('DEBUG');
    }
    
    setLastPromptStats({
      size: smartSize,
      tokens: Math.round(smartSize / 4),
      savings,
      sections: sections.length > 0 ? sections : ['CONVERSATION'],
    });
    
    const newMessages = [...conversationMessages, userMessage];
    onMessagesChange(newMessages);
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
      let fullResponse = '';
      const collectedToolCalls: ToolCall[] = [];
      
      console.log('[Chat] Starting OpenAI request...');
      
      // Add empty assistant message that we'll update during streaming
      const assistantMessageIndex = newMessages.length;
      onMessagesChange([...newMessages, { role: 'assistant', content: '' }]);
      
      await sendMessageToOpenAI(
        newMessages,
        apiKey,
        (chunk) => {
          fullResponse += chunk;
          // Update the assistant message with streaming content
          const updatedMessages = [...newMessages];
          updatedMessages.push({ role: 'assistant', content: fullResponse });
          onMessagesChange(updatedMessages);
        },
        undefined,
        (toolCall) => {
          console.log('[Chat] Received tool call:', toolCall.function.name);
          collectedToolCalls.push(toolCall);
        }
      );

      console.log('[Chat] OpenAI request complete. Tool calls:', collectedToolCalls.length);
      console.log('[Chat] Full response length:', fullResponse.length);
      
      // Debug: Log if AI stopped without tool calls
      if (collectedToolCalls.length === 0 && fullResponse.length > 0) {
        console.warn('[Chat] ⚠️ AI responded with text but NO tool calls - this may indicate the AI stopped prematurely');
        console.warn('[Chat] Response preview:', fullResponse.substring(0, 200));
        
        // Check if this looks like the AI explaining instead of building (only for initial user requests)
        // Build triggers: create, build, make, add, implement, fix, update, change, remove, delete
        const userAskedToBuild = input.toLowerCase().includes('create') || 
                                 input.toLowerCase().includes('build') ||
                                 input.toLowerCase().includes('make') ||
                                 input.toLowerCase().includes('add') ||
                                 input.toLowerCase().includes('implement') ||
                                 input.toLowerCase().includes('fix') ||
                                 input.toLowerCase().includes('update') ||
                                 input.toLowerCase().includes('change') ||
                                 input.toLowerCase().includes('remove') ||
                                 input.toLowerCase().includes('delete');
        
        // Conversation triggers: how, what, why, explain, tell me, should
        const userAskedQuestion = input.toLowerCase().includes('how') ||
                                 input.toLowerCase().includes('what') ||
                                 input.toLowerCase().includes('why') ||
                                 input.toLowerCase().includes('explain') ||
                                 input.toLowerCase().includes('tell me') ||
                                 input.toLowerCase().includes('should');
        
        const isExplaining = fullResponse.includes("Here's") || 
                            fullResponse.includes("current content") ||
                            fullResponse.includes("file structure") ||
                            fullResponse.includes("<code file=");
        
        // Only trigger auto-correction if user asked to BUILD but AI is EXPLAINING
        // If user asked a question, explaining is the correct behavior
        if (userAskedToBuild && !userAskedQuestion && isExplaining) {
          console.error('[Chat] 🚨 AI MISCLASSIFIED AS CONVERSATION - User asked to BUILD but AI is EXPLAINING!');
          toast.error('AI stopped prematurely. Attempting to auto-correct...', { duration: 3000 });
          
          // Don't save the explanation - instead, immediately retry with a correction
          const continuationMessage: Message = {
            role: 'user',
            content: 'CLASSIFICATION ERROR: I asked you to BUILD something. You should have classified this as BUILD MODE and used tools immediately. Use write_file and edit_file tools RIGHT NOW to build what I asked for. Stop explaining and start building.'
          };
          
          const messagesForRetry = [...newMessages, continuationMessage];
          onMessagesChange(messagesForRetry);
          setInput('');
          
          // Retry with stronger prompt
          let retryResponse = '';
          const retryToolCalls: ToolCall[] = [];
          
          await sendMessageToOpenAI(
            messagesForRetry,
            apiKey,
            (chunk) => {
              retryResponse += chunk;
              onMessagesChange([...messagesForRetry, { role: 'assistant', content: retryResponse }]);
            },
            undefined,
            (toolCall) => {
              retryToolCalls.push(toolCall);
            }
          );
          
          if (retryToolCalls.length > 0) {
            const assistantWithToolCalls: Message = {
              role: 'assistant',
              content: retryResponse,
              tool_calls: retryToolCalls
            };
            await handleToolCalls(retryToolCalls, [...messagesForRetry, assistantWithToolCalls]);
          } else {
            console.error('[Chat] ❌ AI still not using tools after retry');
            toast.error('AI is not responding correctly. Try rephrasing your request.');
            onMessagesChange([...messagesForRetry, { role: 'assistant', content: retryResponse }]);
            setIsLoading(false);
          }
          return; // Exit early
        }
      }

      // If the AI wants to use tools, handle them
      if (collectedToolCalls.length > 0) {
        console.log('[Chat] Handling tool calls...');
        // Create the assistant message with tool_calls for the conversation history
        const assistantWithToolCalls: Message = {
          role: 'assistant',
          content: fullResponse, // Include any text content if present
          tool_calls: collectedToolCalls
        };
        const messagesWithAssistant = [...newMessages, assistantWithToolCalls];
        
        // DON'T update state here - wait until we have tool results
        // This prevents incomplete message history from being sent if user tries to send another message
        console.log('[Chat] Executing tools (not updating state until results are ready)...');
        
        // Execute the tools - this will update state with both assistant + results together
        await handleToolCalls(collectedToolCalls, messagesWithAssistant);
        // Don't set isLoading to false here - handleToolCalls will do it after completion
      } else {
        console.log('[Chat] No tool calls to handle');
        // Ensure the final message is saved
        onMessagesChange([...newMessages, { role: 'assistant', content: fullResponse }]);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('[Chat] Error sending message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to send message');
      // Remove the empty assistant message on error
      onMessagesChange(newMessages);
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="size-5 bg-primary rounded flex items-center justify-center">
            <Sparkles className="size-3 text-primary-foreground" />
          </div>
          <span className="font-medium text-sm">AI Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm('Clear all chat history? This cannot be undone.')) {
                  onMessagesChange([{
                    role: 'assistant',
                    content: "👋 Chat cleared! Tell me what you'd like to build."
                  }]);
                  toast.success('Chat history cleared');
                }
              }}
              className="h-7"
              disabled={isLoading}
            >
              <Trash2 className="size-3 mr-1" />
              Clear
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onRequestApiKey}
            className="h-7"
          >
            <Key className="size-3 mr-1" />
            {apiKey ? 'Update' : 'Set'} API Key
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea ref={scrollAreaRef} className="h-full px-4 py-4">
          <div className="space-y-4">
            {messages.filter(m => m.role !== 'system').map((message, index) => {
              // Skip empty messages UNLESS they have tool_calls
              const hasContent = message.content && message.content.trim() !== '';
              const hasToolCalls = message.tool_calls && message.tool_calls.length > 0;
              
              if (!hasContent && !hasToolCalls) {
                // Show typing indicator for last message if loading
                if (index === messages.length - 1 && isLoading) {
                  return null;
                }
                return null;
              }
              
              return (
                <div key={index} className="flex gap-3">
                  <div className="size-8 rounded-full bg-accent flex items-center justify-center shrink-0">
                    {message.role === 'user' ? (
                      <User className="size-4 text-accent-foreground" />
                    ) : (
                      <Sparkles className="size-4 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="font-medium text-sm">
                      {message.role === 'user' ? 'You' : 'Vision'}
                    </div>
                    
                    {/* Use MessageRenderer for better formatting */}
                    <MessageRenderer
                      content={message.content}
                      role={message.role}
                      toolCallId={message.tool_call_id}
                      toolName={message.name}
                    />
                    
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="space-y-1 mt-2">
                        {message.attachments.map((att, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs bg-accent/50 rounded px-2 py-1 w-fit">
                            {att.type === 'image' ? <Image className="size-3" /> : <Paperclip className="size-3" />}
                            <span className="text-muted-foreground">{att.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {message.tool_calls && message.tool_calls.length > 0 && (
                      <div className="space-y-1 mt-2">
                        {message.tool_calls.map((tc, idx) => {
                          let argsPreview = '';
                          try {
                            const args = JSON.parse(tc.function.arguments);
                            const keys = Object.keys(args).slice(0, 2);
                            argsPreview = keys.length > 0 ? keys.join(', ') : '';
                          } catch (e) {
                            // If parsing fails, just show the function name
                            argsPreview = '...';
                          }
                          return (
                            <div key={idx} className="flex items-center gap-2 text-xs bg-vision-accent/10 rounded px-2 py-1 w-fit">
                              <Wrench className="size-3 text-vision-accent" />
                              <span className="text-vision-accent font-mono">
                                {tc.function.name}({argsPreview})
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {isLoading && (
              <div className="flex gap-3">
                <div className="size-8 rounded-full bg-accent flex items-center justify-center shrink-0">
                  <Sparkles className="size-4 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm mb-2">Vision</div>
                  {executingTool ? (
                    <ToolExecutionIndicator toolName={executingTool} />
                  ) : (
                    <TypingIndicator />
                  )}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Attachments Preview */}
      {attachments.length > 0 && (
        <div className="px-4 py-2 border-t border-border shrink-0">
          <div className="space-y-1">
            {attachments.map((att, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs bg-accent/50 rounded px-2 py-1">
                {att.type === 'image' ? <Image className="size-3" /> : <Paperclip className="size-3" />}
                <span className="text-muted-foreground flex-1">{att.name}</span>
                <button
                  onClick={() => removeAttachment(idx)}
                  className="hover:text-destructive"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 border-t border-border shrink-0">
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileAttachment}
            accept=".txt,.js,.jsx,.ts,.tsx,.json,.css,.html,.md"
          />
          <input
            ref={imageInputRef}
            type="file"
            className="hidden"
            onChange={handleImageAttachment}
            accept="image/*"
          />
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="shrink-0"
          >
            <Paperclip className="size-4" />
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => imageInputRef.current?.click()}
            disabled={isLoading}
            className="shrink-0"
          >
            <Image className="size-4" />
          </Button>
          
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe what you want to build..."
            className="min-h-[44px] max-h-32 resize-none"
            disabled={isLoading}
          />
          
          <Button
            onClick={handleSend}
            disabled={isLoading || (!input.trim() && attachments.length === 0)}
            size="icon"
            className="shrink-0"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
