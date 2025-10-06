import { Sparkles, Settings, Moon, Sun, Database, Download, Folder, Github, LogOut, User as UserIcon } from 'lucide-react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from './ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { GitHubUser } from '../lib/github';
import { User } from '../lib/auth';
import argonautLogo from 'figma:asset/8c3e39355636af4227161e01fc34abb344494520.png';

interface HeaderProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
  onExportCode: () => void;
  onOpenDirectory?: () => void;
  onLogout?: () => void;
  user: User;
  githubUser?: GitHubUser | null;
}

export function Header({ isDarkMode, onToggleDarkMode, onOpenSettings, onExportCode, onOpenDirectory, onLogout, user, githubUser }: HeaderProps) {
  return (
    <header className="h-12 border-b border-border bg-background flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <img src={argonautLogo} alt="Argonaut Vision" className="h-5 w-5" />
          <div className="flex items-center gap-1.5">
            <span className="tracking-tight text-[19px]" style={{ fontFamily: 'system-ui, -apple-system, sans-serif', letterSpacing: '-0.015em' }}>Argonaut</span>
            <span className="tracking-tight text-[19px]" style={{ fontFamily: 'system-ui, -apple-system, sans-serif', letterSpacing: '-0.015em' }}>Vision</span>
          </div>
        </div>
        {onOpenDirectory && (
          <>
            <div className="h-4 w-px bg-border" />
            <Button variant="ghost" size="sm" onClick={onOpenDirectory} className="h-7">
              <Folder className="size-4 mr-1" />
              All Projects
            </Button>
          </>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <Avatar className="size-6">
                {githubUser && <AvatarImage src={githubUser.avatarUrl} alt={user.name} />}
                <AvatarFallback>
                  <UserIcon className="size-4" />
                </AvatarFallback>
              </Avatar>
              <span className="text-sm">{user.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings className="size-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onExportCode}>
              <Download className="size-4 mr-2" />
              Export Code
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onToggleDarkMode}>
              {isDarkMode ? (
                <>
                  <Sun className="size-4 mr-2" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="size-4 mr-2" />
                  Dark Mode
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {onLogout && (
              <DropdownMenuItem onClick={onLogout}>
                <LogOut className="size-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
