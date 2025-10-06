import { ReasoningStep } from '../components/ReasoningPanel';
import { Branch, FileChange, Commit } from '../components/VersionControlPanel';

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  files: Record<string, string>;
  messages: Array<{ 
    role: 'user' | 'assistant' | 'system' | 'tool'; 
    content: string;
    tool_calls?: any[];
    tool_call_id?: string;
    name?: string;
  }>;
  gitConnected?: boolean;
  
  // Version control
  branches?: Branch[];
  currentBranch?: string;
  commits?: Commit[];
  uncommittedChanges?: FileChange[];
  
  // AI Reasoning
  reasoningSteps?: ReasoningStep[];
}

// Clean up invalid message sequences
export function cleanupMessages(messages: any[]): any[] {
  if (!messages || messages.length === 0) return messages;
  
  const cleaned: any[] = [];
  
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    
    // If this message has tool_calls, check if it has corresponding tool results
    if (msg.role === 'assistant' && msg.tool_calls && msg.tool_calls.length > 0) {
      const toolCallIds = msg.tool_calls.map((tc: any) => tc.id);
      
      // Look for tool result messages immediately after
      const toolResults: any[] = [];
      let j = i + 1;
      while (j < messages.length && messages[j].role === 'tool') {
        toolResults.push(messages[j]);
        j++;
      }
      
      const toolResultIds = toolResults.map((tr: any) => tr.tool_call_id);
      const hasAllResults = toolCallIds.every((id: string) => toolResultIds.includes(id));
      
      if (!hasAllResults) {
        // Missing tool results - skip this assistant message and any orphaned tool results
        console.debug('[Cleanup] Removing assistant message with incomplete tool_calls:', toolCallIds);
        i = j - 1; // Skip past any tool results
        continue;
      }
    }
    
    // Skip orphaned tool messages (tool messages without a preceding assistant with tool_calls)
    if (msg.role === 'tool') {
      const prevMsg = cleaned[cleaned.length - 1];
      if (!prevMsg || prevMsg.role !== 'assistant' || !prevMsg.tool_calls) {
        console.debug('[Cleanup] Removing orphaned tool message:', msg.tool_call_id);
        continue;
      }
    }
    
    cleaned.push(msg);
  }
  
  return cleaned;
}

export function generateProjectId(): string {
  return `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function createNewProject(name: string = 'Untitled Project'): Project {
  return {
    id: generateProjectId(),
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    branches: [
      {
        name: 'main',
        commits: [],
        isActive: true,
      }
    ],
    currentBranch: 'main',
    commits: [],
    uncommittedChanges: [],
    reasoningSteps: [],
    files: {
      'App.tsx': `export default function App() {
  const handleClick = () => {
    console.log('Button clicked!');
    console.warn('This is a warning');
    console.error('This is an error');
    console.info('Here is some info');
    console.table([
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 }
    ]);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500">
      <div className="text-center space-y-6 text-white">
        <h1 className="text-5xl font-bold">Welcome to Argonaut Vision</h1>
        <p className="text-xl opacity-90">
          Start building something amazing with AI assistance!
        </p>
        <button
          onClick={handleClick}
          className="px-8 py-4 bg-white text-purple-600 rounded-lg font-semibold text-lg hover:shadow-lg transition-shadow"
        >
          Test Console Logging
        </button>
        <div className="text-sm opacity-75 mt-4">
          Click the button to see console output in action
        </div>
      </div>
    </div>
  );
}`,
      'components/Button.tsx': `interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
}

export function Button({ children, onClick }: ButtonProps) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
    >
      {children}
    </button>
  );
}`,
    },
    messages: [
      {
        role: 'assistant',
        content: "👋 Welcome to Argonaut Vision! I'm your AI assistant. I can help you build web applications, create components, and bring your ideas to life.\n\nTo get started, please set your OpenAI API key using Settings, then tell me what you'd like to build!",
      },
    ],
  };
}

export function loadProjects(): Project[] {
  try {
    const stored = localStorage.getItem('vision_projects');
    if (stored) {
      const projects = JSON.parse(stored);
      // Clean up any invalid message sequences
      return projects.map((p: Project) => ({
        ...p,
        messages: cleanupMessages(p.messages)
      }));
    }
  } catch (e) {
    console.error('Failed to load projects:', e);
  }
  return [];
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem('vision_projects', JSON.stringify(projects));
  } catch (e) {
    console.error('Failed to save projects:', e);
  }
}

export function loadActiveProjectId(): string | null {
  return localStorage.getItem('vision_active_project');
}

export function saveActiveProjectId(projectId: string): void {
  localStorage.setItem('vision_active_project', projectId);
}

export function exportProjectCode(project: Project): void {
  const files = Object.entries(project.files).map(([path, content]) => {
    return `// ${path}\n${content}`;
  });

  const exportContent = `# ${project.name}\n\nExported from Vision on ${new Date().toLocaleString()}\n\n${'='.repeat(80)}\n\n${files.join('\n\n' + '='.repeat(80) + '\n\n')}`;

  const blob = new Blob([exportContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
