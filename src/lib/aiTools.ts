// AI Tools System - mirrors the capabilities of the Figma Make AI assistant

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, any>;
    required: string[];
  };
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  success: boolean;
  result?: any;
  error?: string;
}

// Complete tool definitions matching the AI assistant's capabilities
export const AVAILABLE_TOOLS: ToolDefinition[] = [
  {
    name: 'view_tool',
    description: '📖 Read Files - Like opening a document to see what\'s inside. The AI uses this to read your code before making changes.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Which file or folder to look at'
        },
        offset: {
          type: 'number',
          description: 'Skip to a specific part of the file'
        },
        limit: {
          type: 'number',
          description: 'Only show a certain amount of content'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'write_tool',
    description: '✏️ Create or Rewrite Files - Like writing a brand new document from scratch. Perfect for creating new features or completely redesigning something.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Where to create or update the file'
        },
        file_text: {
          type: 'string',
          description: 'Everything you want the file to contain'
        }
      },
      required: ['path', 'file_text']
    }
  },
  {
    name: 'edit_tool',
    description: '🔧 Make Quick Edits - Like using find-and-replace in a Word document. Changes just one specific part without touching the rest.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Which file to make changes in'
        },
        old_str: {
          type: 'string',
          description: 'The exact text you want to change'
        },
        new_str: {
          type: 'string',
          description: 'What to replace it with'
        }
      },
      required: ['path', 'old_str', 'new_str']
    }
  },
  {
    name: 'delete_tool',
    description: '🗑️ Delete Files - Like moving a file to the trash. Removes files you don\'t need anymore from your project.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Which file to remove'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'file_search',
    description: '🔍 Search All Files - Like using Ctrl+F across your entire project. Finds every place a specific word or phrase appears.',
    parameters: {
      type: 'object',
      properties: {
        content_pattern: {
          type: 'string',
          description: 'What text to search for'
        },
        name_pattern: {
          type: 'string',
          description: 'Only search in files with certain names'
        },
        case_sensitive: {
          type: 'boolean',
          description: 'Whether UPPERCASE and lowercase should be different'
        },
        max_results: {
          type: 'number',
          description: 'Maximum number of results to show'
        },
        context_lines: {
          type: 'number',
          description: 'How much surrounding text to show'
        }
      },
      required: ['content_pattern']
    }
  },
  {
    name: 'think',
    description: '💭 Think Out Loud - Like showing your work on a math problem. The AI explains its reasoning so you understand how it\'s solving your request.',
    parameters: {
      type: 'object',
      properties: {
        thought: {
          type: 'string',
          description: 'What the AI is thinking about'
        }
      },
      required: ['thought']
    }
  },
  {
    name: 'supabase_connect',
    description: '💾 Add Database Storage - Like adding a filing cabinet to your app. Lets you save user data, create accounts, and store information permanently.',
    parameters: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'unsplash_tool',
    description: '📸 Find Free Photos - Like searching Google Images, but guaranteed free to use. Perfect for adding professional photos to your app.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Describe what kind of photo you want (e.g. "sunset beach")'
        }
      },
      required: ['query']
    }
  }
];

// Tool execution functions (client-side implementations)
export class ToolExecutor {
  constructor(
    private getFiles: () => Record<string, string>,
    private onFilesChange: (files: Record<string, string>) => void,
    private onThink?: (thought: string) => void
  ) {}

  // Main execute method used by ChatInterface
  async execute(toolName: string, args: any): Promise<ToolResult> {
    return this.executeTool({ name: toolName, arguments: args });
  }

  async executeTool(toolCall: ToolCall): Promise<ToolResult> {
    const toolName = toolCall.name;
    const args = toolCall.arguments;
    
    switch (toolName) {
      case 'view_file':
      case 'view_tool':
        return this.viewTool(args);
      case 'write_file':
      case 'write_tool':
        return this.writeTool(args);
      case 'edit_file':
      case 'edit_tool':
        return this.editTool(args);
      case 'delete_file':
      case 'delete_tool':
        return this.deleteTool(args);
      case 'search_files':
      case 'file_search':
        return this.fileSearch(args);
      case 'think':
        return this.think(args);
      case 'search_images':
      case 'unsplash_tool':
        return this.unsplashTool(args);
      default:
        return {
          success: false,
          error: `Unknown tool: ${toolName}`
        };
    }
  }

  // Helper to normalize file paths (remove leading slash)
  private normalizePath(path: string): string {
    return path.startsWith('/') ? path.slice(1) : path;
  }

  // Helper to get file content with flexible path matching
  private getFile(path: string): string | undefined {
    const files = this.getFiles();
    const normalized = this.normalizePath(path);
    return files[normalized] || files['/' + normalized] || files[path];
  }

