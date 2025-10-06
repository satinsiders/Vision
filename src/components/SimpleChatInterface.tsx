import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Trash2, Loader2, StopCircle, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Badge } from './ui/badge';
import { SimpleChatEngine, ChatMessage } from '../lib/simpleChatEngine';
import { SimpleToolExecutor } from '../lib/simpleToolExecutor';
import { ReasoningStep } from './ReasoningPanel';
import { toast } from 'sonner@2.0.3';

interface SimpleChatInterfaceProps {
  apiKey: string | null;
  onRequestApiKey: () => void;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  files: Record<string, string>;
  onFilesChange: (files: Record<string, string>) => void;
  onAddReasoningStep?: (step: ReasoningStep) => void;
}

// Available models with their capabilities
const MODELS = [
  { id: 'gpt-5-codex', name: '🚀 GPT-5 Codex', hasTools: true, hasReasoning: true, speed: 'Fast', description: 'Best for coding - reasoning + tools' },
  { id: 'gpt-5-mini', name: 'GPT-5 Mini', hasTools: true, hasReasoning: true, speed: 'Medium', description: 'Balanced GPT-5 with tools' },
  { id: 'gpt-5-nano', name: 'GPT-5 Nano', hasTools: true, hasReasoning: true, speed: 'Fast', description: 'Fastest GPT-5 with tools' },
  { id: 'gpt-4o', name: 'GPT-4o', hasTools: true, hasReasoning: false, speed: 'Fast', description: 'Fast general model' },
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', hasTools: true, hasReasoning: false, speed: 'Fastest', description: 'Quick & efficient' },
] as const;

