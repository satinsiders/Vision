import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { FileExplorer } from './components/FileExplorer';
import { CanvasPreview } from './components/CanvasPreview';
import { ApiKeyDialog } from './components/ApiKeyDialog';
import { SupabaseDialog } from './components/SupabaseDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { ProjectTabs } from './components/ProjectTabs';
import { ProjectDirectory } from './components/ProjectDirectory';
import { GitHubDialog } from './components/GitHubDialog';
import { RightSidebar } from './components/RightSidebar';
import { LoginPage } from './components/LoginPage';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from './components/ui/resizable';
import { Toaster } from './components/ui/sonner';
import {
  Project,
  createNewProject,
  loadProjects,
  saveProjects,
  loadActiveProjectId,
  saveActiveProjectId,
  exportProjectCode,
} from './lib/projectManager';
import { Message } from './lib/openai';
import { toast } from 'sonner@2.0.3';
import { detectFileChanges } from './lib/versionControl';
import { ReasoningStep } from './components/ReasoningPanel';
import {
  ProjectGitState,
  GitHubRepo,
  GitHubUser,
  loadGitState,
  saveGitState,
  loadGitHubToken,
  saveGitHubToken,
  clearGitHubToken,
  loadGitHubUser,
  clearGitHubUser,
  detectChanges,
  saveGitHubUser,
} from './lib/github';
import { User, loadCurrentUser, logout as logoutUser } from './lib/auth';
import { Alert, AlertDescription } from './components/ui/alert';
import { Info, X } from 'lucide-react';
import { Button } from './components/ui/button';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [showDirectory, setShowDirectory] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>('App.tsx');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [supabaseConfig, setSupabaseConfig] = useState<{ url: string; anonKey: string } | null>(null);
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);
  const [showSupabaseDialog, setShowSupabaseDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  
  // Reasoning and version control state
  const [reasoningSteps, setReasoningSteps] = useState<Record<string, ReasoningStep[]>>({});

  // Add reasoning step helper
  const addReasoningStep = (step: ReasoningStep) => {
    setReasoningSteps(prev => ({
      ...prev,
      [activeProjectId]: [...(prev[activeProjectId] || []), step]
    }));
  };
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  
  // GitHub state
  const [githubToken, setGithubToken] = useState<string | null>(null);
  const [githubUser, setGithubUser] = useState<GitHubUser | null>(null);
  const [showGitHubDialog, setShowGitHubDialog] = useState(false);
  const [gitStates, setGitStates] = useState<Record<string, ProjectGitState>>({});
  
  // GitHub info banner state
  const [showGitHubBanner, setShowGitHubBanner] = useState(true);

  // Load current user on mount
  useEffect(() => {
    const currentUser = loadCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  // Initialize projects
  useEffect(() => {
    const storedProjects = loadProjects();
    const storedActiveId = loadActiveProjectId();

    if (storedProjects.length === 0) {
      // Create initial project
      const initialProject = createNewProject('My First Project');
      setProjects([initialProject]);
      setActiveProjectId(initialProject.id);
      saveProjects([initialProject]);
      saveActiveProjectId(initialProject.id);
      setShowDirectory(false);
    } else {
      setProjects(storedProjects);
      const activeId = storedActiveId && storedProjects.find(p => p.id === storedActiveId)
        ? storedActiveId
        : storedProjects[0].id;
      setActiveProjectId(activeId);
      saveActiveProjectId(activeId);
      
      // Don't show directory on load, user can click "All Projects" to see it
      setShowDirectory(false);
    }
  }, []);

  // Apply dark mode
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Load API key and Supabase config
  useEffect(() => {
    const storedKey = localStorage.getItem('openai_api_key');
    if (storedKey) {
      setApiKey(storedKey);
    }

    const storedSupabase = localStorage.getItem('supabase_config');
    if (storedSupabase) {
      try {
        setSupabaseConfig(JSON.parse(storedSupabase));
      } catch (e) {
        console.error('Failed to parse Supabase config');
      }
    }

    const storedGitHubToken = loadGitHubToken();
    if (storedGitHubToken) {
      setGithubToken(storedGitHubToken);
    }

    const storedGitHubUser = loadGitHubUser();
    if (storedGitHubUser) {
      setGithubUser(storedGitHubUser);
    }
  }, []);

  // Load git state for active project
  useEffect(() => {
    if (activeProjectId) {
      const gitState = loadGitState(activeProjectId);
      setGitStates(prev => ({ ...prev, [activeProjectId]: gitState }));
    }
  }, [activeProjectId]);

  // Detect file changes and update git state
  useEffect(() => {
    const currentProject = projects.find(p => p.id === activeProjectId);
    if (activeProjectId && currentProject) {
      const gitState = gitStates[activeProjectId];
      if (gitState?.connected && gitState.commits.length > 0) {
        // Get the last committed file state (simplified - in real app would fetch from git)
        const lastCommitFiles = currentProject.files; // Simplified
        const changes = detectChanges(lastCommitFiles, currentProject.files);
        
        if (changes.length !== gitState.modifiedFiles.length) {
          const updatedGitState = { ...gitState, modifiedFiles: changes };
          setGitStates(prev => ({ ...prev, [activeProjectId]: updatedGitState }));
          saveGitState(updatedGitState);
        }
      }
    }
  }, [projects, activeProjectId, gitStates]);

  // Get active project - must be defined before hooks that use it
  const activeProject = projects.find(p => p.id === activeProjectId);

  const updateProject = (updater: (project: Project) => Project) => {
    setProjects(prev => prev.map(p => p.id === activeProjectId ? updater(p) : p));
  };

  // Track file changes for version control
  useEffect(() => {
    if (!activeProject) return;

    const currentBranch = activeProject.branches?.find(b => b.isActive);
    if (!currentBranch) return;

    // Get the last committed file state
    const lastCommit = currentBranch.commits[0];
    
    // If there's a commit, reconstruct the file state at that commit
    // Otherwise use empty state (all files are new)
    let committedFiles: Record<string, string> = {};
    
    if (lastCommit && lastCommit.changes) {
      // Start with current files and reverse the last commit's changes
      committedFiles = { ...activeProject.files };
      
      // Reverse the changes to get the pre-commit state
      for (const change of lastCommit.changes) {
        switch (change.status) {
          case 'added':
            // If file was added in commit, it shouldn't exist in committed state
            delete committedFiles[change.path];
            break;
          case 'deleted':
            // If file was deleted in commit, restore it
            if (change.oldContent) {
              committedFiles[change.path] = change.oldContent;
            }
            break;
          case 'modified':
            // If file was modified in commit, use old content
            if (change.oldContent) {
              committedFiles[change.path] = change.oldContent;
            }
            break;
        }
      }
    }

    // Detect changes between committed state and current state
    const changes = detectFileChanges(committedFiles, activeProject.files);
    
    // Only update if changes are different
    const currentChanges = activeProject.uncommittedChanges || [];
    const changesChanged = 
      changes.length !== currentChanges.length ||
      changes.some((c, i) => c.path !== currentChanges[i]?.path || c.status !== currentChanges[i]?.status);

    if (changesChanged) {
      updateProject(p => ({ ...p, uncommittedChanges: changes }));
    }
  }, [activeProject?.files]);

  // Save projects whenever they change
  useEffect(() => {
    if (projects.length > 0) {
      saveProjects(projects);
    }
  }, [projects]);

  const handleToggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleFileClick = (filename: string) => {
    setSelectedFile(filename);
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('openai_api_key', key);
  };

  const handleConnectSupabase = (url: string, anonKey: string) => {
    const config = { url, anonKey };
    setSupabaseConfig(config);
    localStorage.setItem('supabase_config', JSON.stringify(config));
  };

  const handleClearOpenAiKey = () => {
    setApiKey(null);
    localStorage.removeItem('openai_api_key');
  };

  const handleClearSupabase = () => {
    setSupabaseConfig(null);
    localStorage.removeItem('supabase_config');
  };

  const handleRequestApiKey = () => {
    setShowApiKeyDialog(true);
  };

  // Auth handlers
  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setGithubToken(null);
    setGithubUser(null);
    clearGitHubToken();
    clearGitHubUser();
    toast.success('Logged out successfully');
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
  };

  // GitHub handlers
  const handleGitHubConnect = (token: string, user: GitHubUser) => {
    setGithubToken(token);
    setGithubUser(user);
    saveGitHubToken(token);
    saveGitHubUser(user);
  };

  const handleGitHubDisconnect = () => {
    setGithubToken(null);
    setGithubUser(null);
    clearGitHubToken();
    clearGitHubUser();
  };

  const handleSaveGitHubToken = (token: string) => {
    setGithubToken(token);
    saveGitHubToken(token);
    toast.success('GitHub token saved');
  };

  const handleConnectGitHub = (repo: GitHubRepo) => {
    if (!activeProject) return;

    const gitState: ProjectGitState = {
      projectId: activeProjectId,
      connected: true,
      repo,
      currentBranch: repo.defaultBranch,
      branches: [
        { name: repo.defaultBranch, lastCommit: '', isActive: true }
      ],
      commits: [],
      stagedFiles: [],
      modifiedFiles: [],
      lastSync: Date.now(),
      ahead: 0,
      behind: 0,
    };

    setGitStates(prev => ({ ...prev, [activeProjectId]: gitState }));
    saveGitState(gitState);
    
    updateProject(p => ({ ...p, gitConnected: true }));
    toast.success(`Connected to ${repo.fullName}`);
  };

  const handleGitStateChange = (state: ProjectGitState) => {
    setGitStates(prev => ({ ...prev, [activeProjectId]: state }));
    saveGitState(state);
  };

  const handleNewProject = () => {
    const newProject = createNewProject();
    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newProject.id);
    saveActiveProjectId(newProject.id);
    toast.success('New project created');
  };

  const handleSelectProject = (projectId: string) => {
    setActiveProjectId(projectId);
    saveActiveProjectId(projectId);
    setSelectedFile('App.tsx');
    setShowDirectory(false);
  };

  const handleCloseProject = (projectId: string) => {
    if (projects.length === 1) {
      toast.error('Cannot close the last project');
      return;
    }

    const newProjects = projects.filter(p => p.id !== projectId);
    setProjects(newProjects);

    if (activeProjectId === projectId) {
      const newActiveId = newProjects[0].id;
      setActiveProjectId(newActiveId);
      saveActiveProjectId(newActiveId);
    }

    toast.success('Project closed');
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length === 1) {
      toast.error('Cannot delete the last project');
      return;
    }

    const newProjects = projects.filter(p => p.id !== projectId);
    setProjects(newProjects);

    if (activeProjectId === projectId) {
      const newActiveId = newProjects[0].id;
      setActiveProjectId(newActiveId);
      saveActiveProjectId(newActiveId);
    }

    toast.success('Project deleted');
  };

  const handleRenameProject = (projectId: string, newName: string) => {
    setProjects(prev => prev.map(p => 
      p.id === projectId 
        ? { ...p, name: newName, updatedAt: Date.now() }
        : p
    ));
    toast.success('Project renamed');
  };

  const handleMessagesChange = (messages: Message[]) => {
    updateProject(p => ({ ...p, messages, updatedAt: Date.now() }));
  };

  // Version control handlers
  const handleCommit = (message: string, reasoning?: string) => {
    if (!activeProject) return;

    const timestamp = Date.now();
    const changes = activeProject.uncommittedChanges || [];
    
    const newCommit = {
      id: `commit-${timestamp}`,
      message,
      author: user?.name || 'User',
      timestamp,
      changes,
      reasoning,
    };

    const currentBranchName = activeProject.currentBranch || 'main';
    const updatedBranches = (activeProject.branches || []).map(branch => {
      if (branch.name === currentBranchName) {
        return {
          ...branch,
          commits: [newCommit, ...branch.commits],
        };
      }
      return branch;
    });

    updateProject(p => ({
      ...p,
      branches: updatedBranches,
      uncommittedChanges: [],
      commits: [newCommit, ...(p.commits || [])],
    }));

    toast.success('Changes committed successfully');
  };

  const handleCheckout = (branchName: string) => {
    updateProject(p => ({
      ...p,
      currentBranch: branchName,
      branches: (p.branches || []).map(b => ({
        ...b,
        isActive: b.name === branchName,
      })),
    }));
    toast.success(`Switched to branch: ${branchName}`);
  };

  const handleCreateBranch = (name: string) => {
    if (!activeProject) return;

    const newBranch = {
      name,
      commits: [],
      isActive: false,
    };

    updateProject(p => ({
      ...p,
      branches: [...(p.branches || []), newBranch],
    }));

    toast.success(`Branch created: ${name}`);
  };

  const handleMerge = (sourceBranch: string, targetBranch: string) => {
    toast.info('Merge functionality coming soon');
  };

  const handleClearReasoning = () => {
    if (activeProjectId) {
      setReasoningSteps(prev => ({ ...prev, [activeProjectId]: [] }));
    }
  };

  const handleExportCode = () => {
    if (activeProject) {
      exportProjectCode(activeProject);
      toast.success('Code exported successfully');
    }
  };

  // Show login page if not authenticated
  if (!user) {
    return (
      <>
        <LoginPage onLogin={handleLogin} />
        <Toaster />
      </>
    );
  }

  if (!activeProject) {
    return <div>Loading...</div>;
  }

  if (showDirectory) {
    return (
      <div className="size-full flex flex-col bg-background overflow-hidden">
        <Header
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onOpenSettings={() => setShowSettingsDialog(true)}
          onExportCode={handleExportCode}
          onLogout={handleLogout}
          user={user}
          githubUser={githubUser}
        />
        <ProjectDirectory
          projects={projects}
          onSelectProject={handleSelectProject}
          onNewProject={handleNewProject}
          onDeleteProject={handleDeleteProject}
          onRenameProject={handleRenameProject}
        />
        <SettingsDialog
          open={showSettingsDialog}
          onOpenChange={setShowSettingsDialog}
          openAiKey={apiKey}
          supabaseConfig={supabaseConfig}
          onUpdateOpenAiKey={handleSaveApiKey}
          onUpdateSupabase={handleConnectSupabase}
          onClearOpenAiKey={handleClearOpenAiKey}
          onClearSupabase={handleClearSupabase}
          user={user}
          onUserUpdate={handleUserUpdate}
          onLogout={handleLogout}
          githubUser={githubUser}
          onGitHubConnect={handleGitHubConnect}
          onGitHubDisconnect={handleGitHubDisconnect}
        />
        <Toaster />
      </div>
    );
  }

  const currentGitState = gitStates[activeProjectId];

  return (
    <div className="size-full flex flex-col bg-background overflow-hidden">
      <Header
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onOpenSettings={() => setShowSettingsDialog(true)}
        onExportCode={handleExportCode}
        onOpenDirectory={() => setShowDirectory(true)}
        onLogout={handleLogout}
        user={user}
        githubUser={githubUser}
      />

      <ProjectTabs
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={handleSelectProject}
        onNewProject={handleNewProject}
        onCloseProject={handleCloseProject}
        onRenameProject={handleRenameProject}
      />

      {/* GitHub Integration Info Banner */}
      {!githubUser && showGitHubBanner && (
        <div className="border-b border-border bg-muted/30">
          <Alert className="rounded-none border-0 py-2">
            <Info className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between flex-1">
              <span className="text-sm">
                <strong>GitHub Integration Available:</strong> Connect your GitHub account in Settings to enable repository management, version control, and collaboration features.
              </span>
              <div className="flex items-center gap-2 ml-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettingsDialog(true)}
                  className="text-vision-accent hover:text-vision-accent-hover"
                >
                  Open Settings
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowGitHubBanner(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
      
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* Left Sidebar - File Explorer */}
          <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
            <FileExplorer
              selectedFile={selectedFile}
              onFileClick={handleFileClick}
              files={activeProject.files}
            />
          </ResizablePanel>

          <ResizableHandle />

          {/* Main Content Area */}
          <ResizablePanel defaultSize={55} minSize={30}>
            <CanvasPreview selectedFile={selectedFile} files={activeProject.files} />
          </ResizablePanel>

          <ResizableHandle />

          {/* Right Sidebar - Chat/Git Interface */}
          <ResizablePanel defaultSize={30} minSize={20} maxSize={40}>
            <RightSidebar
              apiKey={apiKey}
              onRequestApiKey={handleRequestApiKey}
              messages={activeProject.messages}
              onMessagesChange={handleMessagesChange}
              gitState={currentGitState || null}
              files={activeProject.files}
              githubToken={githubToken}
              onGitStateChange={handleGitStateChange}
              onFilesChange={(files) => updateProject(p => ({ ...p, files }))}
              onConnectRepository={() => setShowGitHubDialog(true)}
              projectName={activeProject.name}
              reasoningSteps={reasoningSteps[activeProjectId] || []}
              onClearReasoning={handleClearReasoning}
              onAddReasoningStep={addReasoningStep}
              branches={activeProject.branches || [{ name: 'main', commits: [], isActive: true }]}
              currentBranch={activeProject.currentBranch || 'main'}
              uncommittedChanges={activeProject.uncommittedChanges || []}
              onCommit={handleCommit}
              onCheckout={handleCheckout}
              onCreateBranch={handleCreateBranch}
              onMerge={handleMerge}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <ApiKeyDialog
        open={showApiKeyDialog}
        onOpenChange={setShowApiKeyDialog}
        onSave={handleSaveApiKey}
        currentApiKey={apiKey || undefined}
      />

      <SupabaseDialog
        open={showSupabaseDialog}
        onOpenChange={setShowSupabaseDialog}
        onConnect={handleConnectSupabase}
        currentConfig={supabaseConfig || undefined}
      />

      <GitHubDialog
        open={showGitHubDialog}
        onOpenChange={setShowGitHubDialog}
        onConnect={handleConnectGitHub}
        token={githubToken}
        onSaveToken={handleSaveGitHubToken}
        projectName={activeProject.name}
      />

      <SettingsDialog
        open={showSettingsDialog}
        onOpenChange={setShowSettingsDialog}
        openAiKey={apiKey}
        supabaseConfig={supabaseConfig}
        onUpdateOpenAiKey={handleSaveApiKey}
        onUpdateSupabase={handleConnectSupabase}
        onClearOpenAiKey={handleClearOpenAiKey}
        onClearSupabase={handleClearSupabase}
        user={user}
        onUserUpdate={handleUserUpdate}
        onLogout={handleLogout}
        githubUser={githubUser}
        onGitHubConnect={handleGitHubConnect}
        onGitHubDisconnect={handleGitHubDisconnect}
      />

      <Toaster />
    </div>
  );
}