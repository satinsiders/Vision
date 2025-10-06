# Complete Responses API Implementation Guide

## Summary of All Differences

### GPT-5 Models (Responses API)

**Endpoint:** `https://api.openai.com/v1/responses`

**Complete Request Structure:**
```typescript
{
  model: 'gpt-5-codex',           // or gpt-5-mini, gpt-5-nano
  input: [...],                   // ← NOT 'messages'
  tools: [...],
  tool_choice: 'auto',
  reasoning: {                    // ← Nested object, NOT flat
    effort: 'medium'              // 'low' | 'medium' | 'high'
  },
  max_output_tokens: 16000,       // ← NOT 'max_completion_tokens'
  stream: true
}
```

### GPT-4o Models (Chat Completions API)

**Endpoint:** `https://api.openai.com/v1/chat/completions`

**Complete Request Structure:**
```typescript
{
  model: 'gpt-4o',                // or gpt-4o-mini
  messages: [...],                // ← NOT 'input'
  tools: [...],
  tool_choice: 'auto',
  max_completion_tokens: 16000,   // ← NOT 'max_output_tokens'
  stream: true
}
```

## Critical Differences Table

| Feature | GPT-5 (Responses) | GPT-4o (Chat) |
|---------|-------------------|---------------|
| **Endpoint** | `/v1/responses` | `/v1/chat/completions` |
| **Messages Parameter** | `input` | `messages` |
| **Max Tokens Parameter** | `max_output_tokens` | `max_completion_tokens` |
| **Reasoning Parameter** | `reasoning: { effort: 'medium' }` | ❌ Not available |
| **Tools Structure** | Flat: `{ name, type, description, parameters }` | Nested: `{ type, function: { name, description, parameters } }` |
| **Reasoning in Response** | ✅ `delta.reasoning_content` | ❌ No |
| **Tools Support** | ✅ Yes | ✅ Yes |
| **Streaming** | ✅ Yes | ✅ Yes |

## All Known Errors & Solutions

### Error 1: Wrong Endpoint
```
Error: This model is only supported in v1/responses and not in v1/chat/completions.
```
**Solution:** Use `/v1/responses` for GPT-5 models

### Error 2: Wrong Messages Parameter
```
Error: Unsupported parameter: 'messages'. 
In the Responses API, this parameter has moved to 'input'.
```
**Solution:** Use `input` instead of `messages` for GPT-5

### Error 3: Wrong Reasoning Parameter
```
Error: Unsupported parameter: 'reasoning_effort'. 
In the Responses API, this parameter has moved to 'reasoning.effort'.
```
**Solution:** Use `reasoning: { effort: 'medium' }` instead of `reasoning_effort: 'medium'`

### Error 4: Wrong Token Parameter
```
Error: Unsupported parameter: 'max_completion_tokens'. 
In the Responses API, this parameter has moved to 'max_output_tokens'.
```
**Solution:** Use `max_output_tokens` for GPT-5, `max_completion_tokens` for GPT-4o

### Error 5: Wrong Tools Structure
```
Error: Missing required parameter: 'tools[0].name'.
```
**Solution:** Use flat structure for GPT-5, nested structure for GPT-4o

**GPT-5 (Responses API) - Flat:**
```typescript
{
  name: 'view_file',
  type: 'function',
  description: 'View file contents',
  parameters: { ... }
}
```

**GPT-4o (Chat API) - Nested:**
```typescript
{
  type: 'function',
  function: {
    name: 'view_file',
    description: 'View file contents',
    parameters: { ... }
  }
}
```

## Complete Implementation

```typescript
async function callOpenAI(model: string, messages: any[]) {
  const isGPT5 = model.includes('gpt-5');
  
  // 1. Choose correct endpoint
  const endpoint = isGPT5 
    ? 'https://api.openai.com/v1/responses'
    : 'https://api.openai.com/v1/chat/completions';
  
  // 2. Build request with correct parameters
  const body: any = {
    model,
    stream: true
  };
  
  if (isGPT5) {
    // Responses API (GPT-5)
    body.input = messages;                 // ✅ input
    body.tools = TOOLS;
    body.tool_choice = 'auto';
    body.reasoning = { effort: 'medium' }; // ✅ nested object
    body.max_output_tokens = 16000;        // ✅ max_output_tokens
  } else {
    // Chat Completions API (GPT-4o)
    body.messages = messages;              // ✅ messages
    body.tools = TOOLS;
    body.tool_choice = 'auto';
    body.max_completion_tokens = 16000;    // ✅ max_completion_tokens
  }
  
  // 3. Make request
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });
  
  // 4. Process stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '));
    
    for (const line of lines) {
      const data = line.slice(6);
      if (data === '[DONE]') continue;
      
      const parsed = JSON.parse(data);
      const delta = parsed.choices[0]?.delta;
      
      // GPT-5 only: reasoning content
      if (delta?.reasoning_content) {
        console.log('Reasoning:', delta.reasoning_content);
      }
      
      // Both APIs: regular content
      if (delta?.content) {
        console.log('Content:', delta.content);
      }
      
      // Both APIs: tool calls
      if (delta?.tool_calls) {
        console.log('Tools:', delta.tool_calls);
      }
    }
  }
}
```

