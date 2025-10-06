import { Info } from 'lucide-react';
import { Badge } from './ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';

interface PromptStatsDisplayProps {
  promptSize: number;
  estimatedTokens: number;
  savingsPercent: number;
  selectedSections?: string[];
}

export function PromptStatsDisplay({
  promptSize,
  estimatedTokens,
  savingsPercent,
  selectedSections = [],
}: PromptStatsDisplayProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-1.5 text-xs">
            <Badge variant="secondary" className="gap-1 px-2 py-0.5">
              <span className="size-1.5 rounded-full bg-green-500 animate-pulse" />
              Smart Mode
            </Badge>
            {savingsPercent > 0 && (
              <span className="text-muted-foreground">
                {savingsPercent}% savings
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <div className="space-y-2">
            <div>
              <div className="font-medium mb-1">Smart Prompt Selection Active</div>
              <div className="text-xs text-muted-foreground">
                Using context-aware prompt loading to reduce token usage
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border">
              <div>
                <div className="text-muted-foreground">Prompt Size</div>
                <div className="font-medium">{Math.round(promptSize / 1024)} KB</div>
              </div>
              <div>
                <div className="text-muted-foreground">Est. Tokens</div>
                <div className="font-medium">~{estimatedTokens.toLocaleString()}</div>
              </div>
            </div>

            {selectedSections.length > 0 && (
              <div className="pt-2 border-t border-border">
                <div className="text-muted-foreground text-xs mb-1">Active Sections:</div>
                <div className="flex flex-wrap gap-1">
                  {selectedSections.map(section => (
                    <Badge key={section} variant="outline" className="text-xs">
                      {section}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-border text-xs text-muted-foreground">
              <Info className="size-3 inline mr-1" />
              Saves 50-70% on API costs compared to full prompt
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
