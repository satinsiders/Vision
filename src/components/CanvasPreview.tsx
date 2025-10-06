import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Monitor, Smartphone, Code, Play, RefreshCw, Terminal } from 'lucide-react';
import { CodeEditor } from './CodeEditor';
import { LivePreview, ConsoleLog } from './LivePreview';
import { ConsolePanel } from './ConsolePanel';
import { useState, useCallback, useEffect } from 'react';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from './ui/resizable';

interface CanvasPreviewProps {
  selectedFile: string | null;
  files: Record<string, string>;
}

export function CanvasPreview({ selectedFile, files }: CanvasPreviewProps) {
  const [activeTab, setActiveTab] = useState('preview');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [refreshKey, setRefreshKey] = useState(0);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLog[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [lastFilesHash, setLastFilesHash] = useState('');
  
  const displayFilename = selectedFile || 'App.tsx';
  
  // Try to find file with or without leading slash
  const getFileContent = (filename: string): string => {
    // Try exact match first
    if (files[filename]) {
      return files[filename];
    }
    // Try with leading slash
    if (files['/' + filename]) {
      return files['/' + filename];
    }
    // Try without leading slash
    const withoutSlash = filename.startsWith('/') ? filename.slice(1) : filename;
    if (files[withoutSlash]) {
      return files[withoutSlash];
    }
    return '// File not found';
  };
  
  const fileContent = getFileContent(displayFilename);

  // Auto-refresh when files change (debounced)
  const filesHash = JSON.stringify(files);
  useEffect(() => {
    if (lastFilesHash && filesHash !== lastFilesHash) {
      const timeout = setTimeout(() => {
        setRefreshKey(prev => prev + 1);
      }, 500); // Debounce for 500ms
      return () => clearTimeout(timeout);
    }
    setLastFilesHash(filesHash);
  }, [filesHash, lastFilesHash]);

  const handleConsoleLog = useCallback((log: ConsoleLog) => {
    if (log.type === 'clear') {
      setConsoleLogs([]);
    } else {
      setConsoleLogs(prev => [...prev, log]);
      // Auto-show console on errors
      if (log.type === 'error') {
        setShowConsole(true);
      }
    }
  }, []);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    setConsoleLogs([]);
  };

  const handleClearConsole = () => {
    setConsoleLogs([]);
  };

  return (
    <div className="h-full flex flex-col bg-muted/30">
      <div className="px-4 py-2 border-b border-border bg-background flex items-center justify-between shrink-0">
        <Tabs defaultValue="preview" className="w-auto" onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="preview" className="text-xs">
              <Play className="size-3 mr-1" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="text-xs">
              <Code className="size-3 mr-1" />
              Code
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          {activeTab === 'preview' && (
            <>
              <div className="flex items-center gap-1 bg-muted rounded p-1">
                <Button
                  variant={viewport === 'desktop' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setViewport('desktop')}
                >
                  <Monitor className="size-4" />
                </Button>
                <Button
                  variant={viewport === 'mobile' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setViewport('mobile')}
                >
                  <Smartphone className="size-4" />
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
              >
                <RefreshCw className="size-4" />
              </Button>
              <Button
                variant={showConsole ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setShowConsole(!showConsole)}
              >
                <Terminal className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === 'preview' ? (
          showConsole ? (
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel defaultSize={70} minSize={30}>
                <LivePreview
                  files={files}
                  viewport={viewport}
                  onConsoleLog={handleConsoleLog}
                  refreshKey={refreshKey}
                />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel defaultSize={30} minSize={20}>
                <ConsolePanel logs={consoleLogs} onClear={handleClearConsole} />
              </ResizablePanel>
            </ResizablePanelGroup>
          ) : (
            <LivePreview
              files={files}
              viewport={viewport}
              onConsoleLog={handleConsoleLog}
              refreshKey={refreshKey}
            />
          )
        ) : (
          <CodeEditor code={fileContent} filename={displayFilename} />
        )}
      </div>
    </div>
  );
}
