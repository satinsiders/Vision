import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Key, Database, Trash2, CheckCircle2, XCircle, UserCircle, Github } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { User } from '../lib/auth';
import { GitHubUser } from '../lib/github';
import { AccountSettings } from './AccountSettings';
import { GitHubSettings } from './GitHubSettings';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openAiKey: string | null;
  supabaseConfig: { url: string; anonKey: string } | null;
  onUpdateOpenAiKey: (key: string) => void;
  onUpdateSupabase: (url: string, anonKey: string) => void;
  onClearOpenAiKey: () => void;
  onClearSupabase: () => void;
  user: User;
  onUserUpdate: (user: User) => void;
  onLogout: () => void;
  githubUser: GitHubUser | null;
  onGitHubConnect: (token: string, user: GitHubUser) => void;
  onGitHubDisconnect: () => void;
}

export function SettingsDialog({
  open,
  onOpenChange,
  openAiKey,
  supabaseConfig,
  onUpdateOpenAiKey,
  onUpdateSupabase,
  onClearOpenAiKey,
  onClearSupabase,
  user,
  onUserUpdate,
  onLogout,
  githubUser,
  onGitHubConnect,
  onGitHubDisconnect,
}: SettingsDialogProps) {
  const [newOpenAiKey, setNewOpenAiKey] = useState('');
  const [newSupabaseUrl, setNewSupabaseUrl] = useState('');
  const [newSupabaseKey, setNewSupabaseKey] = useState('');

  useEffect(() => {
    if (open) {
      setNewOpenAiKey(openAiKey || '');
      setNewSupabaseUrl(supabaseConfig?.url || '');
      setNewSupabaseKey(supabaseConfig?.anonKey || '');
    }
  }, [open, openAiKey, supabaseConfig]);

  const handleSaveOpenAi = () => {
    if (newOpenAiKey.trim()) {
      onUpdateOpenAiKey(newOpenAiKey.trim());
      toast.success('OpenAI API key updated');
    }
  };

  const handleSaveSupabase = () => {
    if (newSupabaseUrl.trim() && newSupabaseKey.trim()) {
      onUpdateSupabase(newSupabaseUrl.trim(), newSupabaseKey.trim());
      toast.success('Supabase configuration updated');
    }
  };

  const handleClearOpenAi = () => {
    onClearOpenAiKey();
    setNewOpenAiKey('');
    toast.success('OpenAI API key cleared');
  };

  const handleClearSupabase = () => {
    onClearSupabase();
    setNewSupabaseUrl('');
    setNewSupabaseKey('');
    toast.success('Supabase configuration cleared');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Manage your API keys and integrations
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="account" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="account">
              <UserCircle className="size-4 mr-2" />
              Account
            </TabsTrigger>
            <TabsTrigger value="openai">
              <Key className="size-4 mr-2" />
              OpenAI
            </TabsTrigger>
            <TabsTrigger value="supabase">
              <Database className="size-4 mr-2" />
              Supabase
            </TabsTrigger>
            <TabsTrigger value="github">
              <Github className="size-4 mr-2" />
              GitHub
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto pt-4">
            <TabsContent value="account" className="space-y-4 mt-0">
              <AccountSettings
                user={user}
                onUserUpdate={onUserUpdate}
                onLogout={onLogout}
              />
            </TabsContent>

            <TabsContent value="openai" className="space-y-4 mt-0">
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                {openAiKey ? (
                  <>
                    <CheckCircle2 className="size-4 text-green-600" />
                    <span className="text-sm">API key configured</span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-muted-foreground" />
                    <span className="text-sm">No API key set</span>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="openai-key">API Key</Label>
                <Input
                  id="openai-key"
                  type="password"
                  placeholder="sk-..."
                  value={newOpenAiKey}
                  onChange={(e) => setNewOpenAiKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Get your API key from{' '}
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    platform.openai.com
                  </a>
                </p>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSaveOpenAi} disabled={!newOpenAiKey.trim()}>
                  Save Key
                </Button>
                {openAiKey && (
                  <Button variant="destructive" onClick={handleClearOpenAi}>
                    <Trash2 className="size-4 mr-2" />
                    Clear Key
                  </Button>
                )}
              </div>

              <div className="rounded-lg bg-blue-50 dark:bg-blue-950/20 p-4 space-y-2 text-sm">
                <p className="font-medium text-blue-900 dark:text-blue-100">Using model: gpt-4o-mini</p>
                <p className="text-blue-700 dark:text-blue-300">
                  Your API key is stored locally in your browser and never sent to Figma's servers.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="supabase" className="space-y-4 mt-0">
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                {supabaseConfig ? (
                  <>
                    <CheckCircle2 className="size-4 text-green-600" />
                    <span className="text-sm">Supabase connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-muted-foreground" />
                    <span className="text-sm">Not connected</span>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="supabase-url">Project URL</Label>
                <Input
                  id="supabase-url"
                  type="url"
                  placeholder="https://your-project.supabase.co"
                  value={newSupabaseUrl}
                  onChange={(e) => setNewSupabaseUrl(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="supabase-anon-key">Anon/Public Key</Label>
                <Input
                  id="supabase-anon-key"
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={newSupabaseKey}
                  onChange={(e) => setNewSupabaseKey(e.target.value)}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSaveSupabase}
                  disabled={!newSupabaseUrl.trim() || !newSupabaseKey.trim()}
                >
                  Save Configuration
                </Button>
                {supabaseConfig && (
                  <Button variant="destructive" onClick={handleClearSupabase}>
                    <Trash2 className="size-4 mr-2" />
                    Disconnect
                  </Button>
                )}
              </div>

              <div className="rounded-lg bg-purple-50 dark:bg-purple-950/20 p-4 space-y-2 text-sm">
                <p className="font-medium text-purple-900 dark:text-purple-100">
                  Enable backend features
                </p>
                <ul className="list-disc list-inside text-purple-700 dark:text-purple-300 space-y-1">
                  <li>User authentication</li>
                  <li>Database storage</li>
                  <li>Real-time subscriptions</li>
                  <li>File storage</li>
                </ul>
              </div>
            </TabsContent>

            <TabsContent value="github" className="space-y-4 mt-0">
              <GitHubSettings
                githubUser={githubUser}
                onGitHubConnect={onGitHubConnect}
                onGitHubDisconnect={onGitHubDisconnect}
              />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
