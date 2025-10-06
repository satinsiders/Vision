# OpenAI API Quick Reference

## Critical Differences

### GPT-5 Models → Responses API

```typescript
// ✅ CORRECT
{
  model: 'gpt-5-codex',
  input: [...],              // ← Use 'input'
  tools: [...],
  tool_choice: 'auto',
  reasoning: {               // ← Nested object
    effort: 'medium'         // 'low' | 'medium' | 'high'
  },
  max_output_tokens: 16000,  // ← max_output_tokens (not max_completion_tokens)
  stream: true
}

// Endpoint: /v1/responses
```

### GPT-4o Models → Chat Completions API

```typescript
// ✅ CORRECT
{
  model: 'gpt-4o',
  messages: [...],           // ← Use 'messages'
  tools: [...],
  tool_choice: 'auto',
  max_completion_tokens: 16000,
  stream: true
}

// Endpoint: /v1/chat/completions
```

## Common Errors

### ❌ Error 1: Wrong Parameter Name

```
Error: Unsupported parameter: 'messages'. 
In the Responses API, this parameter has moved to 'input'.
```

**Fix:** Use `input` for GPT-5 models (Responses API)

### ❌ Error 2: Wrong Endpoint

```
Error: This model is only supported in v1/responses 
and not in v1/chat/completions.
```

**Fix:** Use `/v1/responses` for GPT-5 models

### ❌ Error 3: Wrong Reasoning Parameter

```
Error: Unsupported parameter: 'reasoning_effort'. 
In the Responses API, this parameter has moved to 'reasoning.effort'.
```

**Fix:** Use nested object `reasoning: { effort: 'medium' }`

### ❌ Error 4: Wrong Token Parameter

```
Error: Unsupported parameter: 'max_completion_tokens'. 
In the Responses API, this parameter has moved to 'max_output_tokens'.
```

**Fix:** 
- GPT-5 (Responses API) → Use `max_output_tokens`
- GPT-4o (Chat API) → Use `max_completion_tokens`

### ❌ Error 5: Wrong Tools Structure

```
Error: Missing required parameter: 'tools[0].name'.
```

**Fix:** Use flat structure for Responses API, nested for Chat API

```typescript
// GPT-5 (Responses) - Flat ✅
{ name: 'view_file', type: 'function', description: '...', parameters: {...} }

// GPT-4o (Chat) - Nested ✅
{ type: 'function', function: { name: 'view_file', description: '...', parameters: {...} } }
```

## Model Selection

### GPT-5 Series (Responses API)
- **gpt-5-codex** - Full power, default
- **gpt-5-mini** - Balanced
- **gpt-5-nano** - Fastest

All have: Reasoning ✅ + Tools ✅

### GPT-4o Series (Chat API)
- **gpt-4o** - Fast general
- **gpt-4o-mini** - Budget

All have: Tools ✅ (no reasoning)

## Implementation Template

```typescript
const isGPT5 = model.includes('gpt-5');

const endpoint = isGPT5 
  ? 'https://api.openai.com/v1/responses'
  : 'https://api.openai.com/v1/chat/completions';

const body: any = {
  model,
  stream: true
};

if (isGPT5) {
  body.input = messages;                 // ← input
  body.tools = tools;
  body.tool_choice = 'auto';
  body.reasoning = { effort: 'medium' }; // ← nested object
  body.max_output_tokens = 16000;        // ← max_output_tokens
} else {
  body.messages = messages;              // ← messages
  body.tools = tools;
  body.tool_choice = 'auto';
  body.max_completion_tokens = 16000;    // ← max_completion_tokens
}

const response = await fetch(endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify(body)
});
```

## Response Streaming

Both APIs use Server-Sent Events:

```typescript
const delta = parsed.choices[0]?.delta;

// GPT-5 only
if (delta?.reasoning_content) {
  console.log('Reasoning:', delta.reasoning_content);
}

// Both APIs
if (delta?.content) {
  console.log('Content:', delta.content);
}

if (delta?.tool_calls) {
  console.log('Tool calls:', delta.tool_calls);
}
```

## Parameter Cheat Sheet

| Parameter | GPT-5 (Responses) | GPT-4o (Chat) |
|-----------|-------------------|---------------|
| Messages | `input` | `messages` |
| Endpoint | `/v1/responses` | `/v1/chat/completions` |
| Tools | ✅ Yes | ✅ Yes |
| Reasoning | ✅ `reasoning: { effort }` | ❌ No |
| Streaming | ✅ Yes | ✅ Yes |
| Max Tokens | `max_output_tokens` | `max_completion_tokens` |

## Testing

### Test GPT-5

```bash
curl https://api.openai.com/v1/responses \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-5-codex",
    "input": [{"role": "user", "content": "Hello"}],
    "stream": false
  }'
```

### Test GPT-4o

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "Hello"}],
    "stream": false
  }'
```

## Key Takeaways

1. **GPT-5 = Responses API = `input` parameter (not `messages`)**
2. **GPT-5 = `reasoning: { effort }` (nested object, not flat)**
3. **GPT-5 = `max_output_tokens` (not `max_completion_tokens`)**
4. **GPT-4o = Chat API = `messages` parameter**
5. **GPT-4o = `max_completion_tokens` (not `max_output_tokens`)**

---

**Remember the 4 key differences for GPT-5:** 
1. `input` not `messages` 
2. `reasoning: { effort }` not `reasoning_effort`
3. `max_output_tokens` not `max_completion_tokens`
4. `/v1/responses` not `/v1/chat/completions` 🎯