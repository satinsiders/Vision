import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface LivePreviewProps {
  files: Record<string, string>;
  viewport: 'desktop' | 'mobile';
  onConsoleLog: (log: ConsoleLog) => void;
  refreshKey: number;
}

export interface ConsoleLog {
  type: 'log' | 'error' | 'warn' | 'info' | 'debug' | 'table' | 'clear';
  args: any[];
  timestamp: number;
}

export function LivePreview({ files, viewport, onConsoleLog, refreshKey }: LivePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    setError(null);

    try {
      const appCode = files['App.tsx'] || 'export default function App() { return <div>No App.tsx found</div>; }';
      
      // Transform TSX to JSX (basic transformation)
      let jsCode = appCode
        .replace(/interface\s+\w+\s*{[^}]*}/g, '') // Remove interfaces
        .replace(/:\s*\w+(\[\])?(?=[,)\s])/g, '') // Remove type annotations
        .replace(/as\s+\w+/g, '') // Remove type assertions
        .replace(/import.*from.*;/g, ''); // Remove imports for now

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    * { box-sizing: border-box; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script>
    // Intercept all console methods
    const originalConsole = {
      log: console.log,
      error: console.error,
      warn: console.warn,
      info: console.info,
      debug: console.debug,
      table: console.table,
      clear: console.clear,
      dir: console.dir,
      dirxml: console.dirxml,
      trace: console.trace,
      group: console.group,
      groupCollapsed: console.groupCollapsed,
      groupEnd: console.groupEnd,
      count: console.count,
      countReset: console.countReset,
      time: console.time,
      timeEnd: console.timeEnd,
      timeLog: console.timeLog,
      assert: console.assert
    };

    function serializeArgs(args) {
      return Array.from(args).map(arg => {
        if (arg === null) return { type: 'null', value: 'null' };
        if (arg === undefined) return { type: 'undefined', value: 'undefined' };
        if (typeof arg === 'function') return { type: 'function', value: arg.toString() };
        if (typeof arg === 'symbol') return { type: 'symbol', value: arg.toString() };
        if (arg instanceof Error) return { type: 'error', value: arg.message, stack: arg.stack };
        if (typeof arg === 'object') {
          try {
            return { type: 'object', value: JSON.stringify(arg, null, 2) };
          } catch (e) {
            return { type: 'object', value: '[Circular or Non-Serializable]' };
          }
        }
        return { type: typeof arg, value: String(arg) };
      });
    }

    ['log', 'error', 'warn', 'info', 'debug', 'table'].forEach(method => {
      console[method] = function(...args) {
        originalConsole[method].apply(console, args);
        window.parent.postMessage({
          type: 'console',
          method: method,
          args: serializeArgs(args),
          timestamp: Date.now()
        }, '*');
      };
    });

    console.clear = function() {
      originalConsole.clear();
      window.parent.postMessage({
        type: 'console',
        method: 'clear',
        args: [],
        timestamp: Date.now()
      }, '*');
    };

    // Error handler
    window.onerror = function(message, source, lineno, colno, error) {
      console.error('Runtime Error:', message, error);
      return false;
    };

    window.onunhandledrejection = function(event) {
      console.error('Unhandled Promise Rejection:', event.reason);
    };
  </script>
  <script type="text/babel">
    const { useState, useEffect, useRef, useMemo, useCallback, createContext, useContext } = React;

    ${jsCode}

    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(<App />);
  </script>
</body>
</html>`;

      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      iframe.src = url;

      return () => {
        URL.revokeObjectURL(url);
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to render preview');
    }
  }, [files, refreshKey]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'console') {
        onConsoleLog({
          type: event.data.method,
          args: event.data.args,
          timestamp: event.data.timestamp,
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onConsoleLog]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-destructive/10 text-destructive">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex items-center justify-center bg-muted/30">
      <div 
        className={`bg-white transition-all duration-300 ${
          viewport === 'mobile' 
            ? 'w-[375px] h-[667px]' 
            : 'w-full h-full'
        }`}
        style={{
          boxShadow: viewport === 'mobile' ? '0 0 0 8px #000, 0 0 0 9px #333' : 'none',
          borderRadius: viewport === 'mobile' ? '36px' : '0',
          overflow: 'hidden',
        }}
      >
        <iframe
          ref={iframeRef}
          className="w-full h-full border-0"
          title="Live Preview"
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
        />
      </div>
    </div>
  );
}