  private viewTool(args: any): ToolResult {
    const { path, offset, limit } = args;
    
    if (path.endsWith('/') || !path.includes('.')) {
      // Directory listing
      const files = this.getFiles();
      const dirFiles = Object.keys(files).filter(f => 
        f.startsWith(path === '/' ? '/' : path + '/')
      );
      return {
        success: true,
        result: `Directory contents:\n${dirFiles.join('\n')}`
      };
    }

    const content = this.getFile(path);
    if (!content) {
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    const lines = content.split('\n');
    const start = offset || 0;
    const end = limit ? start + limit : lines.length;
    const selectedLines = lines.slice(start, end)
      .map((line, i) => `${start + i + 1}: ${line}`)
      .join('\n');

    return {
      success: true,
      result: selectedLines
    };
  }

  private writeTool(args: any): ToolResult {
    const { path, file_text, content } = args;
    const fileContent = content || file_text; // Support both parameter names
    
    // Normalize the path (remove leading slash)
    const normalizedPath = this.normalizePath(path);
    
    if ((normalizedPath === 'App.tsx' || path === '/App.tsx') && !this.getFile(path)) {
      return {
        success: false,
        error: 'Cannot delete entrypoint file'
      };
    }

    // Get the latest files state to avoid race conditions
    const currentFiles = this.getFiles();
    // Store with normalized path (no leading slash)
    const newFiles = { ...currentFiles, [normalizedPath]: fileContent };
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Created/updated ${normalizedPath}`
    };
  }

  private editTool(args: any): ToolResult {
    const { path, old_str, new_str, old_text, new_text } = args;
    const oldText = old_text || old_str; // Support both parameter names
    const newText = new_text || new_str;
    
    const normalizedPath = this.normalizePath(path);
    const content = this.getFile(path);
    if (!content) {
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    if (!content.includes(oldText)) {
      return {
        success: false,
        error: 'old_text not found in file'
      };
    }

    const occurrences = content.split(oldText).length - 1;
    if (occurrences > 1) {
      return {
        success: false,
        error: 'old_text is not unique in file'
      };
    }

    const newContent = content.replace(oldText, newText);
    // Get the latest files state to avoid race conditions
    const currentFiles = this.getFiles();
    const newFiles = { ...currentFiles, [normalizedPath]: newContent };
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Edited ${normalizedPath}`
    };
  }

  private deleteTool(args: any): ToolResult {
    const { path } = args;
    
    const normalizedPath = this.normalizePath(path);
    
    if (normalizedPath === 'App.tsx' || path === '/App.tsx') {
      return {
        success: false,
        error: 'Cannot delete entrypoint file'
      };
    }

    const content = this.getFile(path);
    if (!content) {
      return {
        success: false,
        error: `File not found: ${path}`
      };
    }

    // Get the latest files state to avoid race conditions
    const currentFiles = this.getFiles();
    const newFiles = { ...currentFiles };
    // Delete both possible paths
    delete newFiles[normalizedPath];
    delete newFiles['/' + normalizedPath];
    delete newFiles[path];
    this.onFilesChange(newFiles);

    return {
      success: true,
      result: `Deleted ${normalizedPath}`
    };
  }

  private fileSearch(args: any): ToolResult {
    const { content_pattern, pattern, name_pattern, file_pattern, case_sensitive = false, max_results = 50 } = args;
    const searchPattern = pattern || content_pattern; // Support both parameter names
    const nameFilter = file_pattern || name_pattern;
    
    const regex = new RegExp(searchPattern, case_sensitive ? 'g' : 'gi');
    const results: string[] = [];
    const files = this.getFiles();

    for (const [path, content] of Object.entries(files)) {
      if (nameFilter && !this.matchesPattern(path, nameFilter)) {
        continue;
      }

      const matches = content.match(regex);
      if (matches) {
        results.push(`${path}: ${matches.length} match(es)`);
        if (results.length >= max_results) break;
      }
    }

    return {
      success: true,
      result: results.length > 0 
        ? results.join('\n')
        : 'No matches found'
    };
  }

  private think(args: any): ToolResult {
    const { thought } = args;
    
    // Notify reasoning callback if provided
    if (this.onThink) {
      this.onThink(thought);
    }
    
    return {
      success: true,
      result: `Reasoning: ${thought}`
    };
  }

  private async unsplashTool(args: any): Promise<ToolResult> {
    const { query } = args;
    
    try {
      // Use Unsplash Source API (no API key required for basic usage)
      // For production, consider using the full Unsplash API with an access key
      const imageUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(query)}`;
      
      // Verify the image loads
      const img = new Image();
      img.src = imageUrl;
      
      return {
        success: true,
        result: imageUrl
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to fetch image'
      };
    }
  }

  private matchesPattern(path: string, pattern: string): boolean {
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${regexPattern}$`).test(path);
  }
}

// Format tools for OpenAI API
export function formatToolsForOpenAI(tools: ToolDefinition[]) {
  return tools.map(tool => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters
    }
  }));
}
