import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Database, ExternalLink } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface SupabaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnect: (url: string, anonKey: string) => void;
  currentConfig?: { url: string; anonKey: string };
}

export function SupabaseDialog({ open, onOpenChange, onConnect, currentConfig }: SupabaseDialogProps) {
  const [url, setUrl] = useState(currentConfig?.url || '');
  const [anonKey, setAnonKey] = useState(currentConfig?.anonKey || '');

  const handleConnect = () => {
    if (!url.trim() || !anonKey.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    if (!url.includes('supabase.co')) {
      toast.error('Please enter a valid Supabase project URL');
      return;
    }

    onConnect(url.trim(), anonKey.trim());
    toast.success('Supabase connected successfully!');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="size-5" />
            Connect to Supabase
          </DialogTitle>
          <DialogDescription>
            Connect your Supabase project to enable backend functionality, authentication, and database features.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="supabase-url">Project URL</Label>
            <Input
              id="supabase-url"
              type="url"
              placeholder="https://your-project.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="supabase-key">Anon/Public Key</Label>
            <Input
              id="supabase-key"
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
            />
          </div>
          
          <div className="rounded-lg bg-muted p-3 space-y-2 text-sm">
            <p className="font-medium">Where to find these values:</p>
            <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
              <li>Go to your Supabase dashboard</li>
              <li>Select your project</li>
              <li>Navigate to Settings → API</li>
              <li>Copy the Project URL and anon/public key</li>
            </ol>
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline inline-flex items-center gap-1 mt-2"
            >
              Open Supabase Dashboard
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConnect} disabled={!url.trim() || !anonKey.trim()}>
            Connect Project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
