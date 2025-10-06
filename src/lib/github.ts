// GitHub Integration Library
// Simulates GitHub API interactions for the mockup

export interface GitHubUser {
  login: string;
  avatarUrl: string;
  name: string;
  email: string;
}

export interface GitHubRepo {
  owner: string;
  name: string;
  fullName: string;
  url: string;
  defaultBranch: string;
}

export interface GitCommit {
  sha: string;
  message: string;
  author: string;
  timestamp: number;
  branch: string;
}

export interface GitFileStatus {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'untracked';
}

export interface GitBranch {
  name: string;
  lastCommit: string;
  isActive: boolean;
}

export interface ProjectGitState {
  projectId: string;
  connected: boolean;
  repo?: GitHubRepo;
  currentBranch: string;
  branches: GitBranch[];
  commits: GitCommit[];
  stagedFiles: string[];
  modifiedFiles: GitFileStatus[];
  lastSync: number;
  ahead: number; // commits ahead of remote
  behind: number; // commits behind remote
}

// GitHub User Management
export function saveGitHubUser(user: GitHubUser): void {
  localStorage.setItem('github_user', JSON.stringify(user));
}

export function loadGitHubUser(): GitHubUser | null {
  const stored = localStorage.getItem('github_user');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return null;
    }
  }
  return null;
}

export function clearGitHubUser(): void {
  localStorage.removeItem('github_user');
}

// GitHub Token Management
export function saveGitHubToken(token: string): void {
  localStorage.setItem('github_token', token);
}

export function loadGitHubToken(): string | null {
  return localStorage.getItem('github_token');
}

export function clearGitHubToken(): void {
  localStorage.removeItem('github_token');
  clearGitHubUser();
}

// OAuth Configuration
// For production: Create a GitHub App at https://github.com/settings/apps
// and set these environment variables or update them here
const GITHUB_CLIENT_ID = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GITHUB_CLIENT_ID) || 'Ov23liMLUYBnDQJRR7Zd';
const REDIRECT_URI = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GITHUB_REDIRECT_URI) || `${window.location.origin}/auth/callback`;

export function getGitHubAuthUrl(): string {
  const state = generateRandomState();
  // Store state for CSRF protection
  sessionStorage.setItem('github_oauth_state', state);
  
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: 'repo,workflow,user:email',
    state,
  });
  
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

function generateRandomState(): string {
  return Array.from({ length: 32 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

// Handle OAuth callback
export async function handleOAuthCallback(code: string, state: string): Promise<{ success: boolean; token?: string; user?: GitHubUser; error?: string }> {
  // Verify state to prevent CSRF attacks
  const storedState = sessionStorage.getItem('github_oauth_state');
  if (state !== storedState) {
    return { success: false, error: 'Invalid state parameter. Possible CSRF attack.' };
  }
  
  // Clear stored state
  sessionStorage.removeItem('github_oauth_state');
  
  // In a real app, you would exchange the code for an access token via your backend
  // For this demo, we'll show a message that the backend needs to handle this
  // Backend endpoint should:
  // 1. Exchange code for access token with GitHub
  // 2. Return token to frontend
  
  // Since we can't do this client-side (would expose client secret), 
  // we'll return instructions
  return {
    success: false,
    error: 'OAuth callback received! In production, your backend would exchange the code for an access token. For now, please use the Personal Access Token method.',
  };
}

// Git State Management
export function loadGitState(projectId: string): ProjectGitState {
  const key = `git_state_${projectId}`;
  const stored = localStorage.getItem(key);
  
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to load git state');
    }
  }
  
  return {
    projectId,
    connected: false,
    currentBranch: 'main',
    branches: [{ name: 'main', lastCommit: '', isActive: true }],
    commits: [],
    stagedFiles: [],
    modifiedFiles: [],
    lastSync: 0,
    ahead: 0,
    behind: 0,
  };
}

export function saveGitState(state: ProjectGitState): void {
  const key = `git_state_${state.projectId}`;
  localStorage.setItem(key, JSON.stringify(state));
}

// Real GitHub API calls
export async function authenticateWithGitHub(token: string): Promise<{ success: boolean; username: string | null; user?: GitHubUser }> {
  try {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json',
      },
    });
    
    if (!response.ok) {
      return { success: false, username: null };
    }
    
    const data = await response.json();
    
    const user: GitHubUser = {
      login: data.login,
      avatarUrl: data.avatar_url,
      name: data.name || data.login,
      email: data.email || `${data.login}@users.noreply.github.com`,
    };
    
    saveGitHubUser(user);
    
    return { success: true, username: user.login, user };
  } catch (error) {
    console.error('GitHub authentication error:', error);
    return { success: false, username: null };
  }
}

