import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Wrench, Eye, Pencil, Trash2, Search, Lightbulb, Database, ImageIcon, FileText } from 'lucide-react';
import { AVAILABLE_TOOLS } from '../lib/aiTools';

const TOOL_ICONS: Record<string, any> = {
  view_tool: Eye,
  write_tool: FileText,
  edit_tool: Pencil,
  delete_tool: Trash2,
  file_search: Search,
  think: Lightbulb,
  supabase_connect: Database,
  unsplash_tool: ImageIcon
};

export function ToolsPanel() {
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Wrench className="size-4" />
          <span className="font-medium text-sm">Available AI Tools</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Tools the AI assistant can use to build your application
        </p>
      </div>

      <ScrollArea className="flex-1 h-0">
        <div className="p-4 space-y-3 pr-4">
          {AVAILABLE_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.name] || Wrench;
            const paramCount = tool.parameters.required.length;
            const optionalCount = Object.keys(tool.parameters.properties).length - paramCount;

            return (
              <Card key={tool.name} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-sm">{tool.name}</span>
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {paramCount} param{paramCount !== 1 ? 's' : ''}
                        {optionalCount > 0 && ` + ${optionalCount} optional`}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {tool.description}
                    </p>
                    <div className="space-y-1">
                      {tool.parameters.required.map((param) => (
                        <div key={param} className="flex items-start gap-2 text-xs">
                          <code className="bg-muted px-1.5 py-0.5 rounded text-[10px] shrink-0">
                            {param}
                          </code>
                          <span className="text-muted-foreground break-words">
                            {tool.parameters.properties[param]?.description || 'No description'}
                          </span>
                        </div>
                      ))}
                      {Object.entries(tool.parameters.properties).map(([key, value]) => {
                        if (tool.parameters.required.includes(key)) return null;
                        return (
                          <div key={key} className="flex items-start gap-2 text-xs opacity-60">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-[10px] shrink-0">
                              {key}?
                            </code>
                            <span className="text-muted-foreground break-words">
                              {(value as any)?.description || 'No description'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </ScrollArea>

      <div className="px-4 py-3 border-t border-border">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{AVAILABLE_TOOLS.length} tools available</span>
          <span>Full AI development toolkit</span>
        </div>
      </div>
    </div>
  );
}
