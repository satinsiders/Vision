import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from 'lucide-react';
import { useState } from 'react';

interface FileItem {
  name: string;
  type: 'file' | 'folder';
  path?: string; // Full path for files
  children?: FileItem[];
}

const mockFiles: FileItem[] = [
  {
    name: 'components',
    type: 'folder',
    children: [
      { name: 'Header.tsx', type: 'file' },
      { name: 'Hero.tsx', type: 'file' },
      { name: 'Features.tsx', type: 'file' },
      {
        name: 'ui',
        type: 'folder',
        children: [
          { name: 'button.tsx', type: 'file' },
          { name: 'card.tsx', type: 'file' },
          { name: 'dialog.tsx', type: 'file' },
        ],
      },
    ],
  },
  {
    name: 'styles',
    type: 'folder',
    children: [{ name: 'globals.css', type: 'file' }],
  },
  { name: 'App.tsx', type: 'file' },
];

interface FileTreeItemProps {
  item: FileItem;
  depth?: number;
  selectedFile: string | null;
  onFileClick: (filename: string) => void;
}

function FileTreeItem({ item, depth = 0, selectedFile, onFileClick }: FileTreeItemProps) {
  const [isOpen, setIsOpen] = useState(depth === 0);
  // For files, compare against the full path; for folders, just the name
  const isSelected = item.type === 'file' 
    ? (selectedFile === item.path || selectedFile === item.name)
    : false;

  const handleClick = () => {
    if (item.type === 'folder') {
      setIsOpen(!isOpen);
    } else {
      // Pass the full path for files
      onFileClick(item.path || item.name);
    }
  };

  return (
    <div>
      <div
        className={`flex items-center gap-1 px-2 py-1 hover:bg-accent cursor-pointer text-sm ${
          isSelected ? 'bg-accent' : ''
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={handleClick}
      >
        {item.type === 'folder' && (
          <span className="text-muted-foreground">
            {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </span>
        )}
        {item.type === 'folder' ? (
          isOpen ? (
            <FolderOpen className="size-4 text-blue-500" />
          ) : (
            <Folder className="size-4 text-blue-500" />
          )
        ) : (
          <File className="size-4 text-muted-foreground" />
        )}
        <span>{item.name}</span>
      </div>
      {item.type === 'folder' && isOpen && item.children?.map((child) => (
        <FileTreeItem
          key={child.name}
          item={child}
          depth={depth + 1}
          selectedFile={selectedFile}
          onFileClick={onFileClick}
        />
      ))}
    </div>
  );
}

interface FileExplorerProps {
  selectedFile: string | null;
  onFileClick: (filename: string) => void;
  files: Record<string, string>;
}

function buildFileTree(files: Record<string, string>): FileItem[] {
  const tree: FileItem[] = [];
  const folderMap = new Map<string, FileItem>();

  Object.keys(files).forEach((filePath) => {
    // Normalize path: remove leading slash if present
    const normalizedPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
    const parts = normalizedPath.split('/').filter(p => p); // Remove empty parts
    
    if (parts.length === 0) return; // Skip empty paths
    
    if (parts.length === 1) {
      // Root level file
      tree.push({ 
        name: parts[0], 
        type: 'file',
        path: filePath // Store original path
      });
    } else {
      // File in a folder
      let currentLevel = tree;
      
      for (let i = 0; i < parts.length - 1; i++) {
        const folderName = parts[i];
        const folderPath = parts.slice(0, i + 1).join('/');
        
        let folder = folderMap.get(folderPath);
        
        if (!folder) {
          folder = {
            name: folderName,
            type: 'folder',
            children: [],
          };
          folderMap.set(folderPath, folder);
          currentLevel.push(folder);
        }
        
        currentLevel = folder.children!;
      }
      
      // Add the file with full path
      currentLevel.push({
        name: parts[parts.length - 1],
        type: 'file',
        path: filePath // Store original path
      });
    }
  });

  return tree;
}

export function FileExplorer({ selectedFile, onFileClick, files }: FileExplorerProps) {
  const fileTree = buildFileTree(files);

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-3 py-2 border-b border-border">
        <span className="text-sm font-medium">Files</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {fileTree.map((item) => (
          <FileTreeItem
            key={item.name}
            item={item}
            selectedFile={selectedFile}
            onFileClick={onFileClick}
          />
        ))}
      </div>
    </div>
  );
}
