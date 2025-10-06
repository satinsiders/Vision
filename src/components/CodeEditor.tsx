interface CodeEditorProps {
  code: string;
  filename: string;
}

export function CodeEditor({ code, filename }: CodeEditorProps) {
  // Simple syntax highlighting for TypeScript/TSX
  const highlightCode = (code: string) => {
    const keywords = ['import', 'export', 'default', 'function', 'const', 'let', 'var', 'return', 'interface', 'type', 'from', 'as'];
    const types = ['string', 'number', 'boolean', 'void', 'any', 'unknown'];
    
    let highlighted = code;
    
    // Highlight imports
    highlighted = highlighted.replace(/(import|export|from)/g, '<span class="text-purple-500">$1</span>');
    
    // Highlight strings
    highlighted = highlighted.replace(/(['"`])(.*?)\1/g, '<span class="text-green-500">$1$2$1</span>');
    
    // Highlight keywords
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      highlighted = highlighted.replace(regex, '<span class="text-purple-500">$1</span>');
    });
    
    // Highlight types
    types.forEach(type => {
      const regex = new RegExp(`\\b(${type})\\b`, 'g');
      highlighted = highlighted.replace(regex, '<span class="text-blue-500">$1</span>');
    });
    
    // Highlight comments
    highlighted = highlighted.replace(/(\/\/.*$)/gm, '<span class="text-gray-500 italic">$1</span>');
    highlighted = highlighted.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="text-gray-500 italic">$1</span>');
    
    // Highlight JSX tags
    highlighted = highlighted.replace(/(<\/?)([A-Z][a-zA-Z]*)/g, '$1<span class="text-blue-400">$2</span>');
    
    return highlighted;
  };

  const displayCode = code
    .replace(/</g, '<')
    .replace(/>/g, '>');

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#d4d4d4]">
      <div className="px-4 py-2 border-b border-white/10 flex items-center gap-2 bg-[#252526]">
        <span className="text-sm">{filename}</span>
      </div>
      <div className="flex-1 overflow-auto">
        <pre className="p-4 text-sm font-mono leading-relaxed">
          <code dangerouslySetInnerHTML={{ __html: highlightCode(displayCode) }} />
        </pre>
      </div>
    </div>
  );
}
