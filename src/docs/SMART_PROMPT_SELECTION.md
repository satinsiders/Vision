# Smart Prompt Selection

## Overview

Argonaut Vision now uses **Smart Prompt Selection** to optimize token usage and reduce costs by 50-70% while maintaining full AI capabilities.

## How It Works

Instead of sending the entire ~1,450 line system prompt to OpenAI on every request, the system now intelligently selects only the relevant sections based on the user's message.

### Architecture

1. **Core Prompt** (~30% of full prompt) - Always included
   - Basic instructions about Argonaut Vision
   - Essential tool usage guidelines
   - Critical formatting rules

2. **Conditional Sections** - Loaded only when needed:
   - **BUILD** - Activated by: create, build, make, add, implement, fix, update, change, remove, delete
   - **CONVERSATION** - Activated for questions and non-build requests
   - **DEBUGGING** - Activated by: error, bug, broken, not working, issue, problem
   - **ADVANCED_REACT** - Activated by: optimize, performance, slow, refactor, architecture
   - **ACCESSIBILITY** - Activated by: accessibility, a11y, screen reader, keyboard, aria
   - **EXAMPLES** - Included automatically for build requests

## Implementation

### Location
- **Main File**: `/lib/systemPrompt-optimized.ts`
- **Usage**: `/components/ChatInterface.tsx`

### Key Functions

```typescript
// Automatically selects the right prompt based on user message
getSmartSystemPrompt(userMessage: string): string

// Manual selection with full control
getSystemPrompt(options: PromptOptions): string
```

### Example Usage

```typescript
// User: "Create a todo app"
// Smart Selection: CORE + BUILD + EXAMPLES
// Result: ~30-40% of full prompt size

// User: "How do I deploy this?"
// Smart Selection: CORE + CONVERSATION
// Result: ~20-30% of full prompt size

// User: "Fix the bug in the header"
// Smart Selection: CORE + BUILD + DEBUGGING + EXAMPLES
// Result: ~40-50% of full prompt size
```

## Monitoring

The system logs detailed information to the browser console:

```
[SystemPrompt] Smart selection for message: Create a todo app...
[SystemPrompt] Selected sections: BUILD
[SystemPrompt] Prompt size: 28 KB
[SystemPrompt] Token savings: ~65%

[Chat] Smart prompt size: 28 KB (estimated ~ 7000 tokens)
```

## Benefits

1. **Cost Reduction**: 50-70% fewer tokens = 50-70% lower API costs
2. **Faster Responses**: Smaller prompts = faster processing
3. **Same Quality**: AI still has all necessary context for the specific task
4. **Automatic**: No user intervention needed

## Pre-defined Prompts

For common scenarios, pre-built prompts are available:

```typescript
import { 
  SYSTEM_PROMPT_BUILD,      // Optimized for build requests
  SYSTEM_PROMPT_CONVERSATION, // Optimized for questions
  SYSTEM_PROMPT_DEBUG,      // Optimized for debugging
  SYSTEM_PROMPT_FULL        // Full prompt (fallback)
} from '../lib/systemPrompt-optimized';
```

## Migration

The original full prompt is still available at `/lib/systemPrompt.ts` for reference, but the system now defaults to smart selection via `systemPrompt-optimized.ts`.

## Future Enhancements

Potential improvements:
- User-specific section preferences
- Learning from usage patterns
- Dynamic section weighting
- Context carryover between messages
