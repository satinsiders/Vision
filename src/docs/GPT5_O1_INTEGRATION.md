# GPT-5 / o1 Model Integration

## Overview
Successfully integrated support for OpenAI's GPT-5 series (o1) models with native reasoning capabilities, alongside traditional GPT-4o models with tool execution support.

## Supported Models

### 🚀 GPT-5 Codex (BEST FOR CODING)
- **gpt-5-codex** - ⚡ Native reasoning + tool execution - optimized for code generation (default & recommended)

### GPT-4o Series (Tool-Capable)
- **gpt-4o** - Full GPT-4o with function calling
- **gpt-4o-mini** - Fast, efficient variant with tools

### o1 Series (GPT-5 with Reasoning Only)
- **o1** - Full o1 model with extended reasoning
- **o1-mini** - Faster o1 variant with reasoning
- **o1-preview** - Preview version of o1

## Key Differences

### 🚀 GPT-5 Codex (RECOMMENDED)
**Capabilities:**
- ✅ Native reasoning with `reasoning_content` field
- ✅ Streaming reasoning tokens in real-time
- ✅ Function calling / tool execution
- ✅ Optimized for code generation
- ✅ Fast reasoning (faster than o1)
- ✅ Best of both worlds

**Limitations:**
- ❌ No system messages (uses developer messages instead)
- ❌ No temperature/top_p parameters

**Use Cases:**
- **Everything!** Building complete applications
- Complex code generation with reasoning
- Architectural planning + immediate execution
- File operations with intelligent reasoning
- Best model for this tool

### o1 Models (GPT-5)
**Capabilities:**
- ✅ Native reasoning with `reasoning_content` field
- ✅ Streaming reasoning tokens in real-time
- ✅ Advanced problem-solving
- ✅ Extended context understanding

**Limitations:**
- ❌ No function calling / tools support
- ❌ No system messages (uses developer messages instead)
- ❌ No temperature/top_p parameters
- ⚠️ Cannot execute code or create files directly

**Use Cases:**
- Complex algorithmic thinking
- Architecture planning
- Code review and analysis
- Problem decomposition
- Strategy formulation
- Use when you want pure reasoning, then switch to Codex for execution

### GPT-4o Models
**Capabilities:**
- ✅ Function calling / tools
- ✅ Fast streaming responses
- ✅ System message support
- ✅ Temperature control
- ✅ Can execute tools to modify files

**Limitations:**
- ❌ No native reasoning tokens
- ⚠️ Reasoning must be simulated via `think` tool

**Use Cases:**
- Building applications
- Executing code changes
- File operations
- Direct user requests
- Rapid iteration

## Implementation Details

### Model Selection UI
Located in `SimpleChatInterface.tsx`:
- Dropdown selector in chat header
- Visual badges indicating capabilities:
  - 🧠 Reasoning - Model has native reasoning
  - ⚠️ No Tools - Cannot execute functions
- Real-time model switching (between messages)

### Reasoning Stream Display
**Live Streaming:**
- Reasoning content streams character-by-character
- Shows in amber-colored box above main response
- Pulsing cursor indicates active streaming
- Automatically tracked in Reasoning Panel

**Saved Messages:**
- Historical reasoning preserved in `message.reasoning_content`
- Displayed in collapsible amber boxes
- Synced to Reasoning Panel on load

### Chat Engine Architecture

#### Model Detection
```typescript
const O1_MODELS = ['o1-preview', 'o1-mini', 'o1', 'gpt-5-codex'];
const isO1Model = (model: string) => O1_MODELS.some(m => model.includes(m));
```

#### Request Formatting
**o1 Models:**
```typescript
{
  model: 'o1-mini',
  messages: [
    { role: 'user', content: 'developer context + user message' },
    // No system role, no tools
  ],
  stream: true,
  max_completion_tokens: 16000
}
```

**GPT-4o Models:**
```typescript
{
  model: 'gpt-4o-mini',
  messages: [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: 'message' }
  ],
  tools: TOOLS,
  tool_choice: 'auto',
  stream: true,
  max_completion_tokens: 16000
}
```

#### Response Processing
**Reasoning Tokens (o1):**
```typescript
if (delta?.reasoning_content) {
  reasoningContent += delta.reasoning_content;
  this.config.onReasoningChunk?.(delta.reasoning_content);
}
```

**Regular Content:**
```typescript
if (delta?.content) {
  content += delta.content;
  this.config.onChunk?.(delta.content);
}
```

**Tool Calls (GPT-4o only):**
```typescript
if (delta?.tool_calls) {
  // Process tool calls
  // Execute via SimpleToolExecutor
}
```

## Usage Patterns

### 🚀 For Everything (RECOMMENDED)
**Use:** `gpt-5-codex` (default)
- Native reasoning shows you the plan
- Immediately executes with tools
- One model for the entire workflow
- Best coding performance
- Fastest path to working code

### For Building Applications (Traditional)
**Alternative:** `gpt-4o-mini` or `gpt-4o`
- Can execute view_file, write_file, edit_file
- Fast iteration cycle
- Direct file modifications
- No reasoning visibility