export async function searchRepositories(token: string, query: string): Promise<GitHubRepo[]> {
  try {
    const searchQuery = query ? `user:@me ${query} in:name` : 'user:@me';
    const response = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(searchQuery)}&sort=updated&per_page=10`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );
    
    if (!response.ok) {
      throw new Error('Failed to search repositories');
    }
    
    const data = await response.json();
    
    return data.items.map((repo: any) => ({
      owner: repo.owner.login,
      name: repo.name,
      fullName: repo.full_name,
      url: repo.html_url,
      defaultBranch: repo.default_branch || 'main',
    }));
  } catch (error) {
    console.error('Repository search error:', error);
    return [];
  }
}

export async function createRepository(token: string, name: string, isPrivate: boolean): Promise<GitHubRepo> {
  try {
    const response = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        private: isPrivate,
        auto_init: true,
        description: 'Created with Argonaut Vision',
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create repository');
    }
    
    const repo = await response.json();
    
    return {
      owner: repo.owner.login,
      name: repo.name,
      fullName: repo.full_name,
      url: repo.html_url,
      defaultBranch: repo.default_branch || 'main',
    };
  } catch (error) {
    console.error('Repository creation error:', error);
    throw error;
  }
}

export async function fetchCommits(token: string, repo: GitHubRepo, branch: string): Promise<GitCommit[]> {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo.fullName}/commits?sha=${branch}&per_page=20`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch commits');
    }
    
    const data = await response.json();
    
    return data.map((commit: any) => ({
      sha: commit.sha,
      message: commit.commit.message,
      author: commit.commit.author.name,
      timestamp: new Date(commit.commit.author.date).getTime(),
      branch,
    }));
  } catch (error) {
    console.error('Fetch commits error:', error);
    return [];
  }
}

export async function pushCommit(
  token: string,
  repo: GitHubRepo,
  branch: string,
  message: string,
  files: Record<string, string>
): Promise<GitCommit> {
  try {
    // Note: This is a simplified version. A production implementation would:
    // 1. Get the current tree SHA
    // 2. Create blobs for each file
    // 3. Create a new tree
    // 4. Create a commit
    // 5. Update the branch reference
    
    // For now, we'll push files one by one using the Contents API
    // This works for small projects but isn't ideal for large ones
    
    const user = loadGitHubUser();
    
    for (const [path, content] of Object.entries(files)) {
      // Skip if path starts with / - normalize it
      const normalizedPath = path.startsWith('/') ? path.substring(1) : path;
      
      try {
        // Try to get the file to check if it exists
        const getResponse = await fetch(
          `https://api.github.com/repos/${repo.fullName}/contents/${normalizedPath}?ref=${branch}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/vnd.github.v3+json',
            },
          }
        );
        
        let sha: string | undefined;
        if (getResponse.ok) {
          const fileData = await getResponse.json();
          sha = fileData.sha;
        }
        
        // Create or update the file
        await fetch(
          `https://api.github.com/repos/${repo.fullName}/contents/${normalizedPath}`,
          {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/vnd.github.v3+json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message,
              content: btoa(unescape(encodeURIComponent(content))), // Base64 encode
              branch,
              ...(sha && { sha }),
            }),
          }
        );
      } catch (error) {
        console.error(`Error pushing file ${normalizedPath}:`, error);
      }
    }
    
    // Get the latest commit after push
    const commitsResponse = await fetch(
      `https://api.github.com/repos/${repo.fullName}/commits?sha=${branch}&per_page=1`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );
    
    if (commitsResponse.ok) {
      const [latestCommit] = await commitsResponse.json();
      return {
        sha: latestCommit.sha,
        message: latestCommit.commit.message,
        author: latestCommit.commit.author.name,
        timestamp: new Date(latestCommit.commit.author.date).getTime(),
        branch,
      };
    }
    
    // Fallback
    return {
      sha: generateSha(),
      message,
      author: user?.name || 'User',
      timestamp: Date.now(),
      branch,
    };
  } catch (error) {
    console.error('Push commit error:', error);
    throw error;
  }
}

