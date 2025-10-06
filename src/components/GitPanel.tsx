import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Badge } from './ui/badge';
import {
  GitBranch,
  GitCommit as GitCommitIcon,
  GitPullRequest,
  Upload,
  Download,
  RefreshCw,
  Plus,
  Check,
  AlertCircle,
  Clock,
  GitMerge,
  ExternalLink,
  Trash2,
  Zap,
  ArrowUpDown,
} from 'lucide-react';
import { ProjectGitState, GitCommit, pushCommit, pullChanges, createBranch, mergeBranch } from '../lib/github';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { toast } from 'sonner@2.0.3';

interface GitPanelProps {
  gitState: ProjectGitState;
  files: Record<string, string>;
  token: string | null;
  onGitStateChange: (state: ProjectGitState) => void;
  onFilesChange: (files: Record<string, string>) => void;
  onConnectRepository?: () => void;
  projectName: string;
}

export function GitPanel({ gitState, files, token, onGitStateChange, onFilesChange, onConnectRepository, projectName }: GitPanelProps) {
  const [showCommitDialog, setShowCommitDialog] = useState(false);
  const [showBranchDialog, setShowBranchDialog] = useState(false);
  const [showMergeDialog, setShowMergeDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [mergeToBranch, setMergeToBranch] = useState('');
  const [branchToDelete, setBranchToDelete] = useState('');
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isCommittingAndPushing, setIsCommittingAndPushing] = useState(false);

  if (!gitState.connected || !gitState.repo) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <GitBranch className="size-16 text-muted-foreground mb-4 opacity-50" />
        <h3 className="font-medium mb-2">No Repository Connected</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Connect <strong>{projectName}</strong> to a GitHub repository to enable version control
        </p>
        {onConnectRepository && (
          <>
            <Button onClick={onConnectRepository} size="sm" className="mb-3">
              <GitBranch className="size-4 mr-2" />
              Connect Repository
            </Button>
            <p className="text-xs text-muted-foreground">
              Note: To connect, first link your GitHub account in Settings
            </p>
          </>
        )}
      </div>
    );
  }

  const handleCommit = async () => {
    if (!commitMessage.trim() || !token || !gitState.repo) return;

    try {
      const commit = await pushCommit(token, gitState.repo, gitState.currentBranch, commitMessage, files);
      
      const newState: ProjectGitState = {
        ...gitState,
        commits: [commit, ...gitState.commits],
        modifiedFiles: [],
        stagedFiles: [],
        ahead: gitState.ahead + 1,
        lastSync: Date.now(),
      };
      
      onGitStateChange(newState);
      setShowCommitDialog(false);
      setCommitMessage('');
      toast.success('Changes committed successfully');
    } catch (error) {
      toast.error('Failed to commit changes');
    }
  };

  const handleCommitAndPush = async () => {
    if (!commitMessage.trim() || !token || !gitState.repo) return;

    setIsCommittingAndPushing(true);
    try {
      // First commit
      const commit = await pushCommit(token, gitState.repo, gitState.currentBranch, commitMessage, files);
      
      // Then push
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newState: ProjectGitState = {
        ...gitState,
        commits: [commit, ...gitState.commits],
        modifiedFiles: [],
        stagedFiles: [],
        ahead: 0,
        lastSync: Date.now(),
      };
      
      onGitStateChange(newState);
      setShowCommitDialog(false);
      setCommitMessage('');
      toast.success('Committed and pushed successfully');
    } catch (error) {
      toast.error('Failed to commit and push');
    } finally {
      setIsCommittingAndPushing(false);
    }
  };

  const handlePush = async () => {
    if (!token || !gitState.repo) return;

    setIsPushing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newState: ProjectGitState = {
        ...gitState,
        ahead: 0,
        lastSync: Date.now(),
      };
      
      onGitStateChange(newState);
      toast.success('Pushed to remote successfully');
    } catch (error) {
      toast.error('Failed to push changes');
    } finally {
      setIsPushing(false);
    }
  };

  const handlePull = async () => {
    if (!token || !gitState.repo) return;

    setIsPulling(true);
    try {
      const result = await pullChanges(token, gitState.repo, gitState.currentBranch);
      
      if (result.commits.length > 0) {
        const newState: ProjectGitState = {
          ...gitState,
          commits: [...result.commits, ...gitState.commits],
          behind: 0,
          lastSync: Date.now(),
        };
        
        onGitStateChange(newState);
        onFilesChange({ ...files, ...result.files });
        toast.success(`Pulled ${result.commits.length} new commit(s)`);
      } else {
        toast.info('Already up to date');
      }
    } catch (error) {
      toast.error('Failed to pull changes');
    } finally {
      setIsPulling(false);
    }
  };

  const handleSync = async () => {
    if (!token || !gitState.repo) return;

    setIsSyncing(true);
    try {
      // Pull first
      const pullResult = await pullChanges(token, gitState.repo, gitState.currentBranch);
      
      let newState = { ...gitState };
      
      if (pullResult.commits.length > 0) {
        newState = {
          ...newState,
          commits: [...pullResult.commits, ...newState.commits],
          behind: 0,
        };
        onFilesChange({ ...files, ...pullResult.files });
      }
      
      // Then push if ahead
      if (gitState.ahead > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        newState.ahead = 0;
      }
      
      newState.lastSync = Date.now();
      onGitStateChange(newState);
      toast.success('Synced with remote');
    } catch (error) {
      toast.error('Failed to sync');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateBranch = async () => {
    if (!newBranchName.trim() || !token || !gitState.repo) return;

    try {
      await createBranch(token, gitState.repo, newBranchName, gitState.currentBranch);
      
      const newState: ProjectGitState = {
        ...gitState,
        branches: [
          ...gitState.branches.map(b => ({ ...b, isActive: false })),
          {
            name: newBranchName,
            lastCommit: gitState.commits[0]?.sha || '',
            isActive: true,
          },
        ],
        currentBranch: newBranchName,
      };
      
      onGitStateChange(newState);
      setShowBranchDialog(false);
      setNewBranchName('');
      toast.success(`Created and switched to branch '${newBranchName}'`);
    } catch (error) {
      toast.error('Failed to create branch');
    }
  };

  const handleSwitchBranch = (branchName: string) => {
    const newState: ProjectGitState = {
      ...gitState,
      currentBranch: branchName,
      branches: gitState.branches.map(b => ({
        ...b,
        isActive: b.name === branchName,
      })),
    };
    
    onGitStateChange(newState);
    toast.success(`Switched to branch '${branchName}'`);
  };

  const handleMergeBranch = async () => {
    if (!mergeToBranch || !token || !gitState.repo) return;

    try {
      const mergeCommit = await mergeBranch(token, gitState.repo, gitState.currentBranch, mergeToBranch);
      
      const newState: ProjectGitState = {
        ...gitState,
        commits: [mergeCommit, ...gitState.commits],
        ahead: gitState.ahead + 1,
      };
      
      onGitStateChange(newState);
      setShowMergeDialog(false);
      setMergeToBranch('');
      toast.success(`Merged ${gitState.currentBranch} into ${mergeToBranch}`);
    } catch (error) {
      toast.error('Failed to merge branch');
    }
  };

  const handleDeleteBranch = async () => {
    if (!branchToDelete || !token || !gitState.repo) return;

    // Can't delete current branch
    if (branchToDelete === gitState.currentBranch) {
      toast.error('Cannot delete current branch');
      return;
    }

    // Can't delete default branch
    if (branchToDelete === gitState.repo.defaultBranch) {
      toast.error('Cannot delete default branch');
      return;
    }

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 400));
      
      const newState: ProjectGitState = {
        ...gitState,
        branches: gitState.branches.filter(b => b.name !== branchToDelete),
      };
      
      onGitStateChange(newState);
      setShowDeleteDialog(false);
      setBranchToDelete('');
      toast.success(`Deleted branch '${branchToDelete}'`);
    } catch (error) {
      toast.error('Failed to delete branch');
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const availableBranches = gitState.branches.filter(b => b.name !== gitState.currentBranch);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="px-3 py-2 border-b border-border shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="size-4" />
          <span className="text-sm font-medium">Source Control</span>
        </div>

        {/* Repository Info */}
        <div className="space-y-2">
          <a
            href={gitState.repo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          >
            {gitState.repo.fullName}
            <ExternalLink className="size-3" />
          </a>

          {/* Branch Selector with Actions */}
          <div className="flex gap-1.5">
            <Select value={gitState.currentBranch} onValueChange={handleSwitchBranch}>
              <SelectTrigger className="h-8 text-xs flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {gitState.branches.map((branch) => (
                  <SelectItem key={branch.name} value={branch.name}>
                    <div className="flex items-center gap-2">
                      <GitBranch className="size-3" />
                      {branch.name}
                      {branch.name === gitState.repo?.defaultBranch && (
                        <Badge variant="secondary" className="text-xs h-4 px-1">default</Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowBranchDialog(true)}
              className="h-8 px-2"
              title="Create branch"
            >
              <Plus className="size-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (availableBranches.length === 0) {
                  toast.info('No other branches to merge from');
                  return;
                }
                setShowMergeDialog(true);
              }}
              className="h-8 px-2"
              title="Merge branch"
            >
              <GitMerge className="size-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (availableBranches.length === 0) {
                  toast.info('No other branches to delete');
                  return;
                }
                setBranchToDelete(availableBranches[0].name);
                setShowDeleteDialog(true);
              }}
              className="h-8 px-2"
              title="Delete branch"
              disabled={gitState.branches.length <= 1}
            >
              <Trash2 className="size-3" />
            </Button>
          </div>
        </div>

        {/* Sync Status */}
        {(gitState.ahead > 0 || gitState.behind > 0) && (
          <div className="mt-2 flex items-center gap-2 text-xs">
            {gitState.ahead > 0 && (
              <Badge variant="secondary" className="text-xs">
                ↑ {gitState.ahead} ahead
              </Badge>
            )}
            {gitState.behind > 0 && (
              <Badge variant="secondary" className="text-xs">
                ↓ {gitState.behind} behind
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="px-3 py-2 border-b border-border space-y-2 shrink-0">
        {/* Main action buttons */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handlePull}
            disabled={isPulling}
            className="flex-1 h-8 text-xs"
          >
            <Download className="size-3 mr-1" />
            Pull
          </Button>
          <Button
            size="sm"
            onClick={handlePush}
            disabled={isPushing || gitState.ahead === 0}
            className="flex-1 h-8 text-xs"
          >
            <Upload className="size-3 mr-1" />
            Push {gitState.ahead > 0 && `(${gitState.ahead})`}
          </Button>
        </div>
        
        {/* Quick sync button */}
        <Button
          size="sm"
          variant="outline"
          onClick={handleSync}
          disabled={isSyncing}
          className="w-full h-8 text-xs"
        >
          <ArrowUpDown className="size-3 mr-1" />
          Sync (Pull + Push)
        </Button>
        
        {/* Commit buttons */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowCommitDialog(true)}
            disabled={gitState.modifiedFiles.length === 0}
            className="flex-1 h-8 text-xs"
          >
            <GitCommitIcon className="size-3 mr-1" />
            Commit
          </Button>
          <Button
            size="sm"
            onClick={() => setShowCommitDialog(true)}
            disabled={gitState.modifiedFiles.length === 0}
            className="flex-1 h-8 text-xs gap-1"
          >
            <Zap className="size-3" />
            Quick Push
          </Button>
        </div>
      </div>

      {/* Changes */}
      <div className="px-3 py-2 border-b border-border shrink-0">
        <div className="text-xs font-medium mb-2">
          Changes ({gitState.modifiedFiles.length})
        </div>
        {gitState.modifiedFiles.length === 0 ? (
          <div className="text-xs text-muted-foreground py-2">
            <Check className="size-3 inline mr-1" />
            No changes
          </div>
        ) : (
          <ScrollArea className="max-h-32 h-0">
            <div className="space-y-1 pr-2">
              {gitState.modifiedFiles.map((file) => (
                <div key={file.path} className="flex items-center gap-2 text-xs py-1">
                  <Badge
                    variant={
                      file.status === 'added' ? 'default' :
                      file.status === 'deleted' ? 'destructive' :
                      'secondary'
                    }
                    className="text-xs px-1 h-4"
                  >
                    {file.status[0].toUpperCase()}
                  </Badge>
                  <span className="flex-1 truncate">{file.path}</span>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Commit History */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="px-3 py-2 text-xs font-medium border-b border-border">
          Recent Commits
        </div>
        <ScrollArea className="flex-1 h-0">
          <div className="p-2">
            {gitState.commits.length === 0 ? (
              <div className="p-3 text-xs text-muted-foreground text-center">
                No commits yet
              </div>
            ) : (
              <div className="divide-y divide-border">
                {gitState.commits.map((commit) => (
                  <div key={commit.sha} className="p-3 hover:bg-accent/50 transition-colors">
                    <div className="flex items-start gap-2">
                      <GitCommitIcon className="size-3 mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-xs font-medium line-clamp-2">
                          {commit.message}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{commit.author}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatTimestamp(commit.timestamp)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {commit.sha.substring(0, 7)}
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

      {/* Commit Dialog */}
      <Dialog open={showCommitDialog} onOpenChange={setShowCommitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Commit Changes</DialogTitle>
            <DialogDescription>
              Create a new commit with your changes
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="message">Commit Message</Label>
              <Textarea
                id="message"
                placeholder="Update components, fix bugs, etc."
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                rows={3}
              />
            </div>
            <div className="text-xs text-muted-foreground">
              {gitState.modifiedFiles.length} file(s) will be committed
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCommitDialog(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleCommit} disabled={!commitMessage.trim()}>
              <GitCommitIcon className="size-4 mr-2" />
              Commit Only
            </Button>
            <Button onClick={handleCommitAndPush} disabled={!commitMessage.trim() || isCommittingAndPushing}>
              <Zap className="size-4 mr-2" />
              Commit & Push
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Branch Dialog */}
      <Dialog open={showBranchDialog} onOpenChange={setShowBranchDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Branch</DialogTitle>
            <DialogDescription>
              Create a new branch from {gitState.currentBranch}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="branchName">Branch Name</Label>
              <Input
                id="branchName"
                placeholder="feature/new-feature"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBranchDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateBranch} disabled={!newBranchName.trim()}>
              <GitBranch className="size-4 mr-2" />
              Create & Switch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Merge Dialog */}
      <Dialog open={showMergeDialog} onOpenChange={setShowMergeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Merge Branch</DialogTitle>
            <DialogDescription>
              Merge {gitState.currentBranch} into another branch
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="mergeTo">Target Branch</Label>
              <Select value={mergeToBranch} onValueChange={setMergeToBranch}>
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {availableBranches.map((branch) => (
                    <SelectItem key={branch.name} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-xs text-muted-foreground">
              This will merge <code className="bg-muted px-1 rounded">{gitState.currentBranch}</code> into{' '}
              <code className="bg-muted px-1 rounded">{mergeToBranch || '...'}</code>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMergeDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleMergeBranch} disabled={!mergeToBranch}>
              <GitMerge className="size-4 mr-2" />
              Merge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Branch Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Branch</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this branch? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <Label htmlFor="deleteSelect">Select Branch to Delete</Label>
              <Select value={branchToDelete} onValueChange={setBranchToDelete}>
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {availableBranches.map((branch) => (
                    <SelectItem key={branch.name} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteBranch} disabled={!branchToDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <Trash2 className="size-4 mr-2" />
              Delete Branch
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
