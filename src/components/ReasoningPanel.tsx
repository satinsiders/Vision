import { useState } from 'react';
import { Brain, ChevronDown, ChevronRight, Code, FileText, Search, Trash2, Image as ImageIcon, Wrench } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';

export interface ReasoningStep {
  id: string;
  timestamp: number;
  type: 'classification' | 'tool_call' | 'thinking' | 'decision' | 'error';
  title: string;
  content: string;
  metadata?: Record<string, any>;
}

interface ReasoningPanelProps {
  steps: ReasoningStep[];
  onClear?: () => void;
}

const getToolIcon = (toolName: string) => {
  switch (toolName) {
    case 'view_file':
      return <FileText className="h-3 w-3" />;
    case 'write_file':
    case 'edit_file':
      return <Code className="h-3 w-3" />;
    case 'delete_file':
      return <Trash2 className="h-3 w-3" />;
    case 'search_files':
      return <Search className="h-3 w-3" />;
    case 'search_images':
      return <ImageIcon className="h-3 w-3" />;
    case 'think':
      return <Brain className="h-3 w-3" />;
    default:
      return <Wrench className="h-3 w-3" />;
  }
};

const getStepColor = (type: ReasoningStep['type']) => {
  switch (type) {
    case 'classification':
      return 'bg-blue-500/10 border-blue-500/20 text-blue-500';
    case 'tool_call':
      return 'bg-violet-500/10 border-violet-500/20 text-violet-500';
    case 'thinking':
      return 'bg-amber-500/10 border-amber-500/20 text-amber-500';
    case 'decision':
      return 'bg-green-500/10 border-green-500/20 text-green-500';
    case 'error':
      return 'bg-red-500/10 border-red-500/20 text-red-500';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

const formatTimestamp = (timestamp: number) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit',
    hour12: false 
  });
};

export function ReasoningPanel({ steps, onClear }: ReasoningPanelProps) {
  // Auto-expand thinking steps by default
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(() => {
    const thinkingSteps = new Set<string>();
    steps.forEach(step => {
      if (step.type === 'thinking' || step.type === 'classification') {
        thinkingSteps.add(step.id);
      }
    });
    return thinkingSteps;
  });

  const toggleStep = (id: string) => {
    setExpandedSteps(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (steps.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="rounded-full bg-muted p-4">
          <Brain className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h3 className="font-medium">No Reasoning Yet</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            The AI's chain-of-thought reasoning will appear here as it thinks through your request
          </p>
        </div>
      </div>
    );
  }

  // Separate thinking/reasoning from tool calls
  const thinkingSteps = steps.filter(s => s.type === 'thinking' || s.type === 'classification' || s.type === 'decision');
  const actionSteps = steps.filter(s => s.type === 'tool_call' || s.type === 'error');

  const renderStep = (step: ReasoningStep, index: number, isLast: boolean) => {
    const isExpanded = expandedSteps.has(step.id);
    
    return (
      <Collapsible
        key={step.id}
        open={isExpanded}
        onOpenChange={() => toggleStep(step.id)}
      >
        <div
          className={`rounded-md border transition-all ${
            getStepColor(step.type)
          } ${isLast ? 'ring-2 ring-vision-accent/20' : ''}`}
        >
          <CollapsibleTrigger className="w-full">
            <div className="flex items-start gap-2 p-2 hover:bg-accent/50 transition-colors rounded-t-md">
              <div className="flex-shrink-0 mt-0.5">
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  {step.type === 'tool_call' && step.metadata?.toolName && (
                    <div className="flex-shrink-0">
                      {getToolIcon(step.metadata.toolName)}
                    </div>
                  )}
                  {step.type === 'thinking' && (
                    <div className="flex-shrink-0">
                      <Brain className="h-3 w-3" />
                    </div>
                  )}
                  <span className="text-sm font-medium truncate">
                    {step.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs opacity-70">
                  <span>{formatTimestamp(step.timestamp)}</span>
                  {step.metadata?.duration && (
                    <>
                      <span>•</span>
                      <span>{step.metadata.duration}ms</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <div className="px-2 pb-2 pt-1 space-y-2">
              <div className="text-xs font-mono bg-background/50 rounded p-2 border border-border/50 whitespace-pre-wrap">
                {step.content}
              </div>
              
              {step.metadata && Object.keys(step.metadata).length > 0 && (
                <div className="space-y-1">
                  {Object.entries(step.metadata)
                    .filter(([key]) => !['toolName', 'duration'].includes(key))
                    .map(([key, value]) => (
                      <div key={key} className="flex gap-2 text-xs">
                        <span className="text-muted-foreground font-medium min-w-[80px]">
                          {key}:
                        </span>
                        <span className="font-mono break-all">
                          {typeof value === 'object' 
                            ? JSON.stringify(value, null, 2) 
                            : String(value)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    );
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-vision-accent" />
          <span className="font-medium">AI Reasoning</span>
          <Badge variant="secondary" className="text-xs">
            {thinkingSteps.length}
          </Badge>
        </div>
        {onClear && steps.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {/* Thinking & Reasoning Section */}
          {thinkingSteps.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground px-1">
                Chain of Thought
              </div>
              {thinkingSteps.map((step, index) =>
                renderStep(step, index, index === thinkingSteps.length - 1)
              )}
            </div>
          )}

          {/* Actions Section (Collapsed by default) */}
          {actionSteps.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground px-1">
                Tool Executions ({actionSteps.length})
              </div>
              <details className="group">
                <summary className="cursor-pointer text-xs text-vision-accent hover:text-vision-accent-hover flex items-center gap-1 px-1">
                  <ChevronRight className="h-3 w-3 group-open:rotate-90 transition-transform" />
                  Show tool calls
                </summary>
                <div className="mt-2 space-y-2">
                  {actionSteps.map((step, index) =>
                    renderStep(step, index, index === actionSteps.length - 1)
                  )}
                </div>
              </details>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
