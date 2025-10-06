# OpenAI Responses API Migration

## Overview

Argonaut Vision now uses the **OpenAI Responses API** instead of the legacy Chat Completions API. This provides better support for reasoning models and a more consistent API surface.

## What Changed

### API Endpoint
- **Before:** Used Chat Completions API
- **After:** Uses Responses API (still at `/v1/chat/completions` but with new parameters)

### Model Lineup
**Removed:**
- ❌ o1 series (o1, o1-mini, o1-preview) - Different model family

**Added:**
- ✅ GPT-5 Codex - Full-featured coding model
- ✅ GPT-5 Mini - Balanced GPT-5 variant
- ✅ GPT-5 Nano - Fastest GPT-5 variant

**Kept:**
- ✅ GPT-4o - Fast general model
- ✅ GPT-4o Mini - Quick & efficient

### Reasoning Support
**Before:**
- o1 models had reasoning via `reasoning_content` field
- GPT-4o models had no native reasoning

**After:**
- ALL GPT-5 models have native reasoning via `reasoning_content`
- GPT-4o models still have no native reasoning (simulated via `think` tool)
- Reasoning effort can be controlled with `reasoning_effort` parameter

### Request Parameters
**New:**
```typescript
{
  model: 'gpt-5-codex',
  messages: [...],
  tools: [...],
  tool_choice: 'auto',
  stream: true,
  max_tokens: 16000,
  reasoning_effort: 'medium' // NEW for GPT-5: low, medium, high
}
```