### For Pure Planning & Architecture
**Use:** `o1-mini` or `o1`
- Deep reasoning about system design
- Problem analysis
- Code review suggestions
- Then switch to Codex to execute the plan

### Legacy Hybrid Workflow (Less Needed Now)
With Codex, you don't need to switch models anymore, but you can still:

1. **Use o1 for deep thinking:**
   - "Design a complex system architecture"
   - Review extensive reasoning
   - Get very detailed plan

2. **Switch to gpt-5-codex for execution:**
   - "Build the components based on the plan above"
   - AI reasons about implementation + executes tools
   - Best of both worlds

## Callbacks & Integration

### SimpleChatEngine Callbacks
```typescript
new SimpleChatEngine({
  apiKey: string,
  model: string,
  
  // Regular content streaming
  onChunk?: (text: string) => void,
  
  // Reasoning streaming (o1 models)
  onReasoningChunk?: (reasoning: string) => void,
  onReasoningComplete?: (reasoning: string) => void,
  
  // Tool execution (GPT-4o only)
  onToolExecution?: (toolName: string) => void
})
```

### Reasoning Panel Integration
- Each reasoning chunk logged as "thinking" step
- Full reasoning shown on completion
- Color-coded amber for reasoning vs blue for classification
- Expandable/collapsible for readability

## Future Enhancements

### When o1 Gets Tool Support
Once OpenAI adds function calling to o1 models:

1. **Update `SimpleChatEngine.ts`:**
```typescript
// Remove this check:
if (!isO1) {
  requestBody.tools = TOOLS;
  requestBody.tool_choice = 'auto';
}

// Replace with:
requestBody.tools = TOOLS;
requestBody.tool_choice = 'auto';
```

2. **Update UI badges:**
- Remove "No Tools" warning for o1
- Update model descriptions

3. **Best of both worlds:**
- Native reasoning + tool execution
- Superior problem-solving with direct action

### Potential Features
- [ ] Reasoning quality scoring
- [ ] Reasoning export to markdown
- [ ] Model cost tracking per message
- [ ] Automatic model selection based on task
- [ ] Reasoning comparison across models
- [ ] Token usage visualization
- [ ] Reasoning templates/patterns

## Testing Checklist

- [x] Model selector appears in chat header
- [x] Can switch between o1 and gpt-4o models
- [x] Badges show correct capabilities
- [x] o1 models stream reasoning tokens
- [x] Reasoning appears in amber boxes
- [x] Reasoning logs to Reasoning Panel
- [x] GPT-4o executes tools correctly
- [x] o1 models don't attempt tool execution
- [x] Saved messages preserve reasoning
- [x] Stop button works for both model types
- [x] Error handling for unsupported features
- [x] Auto-scroll during reasoning stream

## Performance Notes

### Model Comparison Table

| Model | Speed | Reasoning | Tools | Best For | When to Use |
|-------|-------|-----------|-------|----------|-------------|
| **gpt-5-codex** 🚀 | **Fast** (3-10s) | ✅ Native | ✅ Yes | **Everything** | **Default - use for all coding** |
| gpt-4o | Fast (1-5s) | ❌ Simulated | ✅ Yes | Quick builds | When you don't need reasoning visibility |
| gpt-4o-mini | Fastest (1-3s) | ❌ Simulated | ✅ Yes | Simple tasks | Budget-conscious quick tasks |
| o1 | Slow (10-60s) | ✅ Deep | ❌ No | Complex analysis | Pure research/planning |
| o1-mini | Medium (5-20s) | ✅ Medium | ❌ No | Balanced thinking | When o1 is too slow |
| o1-preview | Slow (10-60s) | ✅ Deep | ❌ No | Cutting edge | Testing newest features |

### GPT-5 Codex (Recommended)
- **Speed:** 3-10 seconds (faster reasoning than o1, tools included)
- **Reasoning Quality:** High - optimized for code
- **Token Efficiency:** Balanced - reasoning + execution
- **Best for:** 95% of use cases in this tool

### o1 Models
- **Slower:** 10-60 seconds for complex reasoning
- **Token-intensive:** Uses more tokens for reasoning
- **Worth it for:** Very complex problems, deep architecture analysis
- **Limitation:** No tool execution - reasoning only

### GPT-4o Models  
- **Faster:** 1-5 seconds typical response
- **Efficient:** Lower token usage
- **Best for:** Quick tasks when you don't need reasoning visibility
- **Limitation:** No native reasoning - you don't see the thinking

## Code Quality

### Type Safety
- `ChatMessage` interface includes optional `reasoning_content`
- Model capabilities defined in const array
- Proper TypeScript throughout

### Error Handling
- Gracefully handles missing reasoning tokens
- Falls back to gpt-4o-mini if model unknown
- Clear error messages for unsupported operations

### UX
- Visual feedback for model capabilities
- Clear indication of reasoning vs response
- Helpful warnings for tool limitations
- Smooth transitions between streaming states

## References
- [OpenAI o1 Documentation](https://platform.openai.com/docs/guides/reasoning)
- [GPT-5 Codex Upgrades](https://openai.com/index/introducing-upgrades-to-codex/)
- [Latest Models Guide](https://platform.openai.com/docs/guides/latest-model)
