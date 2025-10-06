import { X, Plus, Edit2 } from 'lucide-react';
import { Button } from './ui/button';
import { Project } from '../lib/projectManager';
import { useState } from 'react';
import { Input } from './ui/input';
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

interface ProjectTabsProps {
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onCloseProject: (projectId: string) => void;
  onRenameProject: (projectId: string, newName: string) => void;
}

export function ProjectTabs({
  projects,
  activeProjectId,
  onSelectProject,
  onNewProject,
  onCloseProject,
  onRenameProject,
}: ProjectTabsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [closingId, setClosingId] = useState<string | null>(null);

  const handleStartEdit = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const handleSaveEdit = () => {
    if (editingId && editingName.trim()) {
      onRenameProject(editingId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleCloseClick = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setClosingId(projectId);
  };

  const handleConfirmClose = () => {
    if (closingId) {
      onCloseProject(closingId);
    }
    setClosingId(null);
  };

  return (
    <>
      <div className="flex items-center gap-1 px-2 bg-muted/30 border-b border-border overflow-x-auto">
        {projects.map((project) => (
          <div
            key={project.id}
            onClick={() => onSelectProject(project.id)}
            className={`group flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-accent transition-colors border-b-2 ${
              activeProjectId === project.id
                ? 'border-primary bg-background'
                : 'border-transparent'
            }`}
          >
            {editingId === project.id ? (
              <Input
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                  if (e.key === 'Escape') handleCancelEdit();
                }}
                onBlur={handleSaveEdit}
                className="h-6 w-32 text-sm"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <span className="text-sm whitespace-nowrap">{project.name}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={(e) => handleStartEdit(project, e)}
                  >
                    <Edit2 className="size-3" />
                  </Button>
                  {projects.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 w-5 p-0 hover:bg-destructive/10"
                      onClick={(e) => handleCloseClick(project.id, e)}
                    >
                      <X className="size-3" />
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}

        <Button
          variant="ghost"
          size="sm"
          onClick={onNewProject}
          className="h-8 px-2 shrink-0"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <AlertDialog open={!!closingId} onOpenChange={(open) => !open && setClosingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close Project?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to close this project? All unsaved changes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmClose}>
              Close Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}