import { useState } from 'react';
import { 
  GitBranch, 
  GitCommit, 
  GitMerge, 
  Clock, 
  FileText, 
  Plus, 
  Minus,
  ChevronDown,
  ChevronRight,
  Check,
  X
} from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';

export interface FileChange {
  path: string;
  status: 'added' | 'modified' | 'deleted';
  additions: number;
  deletions: number;
  oldContent?: string;
  newContent?: string;
}

export interface Commit {
  id: string;
  message: string;
  author: string;
  timestamp: number;
  changes: FileChange[];
  reasoning?: string; // AI reasoning for this commit
}

export interface Branch {
  name: string;
  commits: Commit[];
  isActive: boolean;
  ahead?: number;
  behind?: number;
}

interface VersionControlPanelProps {
  branches: Branch[];
  currentBranch: string;
  uncommittedChanges: FileChange[];
  onCommit: (message: string, reasoning?: string) => void;
  onCheckout: (branch: string) => void;
  onCreateBranch: (name: string) => void;
  onMerge: (sourceBranch: string, targetBranch: string) => void;
}

export function VersionControlPanel({
  branches,
  currentBranch,
  uncommittedChanges,
  onCommit,
  onCheckout,
  onCreateBranch,
  onMerge,
}: VersionControlPanelProps) {
  const [commitMessage, setCommitMessage] = useState('');
  const [showNewBranch, setShowNewBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [expandedCommits, setExpandedCommits] = useState<Set<string>>(new Set());
  const [selectedTab, setSelectedTab] = useState<'changes' | 'history' | 'branches'>('changes');

  const activeBranch = branches.find(b => b.name === currentBranch);
  const hasChanges = uncommittedChanges.length > 0;

  const toggleCommit = (id: string) => {
    setExpandedCommits(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCommit = () => {
    if (commitMessage.trim() && hasChanges) {
      onCommit(commitMessage.trim());
      setCommitMessage('');
    }
  };

  const handleCreateBranch = () => {
    if (newBranchName.trim()) {
      onCreateBranch(newBranchName.trim());
      setNewBranchName('');
      setShowNewBranch(false);
    }
  };

  const getStatusIcon = (status: FileChange['status']) => {
    switch (status) {
      case 'added':
        return <Plus className="h-3 w-3 text-green-500" />;
      case 'deleted':
        return <Minus className="h-3 w-3 text-red-500" />;
      case 'modified':
        return <FileText className="h-3 w-3 text-amber-500" />;
    }
  };

  const getStatusColor = (status: FileChange['status']) => {
    switch (status) {
      case 'added':
        return 'text-green-500';
      case 'deleted':
        return 'text-red-500';
      case 'modified':
        return 'text-amber-500';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="border-b border-border">
        <div className="flex items-center gap-2 p-3">
          <GitBranch className="h-4 w-4 text-vision-accent" />
          <span className="font-medium">Version Control</span>
          <Badge variant="secondary" className="text-xs">
            {currentBranch}
          </Badge>
        </div>

        {/* Tabs */}
        <div className="flex border-t border-border">
          <button
            onClick={() => setSelectedTab('changes')}
            className={`flex-1 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
              selectedTab === 'changes'
                ? 'border-vision-accent text-vision-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Changes
            {hasChanges && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {uncommittedChanges.length}
              </Badge>
            )}
          </button>
          <button
            onClick={() => setSelectedTab('history')}
            className={`flex-1 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
              selectedTab === 'history'
                ? 'border-vision-accent text-vision-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            History
          </button>
          <button
            onClick={() => setSelectedTab('branches')}
            className={`flex-1 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
              selectedTab === 'branches'
                ? 'border-vision-accent text-vision-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Branches
            <Badge variant="secondary" className="ml-2 text-xs">
              {branches.length}
            </Badge>
          </button>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        {selectedTab === 'changes' && (
          <div className="p-3 space-y-3">
            {hasChanges ? (
              <>
                {/* Uncommitted Changes */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Uncommitted Changes</span>
                  </div>
                  {uncommittedChanges.map((change) => (
                    <div
                      key={change.path}
                      className="flex items-center gap-2 p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors"
                    >
                      {getStatusIcon(change.status)}
                      <span className="flex-1 text-sm font-mono truncate">
                        {change.path}
                      </span>
                      <div className="flex items-center gap-1 text-xs">
                        {change.additions > 0 && (
                          <span className="text-green-500">+{change.additions}</span>
                        )}
                        {change.deletions > 0 && (
                          <span className="text-red-500">-{change.deletions}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Commit Section */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Commit Message</label>
                  <Input
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    placeholder="Describe your changes..."
                    className="text-sm"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleCommit();
                      }
                    }}
                  />
                  <Button
                    onClick={handleCommit}
                    disabled={!commitMessage.trim()}
                    className="w-full"
                    size="sm"
                  >
                    <GitCommit className="h-3.5 w-3.5 mr-2" />
                    Commit Changes
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                  <Check className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-medium">No Changes</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Your working directory is clean
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {selectedTab === 'history' && (
          <div className="p-3 space-y-2">
            {activeBranch && activeBranch.commits.length > 0 ? (
              activeBranch.commits.map((commit, index) => {
                const isExpanded = expandedCommits.has(commit.id);
                return (
                  <Collapsible
                    key={commit.id}
                    open={isExpanded}
                    onOpenChange={() => toggleCommit(commit.id)}
                  >
                    <div className="rounded-md border border-border bg-card">
                      <CollapsibleTrigger className="w-full">
                        <div className="flex items-start gap-2 p-2 hover:bg-accent/50 transition-colors">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 mt-1 flex-shrink-0" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 mt-1 flex-shrink-0" />
                          )}
                          <div className="flex-1 text-left min-w-0">
                            <div className="flex items-center gap-2">
                              <GitCommit className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                              <span className="text-sm font-medium truncate">
                                {commit.message}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <span>{commit.author}</span>
                              <span>•</span>
                              <Clock className="h-3 w-3" />
                              <span>{formatTimestamp(commit.timestamp)}</span>
                              <span>•</span>
                              <span>{commit.changes.length} files</span>
                            </div>
                          </div>
                        </div>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className="px-2 pb-2 space-y-2">
                          {commit.reasoning && (
                            <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-xs text-amber-500 border-amber-500/20">
                                  AI Reasoning
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {commit.reasoning}
                              </p>
                            </div>
                          )}
                          
                          <div className="space-y-1">
                            {commit.changes.map((change) => (
                              <div
                                key={change.path}
                                className="flex items-center gap-2 p-1.5 rounded bg-muted/50 text-xs"
                              >
                                {getStatusIcon(change.status)}
                                <span className={`font-mono flex-1 truncate ${getStatusColor(change.status)}`}>
                                  {change.path}
                                </span>
                                <div className="flex items-center gap-1">
                                  {change.additions > 0 && (
                                    <span className="text-green-500">+{change.additions}</span>
                                  )}
                                  {change.deletions > 0 && (
                                    <span className="text-red-500">-{change.deletions}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                  <GitCommit className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-medium">No Commits Yet</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Make changes and commit them to see history
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {selectedTab === 'branches' && (
          <div className="p-3 space-y-2">
            {/* Create Branch */}
            {showNewBranch ? (
              <div className="p-2 border border-border rounded-md space-y-2">
                <Input
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="Branch name..."
                  className="text-sm"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateBranch();
                    } else if (e.key === 'Escape') {
                      setShowNewBranch(false);
                      setNewBranchName('');
                    }
                  }}
                />
                <div className="flex gap-2">
                  <Button onClick={handleCreateBranch} size="sm" className="flex-1">
                    Create
                  </Button>
                  <Button
                    onClick={() => {
                      setShowNewBranch(false);
                      setNewBranchName('');
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                onClick={() => setShowNewBranch(true)}
                variant="outline"
                size="sm"
                className="w-full"
              >
                <GitBranch className="h-3.5 w-3.5 mr-2" />
                New Branch
              </Button>
            )}

            <Separator />

            {/* Branch List */}
            <div className="space-y-1">
              {branches.map((branch) => (
                <div
                  key={branch.name}
                  className={`p-2 rounded-md border transition-colors cursor-pointer ${
                    branch.isActive
                      ? 'border-vision-accent bg-vision-accent/10'
                      : 'border-border hover:bg-muted/50'
                  }`}
                  onClick={() => !branch.isActive && onCheckout(branch.name)}
                >
                  <div className="flex items-center gap-2">
                    <GitBranch className={`h-3.5 w-3.5 ${branch.isActive ? 'text-vision-accent' : 'text-muted-foreground'}`} />
                    <span className="text-sm font-medium flex-1">{branch.name}</span>
                    {branch.isActive && (
                      <Badge variant="secondary" className="text-xs">
                        Current
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>{branch.commits.length} commits</span>
                    {branch.ahead !== undefined && branch.ahead > 0 && (
                      <span className="text-green-500">↑{branch.ahead}</span>
                    )}
                    {branch.behind !== undefined && branch.behind > 0 && (
                      <span className="text-red-500">↓{branch.behind}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