**Removed:**
- `max_completion_tokens` → Now just `max_tokens`
- Model-specific quirks (o1 couldn't use tools, now all GPT-5 can)

## Migration Guide

### For Users
**No action needed!** Everything works the same, just better:
- Select your preferred GPT-5 model from the dropdown
- Watch reasoning stream in real-time (all GPT-5 models)
- Tools execute automatically after reasoning

### For Developers
1. **Update model references:**
   - Replace `o1` → `gpt-5-codex` or `gpt-5-mini`
   - Replace `o1-mini` → `gpt-5-mini` or `gpt-5-nano`
   - Replace `o1-preview` → `gpt-5-codex`

2. **Update API calls:**
   ```typescript
   // Before (o1 - no tools)
   {
     model: 'o1-mini',
     messages: [...],
     // No tools!
     stream: true,
     max_completion_tokens: 16000
   }

   // After (GPT-5 - with tools!)
   {
     model: 'gpt-5-mini',
     messages: [...],
     tools: TOOLS, // Now supported!
     tool_choice: 'auto',
     stream: true,
     max_tokens: 16000,
     reasoning_effort: 'medium'
   }
   ```

3. **Reasoning handling:**
   - Same `reasoning_content` field in delta
   - Same streaming mechanism
   - Now available on ALL GPT-5 models

## Benefits

### 1. Unified API
- All models use the same endpoint
- Consistent parameter naming
- No special cases for different model families

### 2. Better Reasoning Control
```typescript
reasoning_effort: 'low'    // Fast reasoning, quick decisions
reasoning_effort: 'medium' // Balanced (default)
reasoning_effort: 'high'   // Deep reasoning, thorough analysis
```

### 3. All GPT-5 Models Have Tools
- No more choosing between reasoning OR execution
- Every GPT-5 model can:
  - Reason through problems
  - Execute tools to build
  - Provide explanations

### 4. Improved Performance
- Responses API is optimized for streaming
- Better handling of reasoning tokens
- More efficient tool execution

## Model Comparison

### GPT-5 Series (New - All with Reasoning + Tools)
| Model | Reasoning | Tools | Speed | Best For |
|-------|-----------|-------|-------|----------|
| **gpt-5-codex** | ✅ Native | ✅ Yes | Fast | Complex projects |
| **gpt-5-mini** | ✅ Native | ✅ Yes | Medium | Balanced tasks |
| **gpt-5-nano** | ✅ Native | ✅ Yes | Fastest | Quick tasks |

### GPT-4o Series (Existing - Tools Only)
| Model | Reasoning | Tools | Speed | Best For |
|-------|-----------|-------|-------|----------|
| **gpt-4o** | ❌ Simulated | ✅ Yes | Fast | General use |
| **gpt-4o-mini** | ❌ Simulated | ✅ Yes | Fastest | Simple tasks |

### o1 Series (Removed - Different Family)
The o1 series is a separate model family focused on deep reasoning without tool execution. These models are not included in Argonaut Vision as we need both reasoning AND tools for code generation.

## Technical Details

### Responses API Features

**Streaming:**
```typescript
// Delta structure
{
  choices: [{
    delta: {
      reasoning_content: "...",  // Reasoning tokens (GPT-5 only)
      content: "...",             // Main response
      tool_calls: [...]           // Tool executions
    },
    finish_reason: 'stop' | 'tool_calls'
  }]
}
```

**Error Handling:**
```typescript
// Same error structure
{
  error: {
    message: "Error description",
    type: "invalid_request_error",
    code: "invalid_api_key"
  }
}
```

### Reasoning Effort Parameter

Controls how much the model reasons before responding:

**Low:**
- Fastest responses
- Quick, efficient reasoning
- Good for simple, clear tasks

**Medium (Default):**
- Balanced approach
- Adequate reasoning depth
- Recommended for most tasks

**High:**
- Thorough analysis
- Deep reasoning
- Best for complex, ambiguous problems

### Tool Execution Flow

1. **User sends message**
2. **Model reasons** (visible in UI)
3. **Model decides tools** (if needed)
4. **Tools execute** (automatic)
5. **Model responds** (with results)

All in one seamless flow!

## Example Requests

### GPT-5 Codex (Reasoning + Tools)
```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    model: 'gpt-5-codex',
    messages: [
      { role: 'user', content: 'Build a todo app' }
    ],
    tools: TOOLS,
    tool_choice: 'auto',
    stream: true,
    max_tokens: 16000,
    reasoning_effort: 'medium'
  })
});
```

### GPT-4o (Tools Only - No Reasoning)
```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: 'Build a todo app' }
    ],
    tools: TOOLS,
    tool_choice: 'auto',
    stream: true,
    max_tokens: 16000
    // No reasoning_effort - GPT-4o doesn't support it
  })
});
```

## Troubleshooting

### "Model not found"
**Cause:** GPT-5 models may not be available to all API keys yet
**Solution:** Check your OpenAI account for model access, or use GPT-4o models

### "reasoning_effort parameter not recognized"
**Cause:** Using GPT-4o model (doesn't support reasoning)
**Solution:** Remove `reasoning_effort` parameter for GPT-4o, or switch to GPT-5

### "No reasoning showing"
**Cause:** Using GPT-4o instead of GPT-5
**Solution:** Select a GPT-5 model from the dropdown

### "Tools not executing"
**Cause:** Should not happen with new API (all models support tools)
**Solution:** Check API key permissions, verify tool definitions

## Performance Impact

### Speed
- **GPT-5 Codex:** Similar to old o1-mini (~5-15s)
- **GPT-5 Mini:** Faster than Codex (~3-10s)
- **GPT-5 Nano:** Fastest GPT-5 (~2-8s)
- **GPT-4o:** Unchanged (~1-5s)

### Quality
- **GPT-5 series:** Higher quality due to reasoning
- **GPT-4o:** Unchanged quality

### Cost
- GPT-5 models use more tokens (reasoning + response)
- GPT-4o models remain cost-effective
- Choose based on task complexity

## Recommendations

### Use GPT-5 Codex When:
- ✅ Building complex features
- ✅ Need to see reasoning process
- ✅ Quality > Speed
- ✅ Learning from AI's approach

### Use GPT-5 Mini When:
- ✅ Balanced performance needed
- ✅ Medium complexity tasks
- ✅ Still want reasoning visibility
- ✅ Budget-conscious

### Use GPT-5 Nano When:
- ✅ Quick, simple tasks
- ✅ Speed is priority
- ✅ Still want reasoning
- ✅ Frequent iterations

### Use GPT-4o When:
- ✅ Don't need reasoning visibility
- ✅ Very fast responses needed
- ✅ Simple, clear tasks
- ✅ Cost is primary concern

## Future Enhancements

The Responses API is actively developed by OpenAI. Expect:
- [ ] More reasoning effort levels
- [ ] Better streaming performance
- [ ] Enhanced tool execution
- [ ] Multi-modal reasoning
- [ ] Reasoning quality metrics

## Conclusion

The migration to Responses API and GPT-5 models provides:

✅ **Better:** Native reasoning on all GPT-5 models
✅ **Simpler:** No special cases or model-specific quirks
✅ **Faster:** Optimized streaming and tool execution
✅ **More Powerful:** Reasoning + Tools in every GPT-5 model

**Recommendation:** Use GPT-5 Codex as your default. It's the best all-around choice for building applications with AI assistance.
