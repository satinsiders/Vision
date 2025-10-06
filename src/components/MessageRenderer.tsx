import { useState } from 'react';
import { 
  FileText, 
  Code, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Brain,
  ChevronDown,
  ChevronRight,
  Copy,
  Check
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';

interface MessageRendererProps {
  content: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  toolCallId?: string;
  toolName?: string;
}

interface ToolResult {
  success: boolean;
  result?: any;
  error?: string;
}

// Parse tool result from JSON
function parseToolResult(content: string): ToolResult | null {
  try {
    const parsed = JSON.parse(content);
    if (typeof parsed === 'object' && ('success' in parsed || 'result' in parsed || 'error' in parsed)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

// Component for rendering file content
function FileContentCard({ path, content, lineCount }: { path: string; content: string; lineCount?: number }) {
  const [isCopied, setIsCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const lines = content.split('\n');
  const shouldCollapse = lines.length > 20;

  return (
    <div className="my-3 rounded-lg border border-border bg-muted/30 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-vision-accent" />
          <span className="text-sm font-mono">{path}</span>
          {lineCount && (
            <Badge variant="secondary" className="text-xs">
              {lineCount} lines
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-7 px-2"
        >
          {isCopied ? (
            <Check className="h-3.5 w-3.5 text-green-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
      
      {shouldCollapse ? (
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <div className="p-3">
            <pre className="text-xs font-mono overflow-x-auto">
              <code>{lines.slice(0, 10).join('\n')}</code>
            </pre>
          </div>
          <CollapsibleTrigger className="w-full border-t border-border hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-center gap-2 px-3 py-2 text-sm text-muted-foreground">
              {isExpanded ? (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronRight className="h-4 w-4" />
                  Show {lines.length - 10} more lines
                </>
              )}
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3">
              <pre className="text-xs font-mono overflow-x-auto">
                <code>{lines.slice(10).join('\n')}</code>
              </pre>
            </div>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <div className="p-3">
          <pre className="text-xs font-mono overflow-x-auto max-h-80">
            <code>{content}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

// Component for rendering tool results
function ToolResultCard({ result, toolName }: { result: ToolResult; toolName?: string }) {
  if (result.success) {
    const resultStr = typeof result.result === 'string' ? result.result : JSON.stringify(result.result, null, 2);
    
    // Check if result looks like file content
    if (toolName === 'view_file' || toolName === 'view_tool') {
      return <FileContentCard path={toolName} content={resultStr} />;
    }

    // Write/Edit/Delete operations - show minimal success indicator
    if (toolName === 'write_file' || toolName === 'write_tool' || 
        toolName === 'edit_file' || toolName === 'edit_tool' ||
        toolName === 'delete_file' || toolName === 'delete_tool') {
      return (
        <div className="my-2 flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{resultStr}</span>
        </div>
      );
    }

    // Check if result is a directory listing
    if (resultStr.startsWith('Directory contents:')) {
      const files = resultStr.split('\n').slice(1);
      return (
        <div className="my-3 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="h-4 w-4 text-vision-accent" />
            <span className="text-sm font-medium">Directory Contents</span>
            <Badge variant="secondary" className="text-xs">
              {files.length} items
            </Badge>
          </div>
          <div className="space-y-1">
            {files.map((file, i) => (
              <div key={i} className="text-xs font-mono text-muted-foreground">
                {file}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Search results
    if (resultStr.includes('match(es)') || resultStr.includes('No matches found')) {
      return (
        <div className="my-3 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Search className="h-4 w-4 text-vision-accent" />
            <span className="text-sm font-medium">Search Results</span>
          </div>
          <div className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
            {resultStr}
          </div>
        </div>
      );
    }

    // Generic success - minimal display
    return (
      <div className="my-2 flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>{resultStr || 'Success'}</span>
      </div>
    );
  } else {
    return (
      <div className="my-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3">
        <div className="flex items-center gap-2">
          <XCircle className="h-4 w-4 text-red-500" />
          <span className="text-sm text-red-500">Error</span>
        </div>
        {result.error && (
          <div className="mt-2 text-xs text-red-400">
            {result.error}
          </div>
        )}
      </div>
    );
  }
}

// Component for rendering thinking/reasoning
function ThinkingCard({ content }: { content: string }) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Extract the actual thought from "Reasoning: <thought>"
  const thought = content.startsWith('Reasoning: ') 
    ? content.slice('Reasoning: '.length) 
    : content;

  const shouldCollapse = thought.length > 200;
  const preview = thought.slice(0, 200);

  return (
    <div className="my-3 rounded-lg border border-amber-500/20 bg-amber-500/10">
      <Collapsible open={isExpanded || !shouldCollapse} onOpenChange={setIsExpanded}>
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-medium text-amber-500">AI Thinking</span>
          </div>
          <div className="text-sm text-muted-foreground">
            {shouldCollapse && !isExpanded ? preview + '...' : thought}
          </div>
        </div>
        {shouldCollapse && (
          <CollapsibleTrigger className="w-full border-t border-amber-500/20 hover:bg-amber-500/5 transition-colors">
            <div className="flex items-center justify-center gap-2 px-3 py-2 text-sm text-amber-500">
              {isExpanded ? (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronRight className="h-4 w-4" />
                  Read more
                </>
              )}
            </div>
          </CollapsibleTrigger>
        )}
      </Collapsible>
    </div>
  );
}

// Render inline code
function renderInlineCode(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const inlineCodeRegex = /`([^`]+)`/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = inlineCodeRegex.exec(text)) !== null) {
    // Add text before code
    if (match.index > lastIndex) {
      parts.push(
        <span key={`text-${key++}`}>
          {text.slice(lastIndex, match.index)}
        </span>
      );
    }

    // Add inline code
    parts.push(
      <code key={`code-${key++}`} className="px-1.5 py-0.5 rounded bg-muted text-foreground text-sm font-mono">
        {match[1]}
      </code>
    );

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(
      <span key={`text-${key++}`}>
        {text.slice(lastIndex)}
      </span>
    );
  }

  return parts.length > 0 ? parts : [<span key="text-0">{text}</span>];
}

// Parse and render markdown-style code blocks
function renderCodeBlocks(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    // Add text before code block (with inline code support)
    if (match.index > lastIndex) {
      const textContent = text.slice(lastIndex, match.index);
      parts.push(
        <span key={`text-${key++}`}>
          {renderInlineCode(textContent)}
        </span>
      );
    }

    // Add code block
    const language = match[1] || 'text';
    const code = match[2];
    parts.push(
      <div key={`code-${key++}`} className="my-3 rounded-lg border border-border bg-muted/30 overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border">
          <div className="flex items-center gap-2">
            <Code className="h-4 w-4 text-vision-accent" />
            <span className="text-xs text-muted-foreground">{language}</span>
          </div>
        </div>
        <pre className="p-3 text-xs font-mono overflow-x-auto">
          <code>{code}</code>
        </pre>
      </div>
    );

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text (with inline code support)
  if (lastIndex < text.length) {
    const textContent = text.slice(lastIndex);
    parts.push(
      <span key={`text-${key++}`}>
        {renderInlineCode(textContent)}
      </span>
    );
  }

  return parts.length > 0 ? parts : [<span key="text-0">{text}</span>];
}

export function MessageRenderer({ content, role, toolCallId, toolName }: MessageRendererProps) {
  // Don't render empty messages
  if (!content || content.trim() === '') {
    return null;
  }

  // Handle tool messages
  if (role === 'tool') {
    const toolResult = parseToolResult(content);
    
    if (toolResult) {
      // Check for thinking tool - hide it (shown in reasoning panel)
      if (toolName === 'think') {
        return null;
      }
      
      // Regular tool result
      return <ToolResultCard result={toolResult} toolName={toolName} />;
    }
    
    // Fallback for unparseable tool results - hide them
    return null;
  }

  // Handle system messages
  if (role === 'system') {
    return null; // Don't show system messages to users
  }

  // Handle regular messages with code blocks
  const rendered = renderCodeBlocks(content);

  return (
    <div className="prose prose-sm max-w-none dark:prose-invert">
      {rendered}
    </div>
  );
}