export async function pullChanges(token: string, repo: GitHubRepo, branch: string): Promise<{
  commits: GitCommit[];
  files: Record<string, string>;
}> {
  try {
    // Fetch commits
    const commits = await fetchCommits(token, repo, branch);
    
    // Fetch repository tree to get all files
    const treeResponse = await fetch(
      `https://api.github.com/repos/${repo.fullName}/git/trees/${branch}?recursive=1`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );
    
    if (!treeResponse.ok) {
      throw new Error('Failed to fetch repository tree');
    }
    
    const treeData = await treeResponse.json();
    const files: Record<string, string> = {};
    
    // Fetch content for relevant files (tsx, ts, css, json, etc.)
    const fileExtensions = ['.tsx', '.ts', '.jsx', '.js', '.css', '.json', '.md'];
    const filesToFetch = treeData.tree.filter((item: any) => 
      item.type === 'blob' && fileExtensions.some(ext => item.path.endsWith(ext))
    );
    
    // Limit to prevent too many requests
    const limitedFiles = filesToFetch.slice(0, 50);
    
    for (const file of limitedFiles) {
      try {
        const contentResponse = await fetch(
          `https://api.github.com/repos/${repo.fullName}/contents/${file.path}?ref=${branch}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/vnd.github.v3+json',
            },
          }
        );
        
        if (contentResponse.ok) {
          const contentData = await contentResponse.json();
          if (contentData.content) {
            // Decode base64 content
            const content = decodeURIComponent(escape(atob(contentData.content.replace(/\n/g, ''))));
            files[`/${file.path}`] = content;
          }
        }
      } catch (error) {
        console.error(`Error fetching file ${file.path}:`, error);
      }
    }
    
    return { commits, files };
  } catch (error) {
    console.error('Pull changes error:', error);
    return {
      commits: [],
      files: {},
    };
  }
}

export async function createBranch(token: string, repo: GitHubRepo, branchName: string, fromBranch: string): Promise<void> {
  try {
    // Get the SHA of the from branch
    const branchResponse = await fetch(
      `https://api.github.com/repos/${repo.fullName}/git/ref/heads/${fromBranch}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      }
    );
    
    if (!branchResponse.ok) {
      throw new Error('Failed to get source branch');
    }
    
    const branchData = await branchResponse.json();
    const sha = branchData.object.sha;
    
    // Create the new branch
    await fetch(
      `https://api.github.com/repos/${repo.fullName}/git/refs`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ref: `refs/heads/${branchName}`,
          sha,
        }),
      }
    );
  } catch (error) {
    console.error('Create branch error:', error);
    throw error;
  }
}

export async function mergeBranch(token: string, repo: GitHubRepo, from: string, to: string): Promise<GitCommit> {
  try {
    const user = loadGitHubUser();
    
    // Create a merge commit
    const response = await fetch(
      `https://api.github.com/repos/${repo.fullName}/merges`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base: to,
          head: from,
          commit_message: `Merge ${from} into ${to}`,
        }),
      }
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to merge branches');
    }
    
    const mergeData = await response.json();
    
    return {
      sha: mergeData.sha,
      message: mergeData.commit.message,
      author: mergeData.commit.author.name,
      timestamp: new Date(mergeData.commit.author.date).getTime(),
      branch: to,
    };
  } catch (error) {
    console.error('Merge branch error:', error);
    throw error;
  }
}

