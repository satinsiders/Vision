import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { GitHubRepo, searchRepositories, createRepository, loadGitHubUser } from '../lib/github';
import { Github, Search, Plus, Loader2, ExternalLink, Check } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Card } from './ui/card';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';

interface GitHubDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnect: (repo: GitHubRepo) => void;
  token: string | null;
  onSaveToken: (token: string) => void;
  projectName?: string;
}

export function GitHubDialog({ open, onOpenChange, onConnect, token, projectName }: GitHubDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GitHubRepo[]>([]);
  
  const [newRepoName, setNewRepoName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  
  const githubUser = loadGitHubUser();

  const handleSearch = async () => {
    if (!token || !searchQuery) return;

    setIsSearching(true);
    try {
      const results = await searchRepositories(token, searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search repositories:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleCreateRepo = async () => {
    if (!token || !newRepoName) return;

    setIsCreating(true);
    try {
      const repo = await createRepository(token, newRepoName, isPrivate);
      onConnect(repo);
      onOpenChange(false);
      // Reset state
      setNewRepoName('');
      setIsPrivate(false);
    } catch (error) {
      console.error('Failed to create repository:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSelectRepo = (repo: GitHubRepo) => {
    onConnect(repo);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Github className="size-5" />
            Connect Repository to Project
          </DialogTitle>
          <DialogDescription className="space-y-2">
            {projectName && (
              <div className="text-foreground">
                Project: <strong>{projectName}</strong>
              </div>
            )}
            {githubUser && (
              <div className="flex items-center gap-2">
                <Check className="size-4 text-green-600" />
                Signed in as <strong>{githubUser.username}</strong>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Tabs defaultValue="existing" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="existing">Select Existing Repo</TabsTrigger>
              <TabsTrigger value="new">Create New Repo</TabsTrigger>
            </TabsList>

            <TabsContent value="existing" className="space-y-4 mt-4">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search your repositories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="pl-9"
                  />
                </div>
                <Button onClick={handleSearch} disabled={isSearching || !searchQuery}>
                  {isSearching ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    'Search'
                  )}
                </Button>
              </div>

              <ScrollArea className="h-[300px] rounded-lg border">
                {searchResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[300px] text-center p-8 text-muted-foreground">
                    <Github className="size-12 mb-4 opacity-50" />
                    <p>Search for your repositories</p>
                    <p className="text-xs mt-1">Enter a repository name and click Search</p>
                  </div>
                ) : (
                  <div className="p-2 space-y-2">
                    {searchResults.map((repo) => (
                      <Card
                        key={repo.fullName}
                        className="p-4 hover:bg-accent transition-colors cursor-pointer"
                        onClick={() => handleSelectRepo(repo)}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <div className="font-medium truncate">{repo.fullName}</div>
                            </div>
                            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {repo.defaultBranch}
                              </Badge>
                              <span>Default branch</span>
                            </div>
                          </div>
                          <Button 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectRepo(repo);
                            }}
                          >
                            Connect
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="new" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                  <p className="text-sm">
                    <strong>Quick Setup</strong>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    We'll create a new repository and push your current project files to it automatically.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="repoName">Repository Name</Label>
                  <Input
                    id="repoName"
                    placeholder={projectName?.toLowerCase().replace(/\s+/g, '-') || 'my-awesome-app'}
                    value={newRepoName}
                    onChange={(e) => setNewRepoName(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Use lowercase letters, numbers, and hyphens
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="private">Private Repository</Label>
                    <p className="text-xs text-muted-foreground">
                      Only you and collaborators can see this repo
                    </p>
                  </div>
                  <Switch
                    id="private"
                    checked={isPrivate}
                    onCheckedChange={setIsPrivate}
                  />
                </div>

                <Button
                  onClick={handleCreateRepo}
                  disabled={isCreating || !newRepoName}
                  className="w-full"
                  size="lg"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Creating Repository...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4 mr-2" />
                      Create Repository & Connect
                    </>
                  )}
                </Button>

                <div className="text-xs text-muted-foreground space-y-1 bg-muted/30 p-3 rounded-lg">
                  <p><strong>What happens next:</strong></p>
                  <ul className="ml-4 space-y-0.5">
                    <li>• Creates repository on GitHub</li>
                    <li>• Connects it to this project</li>
                    <li>• Your files are ready to commit & push</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
