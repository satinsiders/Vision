/**
 * Simple Tool Executor - Executes AI tool calls
 * 
 * Handles: view_file, write_file, edit_file, delete_file, search_files, think
 */

export class SimpleToolExecutor {
  constructor(
    private getFiles: () => Record<string, string>,
    private onFilesChange: (files: Record<string, string>) => void
  ) {}

  /**
   * Execute a tool and return JSON result
   */
  async execute(toolName: string, args: any): Promise<string> {
    try {
      let result: any;

      switch (toolName) {
        case 'view_file':
          result = this.viewFile(args);
          break;
        case 'write_file':
          result = this.writeFile(args);
          break;
        case 'edit_file':
          result = this.editFile(args);
          break;
        case 'delete_file':
          result = this.deleteFile(args);
          break;
        case 'search_files':
          result = this.searchFiles(args);
          break;
        case 'think':
          result = { success: true, result: `Thinking: ${args.thought}` };
          break;
        default:
          result = { success: false, error: `Unknown tool: ${toolName}` };
      }

      return JSON.stringify(result);
    } catch (error) {
      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Tool execution failed'
      });
    }
  }

  /**
   * Normalize file paths (remove leading slash for storage)
   */
  private normalizePath(path: string): string {
    return path.startsWith('/') ? path.slice(1) : path;
  }

  /**
   * View file contents
   */
  private viewFile(args: { path: string }): any {
    const { path } = args;
    const normalized = this.normalizePath(path);
    const files = this.getFiles();
    
    // Try both with and without leading slash
    const content = files[normalized] || files[path];

    if (!content) {
      // Check if it's a directory request
      if (path === '/' || path === '') {
        const fileList = Object.keys(files).join('\n');
        return {
          success: true,
          result: `Files:\n${fileList}`
        };
      }
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    // Add line numbers
    const lines = content.split('\n');
    const numbered = lines.map((line, i) => `${i + 1}: ${line}`).join('\n');

    return {
      success: true,
      result: numbered
    };
  }

  /**
   * Write/create a file
   */
  private writeFile(args: { path: string; content: string }): any {
    const { path, content } = args;
    const normalized = this.normalizePath(path);

    console.log('[ToolExecutor] Writing file:', normalized, 'Size:', content?.length || 0, 'bytes');

    // Prevent deleting App.tsx
    if (normalized === 'App.tsx' && !this.getFiles()[normalized] && !content) {
      return {
        success: false,
        error: 'Cannot delete entrypoint file'
      };
    }

    const files = this.getFiles();
    const newFiles = { ...files, [normalized]: content };
    
    console.log('[ToolExecutor] Current files:', Object.keys(files));
    console.log('[ToolExecutor] New files after write:', Object.keys(newFiles));
    
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Created/updated ${normalized} (${content.length} bytes)`
    };
  }

  /**
   * Edit a file by replacing text
   */
  private editFile(args: { path: string; old_text: string; new_text: string }): any {
    const { path, old_text, new_text } = args;
    const normalized = this.normalizePath(path);
    const files = this.getFiles();
    
    const content = files[normalized] || files[path];

    if (!content) {
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    if (!content.includes(old_text)) {
      return {
        success: false,
        error: 'old_text not found in file. Use view_file first to see current content.'
      };
    }

    // Check if old_text appears multiple times
    const occurrences = content.split(old_text).length - 1;
    if (occurrences > 1) {
      return {
        success: false,
        error: `old_text appears ${occurrences} times in file. Make it more specific to be unique.`
      };
    }

    const newContent = content.replace(old_text, new_text);
    const newFiles = { ...files, [normalized]: newContent };
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Edited ${normalized}`
    };
  }

  /**
   * Delete a file
   */
  private deleteFile(args: { path: string }): any {
    const { path } = args;
    const normalized = this.normalizePath(path);

    if (normalized === 'App.tsx') {
      return {
        success: false,
        error: 'Cannot delete entrypoint file'
      };
    }

    const files = this.getFiles();
    
    if (!files[normalized] && !files[path]) {
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    const newFiles = { ...files };
    delete newFiles[normalized];
    delete newFiles[path]; // Also try with leading slash
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Deleted ${normalized}`
    };
  }

  /**
   * Search for text in files
   */
  private searchFiles(args: { pattern: string; file_pattern?: string }): any {
    const { pattern, file_pattern } = args;
    const files = this.getFiles();
    const results: string[] = [];

    const regex = new RegExp(pattern, 'gi');

    for (const [filePath, content] of Object.entries(files)) {
      // Apply file pattern filter if provided
      if (file_pattern && !this.matchesPattern(filePath, file_pattern)) {
        continue;
      }

      const matches = content.match(regex);
      if (matches && matches.length > 0) {
        results.push(`${filePath}: ${matches.length} match(es)`);
      }
    }

    if (results.length === 0) {
      return {
        success: true,
        result: `No matches found for "${pattern}"`
      };
    }

    return {
      success: true,
      result: results.join('\n')
    };
  }

  /**
   * Check if a path matches a glob pattern
   */
  private matchesPattern(path: string, pattern: string): boolean {
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${regexPattern}$`).test(path);
  }
}