// Utility functions
function generateSha(): string {
  return Array.from({ length: 40 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

export function detectChanges(
  originalFiles: Record<string, string>,
  currentFiles: Record<string, string>
): GitFileStatus[] {
  const changes: GitFileStatus[] = [];
  const allPaths = new Set([...Object.keys(originalFiles), ...Object.keys(currentFiles)]);
  
  for (const path of allPaths) {
    const wasPresent = path in originalFiles;
    const isPresent = path in currentFiles;
    
    if (!wasPresent && isPresent) {
      changes.push({ path, status: 'added' });
    } else if (wasPresent && !isPresent) {
      changes.push({ path, status: 'deleted' });
    } else if (wasPresent && isPresent && originalFiles[path] !== currentFiles[path]) {
      changes.push({ path, status: 'modified' });
    }
  }
  
  return changes;
}

// Git command executor for AI agent
export interface GitCommandResult {
  success: boolean;
  output: string;
  error?: string;
}

export async function executeGitCommand(
  command: string,
  state: ProjectGitState,
  files: Record<string, string>,
  token: string | null
): Promise<GitCommandResult> {
  const parts = command.trim().split(/\s+/);
  const cmd = parts[0];
  
  if (cmd !== 'git') {
    return { success: false, output: '', error: 'Not a git command' };
  }
  
  const subCmd = parts[1];
  
  try {
    switch (subCmd) {
      case 'status':
        return handleGitStatus(state);
      case 'branch':
        return handleGitBranch(parts.slice(2), state);
      case 'checkout':
        return handleGitCheckout(parts.slice(2), state);
      case 'commit':
        return handleGitCommit(parts.slice(2), state);
      case 'push':
        return handleGitPush(state, token);
      case 'pull':
        return handleGitPull(state, token);
      case 'log':
        return handleGitLog(state);
      case 'add':
        return handleGitAdd(parts.slice(2), state, files);
      default:
        return { success: false, output: '', error: `Unknown git command: ${subCmd}` };
    }
  } catch (error) {
    return { success: false, output: '', error: String(error) };
  }
}

function handleGitStatus(state: ProjectGitState): GitCommandResult {
  let output = `On branch ${state.currentBranch}\n`;
  
  if (state.ahead > 0) {
    output += `Your branch is ahead of 'origin/${state.currentBranch}' by ${state.ahead} commit(s).\n`;
  }
  
  if (state.modifiedFiles.length === 0) {
    output += 'nothing to commit, working tree clean\n';
  } else {
    output += '\nChanges not staged for commit:\n';
    state.modifiedFiles.forEach(file => {
      output += `  ${file.status}: ${file.path}\n`;
    });
  }
  
  return { success: true, output };
}

function handleGitBranch(args: string[], state: ProjectGitState): GitCommandResult {
  let output = '';
  state.branches.forEach(branch => {
    output += `${branch.isActive ? '* ' : '  '}${branch.name}\n`;
  });
  return { success: true, output };
}

function handleGitCheckout(args: string[], state: ProjectGitState): GitCommandResult {
  const branchName = args[0];
  if (!branchName) {
    return { success: false, output: '', error: 'Branch name required' };
  }
  
  const branch = state.branches.find(b => b.name === branchName);
  if (!branch) {
    return { success: false, output: '', error: `Branch '${branchName}' not found` };
  }
  
  return { success: true, output: `Switched to branch '${branchName}'` };
}

function handleGitCommit(args: string[], state: ProjectGitState): GitCommandResult {
  const message = args.join(' ').replace(/-m\s*["']?|["']$/g, '');
  if (!message) {
    return { success: false, output: '', error: 'Commit message required' };
  }
  
  return { success: true, output: `[${state.currentBranch} ${generateSha().substring(0, 7)}] ${message}` };
}

function handleGitPush(state: ProjectGitState, token: string | null): GitCommandResult {
  if (!state.connected || !state.repo) {
    return { success: false, output: '', error: 'No remote repository configured' };
  }
  
  return { success: true, output: `Pushing to ${state.repo.fullName}...\nDone.` };
}

function handleGitPull(state: ProjectGitState, token: string | null): GitCommandResult {
  if (!state.connected || !state.repo) {
    return { success: false, output: '', error: 'No remote repository configured' };
  }
  
  return { success: true, output: `Pulling from ${state.repo.fullName}...\nAlready up to date.` };
}

function handleGitLog(state: ProjectGitState): GitCommandResult {
  let output = '';
  state.commits.slice(0, 10).forEach(commit => {
    output += `commit ${commit.sha}\n`;
    output += `Author: ${commit.author}\n`;
    output += `Date: ${new Date(commit.timestamp).toISOString()}\n\n`;
    output += `    ${commit.message}\n\n`;
  });
  return { success: true, output: output || 'No commits yet' };
}

function handleGitAdd(args: string[], state: ProjectGitState, files: Record<string, string>): GitCommandResult {
  const filePath = args[0];
  if (!filePath) {
    return { success: false, output: '', error: 'File path required' };
  }
  
  if (filePath === '.') {
    return { success: true, output: 'Added all files to staging area' };
  }
  
  if (!(filePath in files)) {
    return { success: false, output: '', error: `File '${filePath}' not found` };
  }
  
  return { success: true, output: `Added ${filePath} to staging area` };
}
