import { Terminal, Trash2, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { ConsoleLog } from './LivePreview';
import { useEffect, useRef } from 'react';

interface ConsolePanelProps {
  logs: ConsoleLog[];
  onClear: () => void;
}

export function ConsolePanel({ logs, onClear }: ConsolePanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [logs]);

  const renderValue = (arg: any) => {
    if (!arg) return 'undefined';
    
    const { type, value } = arg;
    
    switch (type) {
      case 'string':
        return <span className="text-green-600 dark:text-green-400">"{value}"</span>;
      case 'number':
        return <span className="text-blue-600 dark:text-blue-400">{value}</span>;
      case 'boolean':
        return <span className="text-purple-600 dark:text-purple-400">{value}</span>;
      case 'null':
        return <span className="text-gray-500 dark:text-gray-400">null</span>;
      case 'undefined':
        return <span className="text-gray-500 dark:text-gray-400">undefined</span>;
      case 'function':
        return <span className="text-blue-600 dark:text-blue-400">[Function]</span>;
      case 'symbol':
        return <span className="text-orange-600 dark:text-orange-400">{value}</span>;
      case 'error':
        return (
          <div className="text-red-600 dark:text-red-400">
            <div>{value}</div>
            {arg.stack && <pre className="text-xs mt-1 opacity-70">{arg.stack}</pre>}
          </div>
        );
      case 'object':
        return (
          <pre className="text-xs text-foreground/90 whitespace-pre-wrap">
            {value}
          </pre>
        );
      default:
        return String(value);
    }
  };

  const getLogStyle = (type: ConsoleLog['type']) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 text-red-900 dark:text-red-200';
      case 'warn':
        return 'bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 text-yellow-900 dark:text-yellow-200';
      case 'info':
        return 'bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500 text-blue-900 dark:text-blue-200';
      case 'debug':
        return 'bg-purple-50 dark:bg-purple-950/20 border-l-4 border-purple-500 text-purple-900 dark:text-purple-200';
      default:
        return 'border-l-4 border-transparent hover:bg-accent/50';
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-3 py-2 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="size-4" />
          <span className="text-sm font-medium">Console</span>
          <span className="text-xs text-muted-foreground">({logs.length})</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-7"
        >
          <Trash2 className="size-3" />
        </Button>
      </div>

      <ScrollArea ref={scrollAreaRef} className="flex-1 h-0">
        <div className="p-2">
          {logs.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
              Console output will appear here
            </div>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((log, index) => (
                <div
                  key={index}
                  className={`px-3 py-2 text-sm font-mono ${getLogStyle(log.type)}`}
                >
                  <div className="flex items-start gap-2">
                    <ChevronRight className="size-3 mt-0.5 shrink-0 opacity-50" />
                    <div className="flex-1 space-y-1">
                      {log.args.map((arg, i) => (
                        <div key={i}>{renderValue(arg)}</div>
                      ))}
                      <div className="text-xs opacity-50 mt-1">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