export function SimpleChatInterface({
  apiKey,
  onRequestApiKey,
  messages,
  onMessagesChange,
  files,
  onFilesChange,
  onAddReasoningStep
}: SimpleChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [streamingReasoning, setStreamingReasoning] = useState('');
  const [executingTool, setExecutingTool] = useState<string | null>(null);
  const [currentActivity, setCurrentActivity] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState('gpt-5-codex');
  const [apiEndpointUsed, setApiEndpointUsed] = useState<'responses' | 'chat-completions' | null>(null);
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SimpleChatEngine | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Get current model info
  const currentModel = MODELS.find(m => m.id === selectedModel) || MODELS[1];

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [messages, streamingContent]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    if (!apiKey) {
      toast.error('Please set your OpenAI API key');
      onRequestApiKey();
      return;
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim()
    };

    // Add user message
    const newMessages = [...messages, userMessage];
    onMessagesChange(newMessages);
    setInput('');
    setIsLoading(true);
    setStreamingContent('');
    setStreamingReasoning('');
    setCurrentActivity('Thinking...');

    // Create abort controller
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // Add initial reasoning step
    if (onAddReasoningStep) {
      onAddReasoningStep({
        id: `step-${Date.now()}`,
        timestamp: Date.now(),
        type: 'classification',
        title: 'Processing Request',
        content: `Analyzing: "${input.trim().substring(0, 100)}${input.length > 100 ? '...' : ''}"`
      });
    }

    try {
      // Create chat engine
      const engine = new SimpleChatEngine({
        apiKey,
        model: selectedModel,
        onChunk: (chunk) => {
          setStreamingContent(prev => prev + chunk);
          setCurrentActivity('Generating response...');
        },
        onToolExecution: (toolName) => {
          setExecutingTool(toolName);
          setCurrentActivity(`Using ${toolName}...`);
          setTimeout(() => setExecutingTool(null), 500);
        },
        onReasoningChunk: (reasoning) => {
          // Stream reasoning tokens from o1 models
          setStreamingReasoning(prev => prev + reasoning);
          setCurrentActivity('Reasoning...');
        },
        onReasoningComplete: (reasoning) => {
          // Add full reasoning to reasoning panel
          if (onAddReasoningStep) {
            const modelName = selectedModel === 'gpt-5-codex' ? '🚀 GPT-5 Codex' : currentModel.name;
            onAddReasoningStep({
              id: `reasoning-${Date.now()}`,
              timestamp: Date.now(),
              type: 'thinking',
              title: `${modelName} Reasoning`,
              content: reasoning
            });
          }
          setStreamingReasoning('');
        },
        onApiEndpointUsed: (endpoint) => {
          // Track which API endpoint was successfully used
          setApiEndpointUsed(endpoint);
          console.log('[Chat] Using API endpoint:', endpoint);
        }
      });
      engineRef.current = engine;

      // Create tool executor with reasoning tracking
      const toolExecutor = new SimpleToolExecutor(
        () => files,
        onFilesChange
      );

      // Execute chat with reasoning tracking
      const responseMessages = await engine.chat(
        newMessages,
        async (name, args) => {
          // Add reasoning step for tool execution
          if (onAddReasoningStep) {
            const toolTitle = name === 'think' ? 'Thinking' : `Tool: ${name}`;
            const toolContent = name === 'think' 
              ? args.thought 
              : `Executing ${name} with: ${JSON.stringify(args, null, 2).substring(0, 200)}`;
            
            onAddReasoningStep({
              id: `tool-${Date.now()}-${Math.random()}`,
              timestamp: Date.now(),
              type: name === 'think' ? 'thinking' : 'tool_call',
              title: toolTitle,
              content: toolContent,
              metadata: { toolName: name, args }
            });
          }

          // Execute the tool
          const result = await toolExecutor.execute(name, args);
          
          // Add result to reasoning if it's a significant action
          if (onAddReasoningStep && name !== 'think' && name !== 'view_file') {
            const resultData = JSON.parse(result);
            if (resultData.success) {
              onAddReasoningStep({
                id: `result-${Date.now()}-${Math.random()}`,
                timestamp: Date.now(),
                type: 'decision',
                title: `✓ ${name} completed`,
                content: resultData.result || 'Success'
              });
            }
          }

          return result;
        },
        abortController.signal
      );

      // Update messages with response
      onMessagesChange([...newMessages, ...responseMessages]);
      setStreamingContent('');
      setCurrentActivity('');

      // Add completion step
      if (onAddReasoningStep) {
        onAddReasoningStep({
          id: `complete-${Date.now()}`,
          timestamp: Date.now(),
          type: 'decision',
          title: 'Response Complete',
          content: 'Successfully generated and delivered response'
        });
      }
    } catch (error) {
      console.error('[Chat] Error:', error);
      
      // Check if it was aborted
      if (error instanceof Error && error.name === 'AbortError') {
        toast.info('Generation stopped');
        if (onAddReasoningStep) {
          onAddReasoningStep({
            id: `abort-${Date.now()}`,
            timestamp: Date.now(),
            type: 'error',
            title: 'Generation Stopped',
            content: 'User stopped the generation'
          });
        }
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to send message');
        if (onAddReasoningStep) {
          onAddReasoningStep({
            id: `error-${Date.now()}`,
            timestamp: Date.now(),
            type: 'error',
            title: 'Error',
            content: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }
    } finally {
      setIsLoading(false);
      setExecutingTool(null);
      setCurrentActivity('');
      engineRef.current = null;
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setCurrentActivity('Stopping...');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isLoading) {
        handleStop();
      } else {
        handleSend();
      }
    } else if (e.key === 'Escape' && isLoading) {
      e.preventDefault();
      handleStop();
    }
  };

  const handleClear = () => {
    if (confirm('Clear all chat history?')) {
      onMessagesChange([]);
      toast.success('Chat cleared');
    }
  };

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="size-5 bg-primary rounded flex items-center justify-center">
            <Sparkles className="size-3 text-primary-foreground" />
          </div>
          <span className="text-sm">AI Assistant</span>
          
          {/* Model Selector */}
          <Select value={selectedModel} onValueChange={setSelectedModel} disabled={isLoading}>
            <SelectTrigger className="h-7 w-[170px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODELS.map((model) => (
                <SelectItem key={model.id} value={model.id} className="text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span>{model.name}</span>
                    <span className="text-[10px] text-muted-foreground">{model.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Model info badges */}
          {currentModel.hasReasoning && currentModel.hasTools && (
            <Badge variant="default" className="text-[10px] px-1.5 py-0 h-5 bg-vision-accent">
              🧠+🔧 Full Power
            </Badge>
          )}
          {currentModel.hasReasoning && !currentModel.hasTools && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
              🧠 Reasoning
            </Badge>
          )}
          {!currentModel.hasTools && (
            <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-5">
              ⚠️ No Tools
            </Badge>
          )}
          {/* API Endpoint indicator (dev/debug) */}
          {apiEndpointUsed && selectedModel.includes('gpt-5') && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5" title={`Using ${apiEndpointUsed === 'responses' ? 'Responses API' : 'Chat Completions API (fallback)'}`}>
              {apiEndpointUsed === 'responses' ? '🔗 Responses' : '🔗 Fallback'}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={isLoading}
              className="h-7"
            >
              <Trash2 className="size-3 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 overflow-hidden">
        <div className="p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-8 space-y-3">
              <div className="size-12 mx-auto mb-3 rounded-xl bg-gradient-to-br from-vision-accent to-purple-500 flex items-center justify-center">
                <Sparkles className="size-6 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="text-foreground">🚀 GPT-5 Codex Ready</h3>
                <p className="text-sm">AI that thinks out loud, then builds your code</p>
              </div>
              <div className="text-xs space-y-1 max-w-xs mx-auto">
                <p className="text-muted-foreground/70">Try: "Build a todo app" or "Create a login form"</p>
                <p className="text-amber-600 dark:text-amber-400">💡 Watch the reasoning, then see it execute</p>
              </div>
            </div>
          )}

          {messages.map((message, idx) => (
            <div key={idx}>
              {message.role === 'user' && (
                <div className="flex gap-3">
                  <div className="size-6 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <span className="text-xs">U</span>
                  </div>
                  <div className="flex-1 pt-0.5">
                    <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                  </div>
                </div>
              )}

              {message.role === 'assistant' && (
                <div className="space-y-2">
                  {/* Show reasoning if present (from o1 models) */}
                  {message.reasoning_content && (
                    <div className="flex gap-3">
                      <div className="size-6 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                        <span className="text-xs">🧠</span>
                      </div>
                      <div className="flex-1 pt-0.5">
                        <div className="text-xs text-amber-600 dark:text-amber-400 mb-1">
                          Model Reasoning
                        </div>
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap bg-amber-500/5 border border-amber-500/10 rounded-lg p-2">
                          {message.reasoning_content}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Show assistant response */}
                  <div className="flex gap-3">
                    <div className="size-6 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <Sparkles className="size-3 text-primary-foreground" />
                    </div>
                    <div className="flex-1 pt-0.5">
                      {message.content && (
                        <div className="text-sm whitespace-pre-wrap prose prose-sm max-w-none">
                          {message.content}
                        </div>
                      )}
                      {message.tool_calls && message.tool_calls.length > 0 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          🔧 Using {message.tool_calls.length} tool(s)...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {message.role === 'tool' && (
                <div className="ml-9 text-xs text-muted-foreground">
                  ✓ {message.name}
                </div>
              )}
            </div>
          ))}

          {/* Streaming reasoning (o1/GPT-5 models) */}
          {isLoading && streamingReasoning && (
            <div className="flex gap-3 mb-4">
              <div className="size-6 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                <span className="text-xs">🧠</span>
              </div>
              <div className="flex-1 pt-0.5">
                <div className="text-xs text-amber-600 dark:text-amber-400 mb-1 flex items-center gap-1">
                  {currentModel.id === 'gpt-5-codex' ? '🚀 GPT-5 Codex Reasoning' : 'GPT-5 Reasoning'}
                  {currentModel.id === 'gpt-5-codex' && (
                    <Badge variant="secondary" className="text-[9px] px-1 py-0">
                      + Tools
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground whitespace-pre-wrap bg-amber-500/5 border border-amber-500/10 rounded-lg p-2">
                  {streamingReasoning}
                  <span className="inline-block w-1 h-3 bg-amber-500 ml-1 animate-pulse" />
                </div>
              </div>
            </div>
          )}

          {/* Streaming response */}
          {isLoading && streamingContent && (
            <div className="flex gap-3">
              <div className="size-6 rounded-full bg-primary flex items-center justify-center shrink-0 animate-pulse">
                <Sparkles className="size-3 text-primary-foreground" />
              </div>
              <div className="flex-1 pt-0.5">
                <div className="text-sm whitespace-pre-wrap prose prose-sm max-w-none">
                  {streamingContent}
                  <span className="inline-block w-1 h-4 bg-primary ml-1 animate-pulse" />
                </div>
              </div>
            </div>
          )}

          {/* Loading indicator */}
          {isLoading && !streamingContent && !streamingReasoning && (
            <div className="flex gap-3">
              <div className="size-6 rounded-full bg-primary flex items-center justify-center shrink-0">
                <Sparkles className="size-3 text-primary-foreground" />
              </div>
              <div className="flex-1 pt-0.5">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  {currentActivity || (executingTool ? `Executing ${executingTool}...` : 'Thinking...')}
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t border-border shrink-0">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? "Generating... (Press Esc to stop)" : "Ask me to build something..."}
            className="min-h-[80px] resize-none"
            disabled={isLoading}
          />
          <Button
            onClick={isLoading ? handleStop : handleSend}
            disabled={!isLoading && !input.trim()}
            size="icon"
            className="shrink-0"
            variant={isLoading ? "destructive" : "default"}
            title={isLoading ? "Stop generation (Esc)" : "Send message (Enter)"}
          >
            {isLoading ? (
              <StopCircle className="size-4" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
        {/* Activity indicator */}
        {currentActivity && (
          <div className="flex items-center justify-between mt-2 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              <span>{currentActivity}</span>
            </div>
            <span className="text-muted-foreground/60">Press Esc to stop</span>
          </div>
        )}
      </div>
    </div>
  );
}
