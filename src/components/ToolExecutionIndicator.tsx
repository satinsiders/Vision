import { Loader2, Wrench } from 'lucide-react';

interface ToolExecutionIndicatorProps {
  toolName: string;
}

export function ToolExecutionIndicator({ toolName }: ToolExecutionIndicatorProps) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground my-2">
      <Loader2 className="h-4 w-4 animate-spin text-vision-accent" />
      <Wrench className="h-3.5 w-3.5 text-vision-accent" />
      <span>
        Executing: <code className="text-xs font-mono text-vision-accent">{toolName}()</code>
      </span>
    </div>
  );
}
