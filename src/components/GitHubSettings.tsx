import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Separator } from './ui/separator';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Github } from 'lucide-react';
import { GitHubUser, authenticateWithGitHub, saveGitHubToken, saveGitHubUser, clearGitHubToken, clearGitHubUser } from '../lib/github';
import { toast } from 'sonner@2.0.3';

interface GitHubSettingsProps {
  githubUser: GitHubUser | null;
  onGitHubConnect: (token: string, user: GitHubUser) => void;
  onGitHubDisconnect: () => void;
}

export function GitHubSettings({
  githubUser,
  onGitHubConnect,
  onGitHubDisconnect,
}: GitHubSettingsProps) {
  const [githubToken, setGithubToken] = useState('');
  const [isConnectingGitHub, setIsConnectingGitHub] = useState(false);

  const handleConnectGitHub = async () => {
    if (!githubToken.trim()) {
      toast.error('Please enter a GitHub Personal Access Token');
      return;
    }

    setIsConnectingGitHub(true);
    try {
      const result = await authenticateWithGitHub(githubToken);
      
      if (result.success && result.username && result.user) {
        saveGitHubToken(githubToken);
        saveGitHubUser(result.user);
        onGitHubConnect(githubToken, result.user);
        toast.success(`Connected to GitHub as ${result.username}`);
        setGithubToken('');
      } else {
        toast.error('Invalid GitHub token. Please check and try again.');
      }
    } catch (error) {
      toast.error('Failed to connect to GitHub');
    } finally {
      setIsConnectingGitHub(false);
    }
  };

  const handleDisconnectGitHub = () => {
    clearGitHubToken();
    clearGitHubUser();
    onGitHubDisconnect();
    toast.success('Disconnected from GitHub');
  };

  return (
    <div className="space-y-4">
      {githubUser ? (
        <Card>
          <CardHeader>
            <CardTitle>Connected to GitHub</CardTitle>
            <CardDescription>
              You can now push/pull code and manage repositories
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border">
              <img
                src={githubUser.avatarUrl}
                alt={githubUser.login}
                className="h-10 w-10 rounded-full"
              />
              <div className="flex-1">
                <p className="font-medium">{githubUser.name || githubUser.login}</p>
                <p className="text-sm text-muted-foreground">@{githubUser.login}</p>
              </div>
            </div>

            <Separator />

            <Button
              variant="destructive"
              onClick={handleDisconnectGitHub}
            >
              <Github className="h-4 w-4 mr-2" />
              Disconnect GitHub
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Connect GitHub</CardTitle>
            <CardDescription>
              Link your GitHub account to enable repository management
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg border border-border">
              <p className="text-sm mb-2">
                <strong>Why connect GitHub?</strong>
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• Push and pull code from your repositories</li>
                <li>• Create and manage branches</li>
                <li>• Commit changes with version control</li>
                <li>• Collaborate with your team</li>
              </ul>
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="github-token">Personal Access Token</Label>
                <Input
                  id="github-token"
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxx"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  disabled={isConnectingGitHub}
                />
                <p className="text-xs text-muted-foreground">
                  Need a token?{' '}
                  <a
                    href="https://github.com/settings/tokens/new?scopes=repo,user"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-vision-accent hover:underline"
                  >
                    Create one on GitHub
                  </a>
                </p>
              </div>

              <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                <p className="text-xs text-muted-foreground">
                  <strong>Required scopes:</strong> repo, user
                </p>
              </div>

              <Button
                onClick={handleConnectGitHub}
                disabled={isConnectingGitHub || !githubToken.trim()}
                className="w-full"
              >
                <Github className="h-4 w-4 mr-2" />
                {isConnectingGitHub ? 'Connecting...' : 'Connect GitHub'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
