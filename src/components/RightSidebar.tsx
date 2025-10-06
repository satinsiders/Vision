import { useState } from 'react';
import { Button } from './ui/button';
import { MessageSquare, GitBranch, Wrench, Brain, GitCommit } from 'lucide-react';
import { SimpleChatInterface } from './SimpleChatInterface';
import { GitPanel } from './GitPanel';
import { ToolsPanel } from './ToolsPanel';
import { ReasoningPanel, ReasoningStep } from './ReasoningPanel';
import { VersionControlPanel, Branch, FileChange, Commit } from './VersionControlPanel';
import { ProjectGitState } from '../lib/github';
import { Message } from '../lib/openai';

interface RightSidebarProps {
  // Chat props
  apiKey: string | null;
  onRequestApiKey: () => void;
  messages: Message[];
  onMessagesChange: (messages: Message[]) => void;
  
  // Git props
  gitState: ProjectGitState | null;
  files: Record<string, string>;
  githubToken: string | null;
  onGitStateChange: (state: ProjectGitState) => void;
  onFilesChange: (files: Record<string, string>) => void;
  onConnectRepository?: () => void;
  projectName: string;
  
  // Reasoning props
  reasoningSteps?: ReasoningStep[];
  onClearReasoning?: () => void;
  onAddReasoningStep?: (step: ReasoningStep) => void;
  
  // Version control props
  branches?: Branch[];
  currentBranch?: string;
  uncommittedChanges?: FileChange[];
  onCommit?: (message: string, reasoning?: string) => void;
  onCheckout?: (branch: string) => void;
  onCreateBranch?: (name: string) => void;
  onMerge?: (sourceBranch: string, targetBranch: string) => void;
}

export function RightSidebar({
  apiKey,
  onRequestApiKey,
  messages,
  onMessagesChange,
  gitState,
  files,
  githubToken,
  onGitStateChange,
  onFilesChange,
  onConnectRepository,
  projectName,
  reasoningSteps = [],
  onClearReasoning,
  onAddReasoningStep,
  branches = [],
  currentBranch = 'main',
  uncommittedChanges = [],
  onCommit,
  onCheckout,
  onCreateBranch,
  onMerge,
}: RightSidebarProps) {
  const [activePanel, setActivePanel] = useState<'chat' | 'git' | 'tools' | 'reasoning' | 'version'>('chat');
  const gitConnected = gitState?.connected || false;

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Tab Switcher */}
      <div className="px-2 py-2 border-b border-border flex items-center gap-1 shrink-0 overflow-x-auto">
        <Button
          variant={activePanel === 'chat' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setActivePanel('chat')}
          className="flex-shrink-0"
        >
          <MessageSquare className="size-3.5" />
        </Button>
        <Button
          variant={activePanel === 'reasoning' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setActivePanel('reasoning')}
          className="flex-shrink-0"
        >
          <Brain className="size-3.5" />
        </Button>
        <Button
          variant={activePanel === 'version' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setActivePanel('version')}
          className="flex-shrink-0"
        >
          <GitCommit className="size-3.5" />
        </Button>
        <Button
          variant={activePanel === 'git' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setActivePanel('git')}
          disabled={!gitConnected}
          className="flex-shrink-0"
        >
          <GitBranch className="size-3.5" />
        </Button>
        <Button
          variant={activePanel === 'tools' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setActivePanel('tools')}
          className="flex-shrink-0"
        >
          <Wrench className="size-3.5" />
        </Button>
      </div>

      {/* Panel Content - Keep all panels mounted to prevent interrupting ongoing processes */}
      <div className="flex-1 overflow-hidden relative">
        <div className={activePanel === 'chat' ? 'h-full' : 'hidden'}>
          <SimpleChatInterface
            apiKey={apiKey}
            onRequestApiKey={onRequestApiKey}
            messages={messages}
            onMessagesChange={onMessagesChange}
            files={files}
            onFilesChange={onFilesChange}
            onAddReasoningStep={onAddReasoningStep}
          />
        </div>
        <div className={activePanel === 'reasoning' ? 'h-full' : 'hidden'}>
          <ReasoningPanel 
            steps={reasoningSteps} 
            onClear={onClearReasoning}
          />
        </div>
        <div className={activePanel === 'version' ? 'h-full' : 'hidden'}>
          <VersionControlPanel
            branches={branches}
            currentBranch={currentBranch}
            uncommittedChanges={uncommittedChanges}
            onCommit={onCommit || (() => {})}
            onCheckout={onCheckout || (() => {})}
            onCreateBranch={onCreateBranch || (() => {})}
            onMerge={onMerge || (() => {})}
          />
        </div>
        {activePanel === 'git' && (
          <div className="h-full">
            {gitState ? (
              <GitPanel
                gitState={gitState}
                files={files}
                token={githubToken}
                onGitStateChange={onGitStateChange}
                onFilesChange={onFilesChange}
                onConnectRepository={onConnectRepository}
                projectName={projectName}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Connect to GitHub to use Git features
              </div>
            )}
          </div>
        )}
        {activePanel === 'tools' && (
          <div className="h-full">
            <ToolsPanel />
          </div>
        )}
      </div>
    </div>
  );
}
