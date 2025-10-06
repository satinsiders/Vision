# Tools Structure Differences - Responses API vs Chat Completions API

## Critical Difference

The Responses API (GPT-5) and Chat Completions API (GPT-4o) use **completely different structures** for tool definitions.

## Quick Comparison

| API | Structure | Example |
|-----|-----------|---------|
| **Responses API** (GPT-5) | **Flat** - properties at top level | `{ name, type, description, parameters }` |
| **Chat Completions API** (GPT-4o) | **Nested** - properties inside `function` | `{ type, function: { name, description, parameters } }` |

## Error Message

If you use the wrong structure, you'll see:

```
Error: Missing required parameter: 'tools[0].name'.
```

This means you're using nested structure (Chat API format) with the Responses API.

## Correct Tool Structures

### GPT-5 Models (Responses API) - Flat Structure

```typescript
const RESPONSES_TOOLS = [
  {
    name: 'view_file',              // ← At top level
    type: 'function',                // ← At top level
    description: 'View file contents. ALWAYS use before editing.',  // ← At top level
    parameters: {                    // ← At top level
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path (e.g., "/App.tsx")' }
      },
      required: ['path']
    }
  },
  {
    name: 'write_file',
    type: 'function',
    description: 'Create or overwrite a file.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
        content: { type: 'string', description: 'Full file content' }
      },
      required: ['path', 'content']
    }
  }
];
```

### GPT-4o Models (Chat Completions API) - Nested Structure

```typescript
const CHAT_TOOLS = [
  {
    type: 'function',                // ← At top level
    function: {                      // ← Nested object
      name: 'view_file',             // ← Inside function
      description: 'View file contents. ALWAYS use before editing.',  // ← Inside function
      parameters: {                  // ← Inside function
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path (e.g., "/App.tsx")' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Create or overwrite a file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path' },
          content: { type: 'string', description: 'Full file content' }
        },
        required: ['path', 'content']
      }
    }
  }
];
```

## Visual Comparison

### Responses API (Flat)
```
Tool Object
├── name          ← Direct property
├── type          ← Direct property  
├── description   ← Direct property
└── parameters    ← Direct property
```

### Chat Completions API (Nested)
```
Tool Object
├── type          ← Direct property
└── function      ← Wrapper object
    ├── name
    ├── description
    └── parameters
```

## Implementation

```typescript
// Define both structures
const RESPONSES_TOOLS = [...];  // Flat structure
const CHAT_TOOLS = [...];       // Nested structure

// Choose correct tools based on model
const isGPT5 = model.includes('gpt-5');

if (isGPT5) {
  requestBody.tools = RESPONSES_TOOLS;  // ✅ Flat for Responses API
} else {
  requestBody.tools = CHAT_TOOLS;       // ✅ Nested for Chat API
}
```

## Complete Example

### GPT-5 Request (Responses API)

```json
{
  "model": "gpt-5-codex",
  "input": [...],
  "tools": [
    {
      "name": "view_file",
      "type": "function",
      "description": "View file contents",
      "parameters": {
        "type": "object",
        "properties": {
          "path": { "type": "string", "description": "File path" }
        },
        "required": ["path"]
      }
    }
  ],
  "tool_choice": "auto",
  "reasoning": { "effort": "medium" },
  "max_output_tokens": 16000
}
```

### GPT-4o Request (Chat Completions API)

```json
{
  "model": "gpt-4o",
  "messages": [...],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "view_file",
        "description": "View file contents",
        "parameters": {
          "type": "object",
          "properties": {
            "path": { "type": "string", "description": "File path" }
          },
          "required": ["path"]
        }
      }
    }
  ],
  "tool_choice": "auto",
  "max_completion_tokens": 16000
}
```

## Key Differences Summary

| Property | Responses API Location | Chat API Location |
|----------|----------------------|-------------------|
| `name` | Top level | Inside `function` |
| `type` | Top level | Top level |
| `description` | Top level | Inside `function` |
| `parameters` | Top level | Inside `function` |

## Common Mistakes

### ❌ Wrong: Using Chat structure with Responses API

```typescript
// This will fail with GPT-5
{
  type: 'function',
  function: {  // ❌ Responses API doesn't use nested function
    name: 'view_file',
    description: '...',
    parameters: {...}
  }
}
```

**Error:** `Missing required parameter: 'tools[0].name'`

### ❌ Wrong: Using Responses structure with Chat API

```typescript
// This will fail with GPT-4o
{
  name: 'view_file',  // ❌ Chat API expects this inside function
  type: 'function',
  description: '...',
  parameters: {...}
}
```

**Result:** Tools won't work correctly, might be ignored

### ✅ Correct: Conditional structure

```typescript
const tools = isGPT5 ? RESPONSES_TOOLS : CHAT_TOOLS;
requestBody.tools = tools;
```

## Why This Matters

1. **Breaking Change**: Using wrong structure causes immediate errors
2. **Not Interchangeable**: Can't use same tool definition for both APIs
3. **Must Detect Model Type**: Need to know which API you're using
4. **Maintain Two Sets**: Have to keep both structures in sync

## Best Practices

1. **Define Both Structures Separately**
   ```typescript
   const RESPONSES_TOOLS = [...];  // Flat
   const CHAT_TOOLS = [...];       // Nested
   ```

2. **Detect Model Type**
   ```typescript
   const isGPT5 = model.includes('gpt-5');
   ```

3. **Choose Correct Structure**
   ```typescript
   const tools = isGPT5 ? RESPONSES_TOOLS : CHAT_TOOLS;
   ```

4. **Keep Them In Sync**
   - When adding a new tool, add to BOTH arrays
   - Ensure descriptions and parameters match
   - Test with both API types

## Testing Checklist

- [ ] GPT-5 Codex accepts RESPONSES_TOOLS (flat structure)
- [ ] GPT-5 Mini accepts RESPONSES_TOOLS (flat structure)
- [ ] GPT-5 Nano accepts RESPONSES_TOOLS (flat structure)
- [ ] GPT-4o accepts CHAT_TOOLS (nested structure)
- [ ] GPT-4o Mini accepts CHAT_TOOLS (nested structure)
- [ ] Tool calls work correctly with both structures
- [ ] Tool responses are processed correctly
- [ ] No "missing parameter" errors

## Conversion Between Structures

If you need to convert between structures:

### Nested → Flat (Chat to Responses)

```typescript
function chatToResponsesTool(chatTool: any) {
  return {
    name: chatTool.function.name,
    type: chatTool.type,
    description: chatTool.function.description,
    parameters: chatTool.function.parameters
  };
}
```

### Flat → Nested (Responses to Chat)

```typescript
function responsesToChatTool(responsesTool: any) {
  return {
    type: responsesTool.type,
    function: {
      name: responsesTool.name,
      description: responsesTool.description,
      parameters: responsesTool.parameters
    }
  };
}
```

## See Also

- [Complete Responses API Guide](/docs/RESPONSES_API_COMPLETE.md)
- [API Quick Reference](/docs/API_QUICK_REFERENCE.md)
- [API Endpoints Guide](/docs/API_ENDPOINTS.md)
- [OpenAI Responses API Documentation](https://platform.openai.com/docs/api-reference/responses/create)

---

**Remember:** Flat for GPT-5 (Responses API), Nested for GPT-4o (Chat API)! 🔧