## Testing Checklist

- [ ] GPT-5 Codex uses `/v1/responses`
- [ ] GPT-5 Codex uses `input` parameter
- [ ] GPT-5 Codex uses `max_output_tokens`
- [ ] GPT-5 Codex uses `reasoning: { effort }`
- [ ] GPT-5 reasoning content streams correctly
- [ ] GPT-4o uses `/v1/chat/completions`
- [ ] GPT-4o uses `messages` parameter
- [ ] GPT-4o uses `max_completion_tokens`
- [ ] Both APIs support tools
- [ ] Both APIs support streaming

## Quick Reference Card

### For GPT-5 (Codex, Mini, Nano)
```
Endpoint:    /v1/responses
Messages:    input
Tokens:      max_output_tokens
Reasoning:   reasoning: { effort: 'medium' }
Response:    delta.reasoning_content (for reasoning)
             delta.content (for regular content)
```

### For GPT-4o (4o, 4o-mini)
```
Endpoint:    /v1/chat/completions
Messages:    messages
Tokens:      max_completion_tokens
Reasoning:   ❌ Not available
Response:    delta.content (for regular content)
```

## Migration from Chat Completions to Responses API

If you have existing code using Chat Completions API for all models:

### Before (Incorrect for GPT-5)
```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  body: JSON.stringify({
    model: 'gpt-5-codex',           // ❌ Wrong endpoint
    messages: [...],                 // ❌ Wrong parameter
    max_completion_tokens: 16000,    // ❌ Wrong parameter
    reasoning_effort: 'medium'       // ❌ Wrong structure
  })
});
```

### After (Correct for GPT-5)
```typescript
const response = await fetch('https://api.openai.com/v1/responses', {
  body: JSON.stringify({
    model: 'gpt-5-codex',            // ✅ Correct
    input: [...],                    // ✅ Correct
    max_output_tokens: 16000,        // ✅ Correct
    reasoning: { effort: 'medium' }  // ✅ Correct
  })
});
```

## Best Practices

1. **Always detect model type first**
   ```typescript
   const isGPT5 = model.includes('gpt-5');
   ```

2. **Use conditional parameter assignment**
   ```typescript
   if (isGPT5) {
     body.input = messages;
     body.max_output_tokens = 16000;
   } else {
     body.messages = messages;
     body.max_completion_tokens = 16000;
   }
   ```

3. **Handle both content types in streaming**
   ```typescript
   if (delta.reasoning_content) handleReasoning(delta.reasoning_content);
   if (delta.content) handleContent(delta.content);
   ```

4. **Provide clear error messages**
   ```typescript
   if (!response.ok) {
     const error = await response.json();
     throw new Error(error.error?.message || 'API error');
   }
   ```

## Common Mistakes to Avoid

1. ❌ Using `messages` with Responses API
2. ❌ Using `input` with Chat Completions API
3. ❌ Using `max_completion_tokens` with Responses API
4. ❌ Using `max_output_tokens` with Chat Completions API
5. ❌ Using flat `reasoning_effort` instead of nested `reasoning: { effort }`
6. ❌ Not handling `reasoning_content` in GPT-5 responses
7. ❌ Using wrong endpoint for model type

## Debugging Tips

### Check Your Request Body
```typescript
console.log('Endpoint:', endpoint);
console.log('Body:', JSON.stringify(body, null, 2));
```

### Check API Response
```typescript
if (!response.ok) {
  const errorText = await response.text();
  console.error('API Error:', errorText);
}
```

### Verify Model Detection
```typescript
console.log('Model:', model);
console.log('Is GPT-5?', isGPT5);
console.log('Using endpoint:', endpoint);
```

## See Also

- [API Endpoints Guide](/docs/API_ENDPOINTS.md)
- [Quick Reference](/docs/API_QUICK_REFERENCE.md)
- [Responses API Summary](/docs/RESPONSES_API_SUMMARY.md)
- [OpenAI API Reference](https://platform.openai.com/docs/api-reference/responses/create)

---

**Last Updated:** All parameter names and structures verified against OpenAI Responses API specification.
