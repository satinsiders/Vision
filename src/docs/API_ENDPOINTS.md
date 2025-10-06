# OpenAI API Endpoints Reference

## Overview

Argonaut Vision uses two different OpenAI API endpoints depending on the model:

| Model | Endpoint | Reasoning | Tools |
|-------|----------|-----------|-------|
| GPT-5 Codex | `/v1/responses` | ✅ Yes | ✅ Yes |
| GPT-5 Mini | `/v1/responses` | ✅ Yes | ✅ Yes |
| GPT-5 Nano | `/v1/responses` | ✅ Yes | ✅ Yes |
| GPT-4o | `/v1/chat/completions` | ❌ No | ✅ Yes |
| GPT-4o Mini | `/v1/chat/completions` | ❌ No | ✅ Yes |

## Endpoint Selection Logic

```typescript
const endpoint = isGPT5Model(model) 
  ? 'https://api.openai.com/v1/responses'
  : 'https://api.openai.com/v1/chat/completions';
```

## API Request Examples

### GPT-5 Models (Responses API)

**Endpoint:** `https://api.openai.com/v1/responses`

**Request Body:**
```json
{
  "model": "gpt-5-codex",
  "input": [
    {
      "role": "user",
      "content": "Create a React button component"
    }
  ],
  "tools": [...],
  "tool_choice": "auto",
  "stream": true,
  "max_output_tokens": 16000,
  "reasoning": {
    "effort": "medium"
  }
}
```

**Note:** Responses API uses:
- `input` instead of `messages`
- `max_output_tokens` instead of `max_completion_tokens`
- `reasoning: { effort }` as a nested object

**Key Parameters:**
- `reasoning`: Object with `effort` property
  - `{ effort: "low" }` - Quick, surface-level reasoning
  - `{ effort: "medium" }` - Balanced (default)
  - `{ effort: "high" }` - Deep, thorough reasoning
- `tools`: Full tool support ✅
- `stream`: Streaming supported ✅

**Response Format:**
```json
{
  "choices": [
    {
      "delta": {
        "reasoning_content": "Let me create...",
        "content": "Here's the component:",
        "tool_calls": [...]
      }
    }
  ]
}
```

### GPT-4o Models (Chat Completions API)

**Endpoint:** `https://api.openai.com/v1/chat/completions`

**Request Body:**
```json
{
  "model": "gpt-4o",
  "messages": [
    {
      "role": "user",
      "content": "Create a React button component"
    }
  ],
  "tools": [...],
  "tool_choice": "auto",
  "stream": true,
  "max_completion_tokens": 16000
}
```

**Key Parameters:**
- `tools`: Full tool support ✅
- `stream`: Streaming supported ✅
- ❌ No `reasoning_effort` (not supported)

**Response Format:**
```json
{
  "choices": [
    {
      "delta": {
        "content": "Here's the component:",
        "tool_calls": [...]
      }
    }
  ]
}
```

## Stream Processing

Both endpoints return Server-Sent Events (SSE) format:

```
data: {"choices":[{"delta":{"content":"text"}}]}

data: {"choices":[{"delta":{"reasoning_content":"thinking..."}}]}

data: {"choices":[{"delta":{"tool_calls":[...]}}]}

data: [DONE]
```

### Parsing Logic

```typescript
const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '));

for (const line of lines) {
  const data = line.slice(6); // Remove 'data: ' prefix
  if (data === '[DONE]') continue;
  
  const parsed = JSON.parse(data);
  const delta = parsed.choices[0]?.delta;
  
  // GPT-5 only: reasoning content
  if (delta?.reasoning_content) {
    reasoningContent += delta.reasoning_content;
  }
  
  // Regular content
  if (delta?.content) {
    content += delta.content;
  }
  
  // Tool calls
  if (delta?.tool_calls) {
    // Process tool calls
  }
}
```

## Error Handling

### Wrong Endpoint Error

```
Error: This model is only supported in v1/responses and not in v1/chat/completions.
```

**Solution:** Use `/v1/responses` for GPT-5 models

### Wrong Parameter Errors

```
Error: Unsupported parameter: 'messages'. In the Responses API, this parameter has moved to 'input'.
```

**Solution:** Use `input` instead of `messages` for Responses API (GPT-5 models)

```
Error: Unsupported parameter: 'reasoning_effort'. In the Responses API, this parameter has moved to 'reasoning.effort'.
```

**Solution:** Use nested object `reasoning: { effort: 'medium' }` instead of flat `reasoning_effort`

```
Error: Unsupported parameter: 'max_completion_tokens'. In the Responses API, this parameter has moved to 'max_output_tokens'.
```

**Solution:** Use `max_output_tokens` for GPT-5 (Responses API), `max_completion_tokens` for GPT-4o (Chat API)

### Model Not Found

```
Error: The model `gpt-5-codex` does not exist
```

**Solution:** Your API key may not have access to GPT-5 models yet

## Implementation

### SimpleChatEngine.ts

```typescript
private async callResponsesAPI(messages: ChatMessage[], signal?: AbortSignal) {
  const model = this.config.model || DEFAULT_MODEL;
  const isGPT5 = isGPT5Model(model);

  // Choose correct endpoint
  const endpoint = isGPT5 
    ? 'https://api.openai.com/v1/responses'
    : 'https://api.openai.com/v1/chat/completions';

  const requestBody: any = {
    model,
    stream: true,
    max_completion_tokens: 16000
  };

  if (isGPT5) {
    // Responses API uses 'input' instead of 'messages'
    requestBody.input = this.formatMessages(messages);
    requestBody.tools = TOOLS;
    requestBody.tool_choice = 'auto';
    requestBody.reasoning_effort = 'medium';
  } else {
    // Chat Completions API uses 'messages'
    requestBody.messages = this.formatMessages(messages);
    requestBody.tools = TOOLS;
    requestBody.tool_choice = 'auto';
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`
    },
    body: JSON.stringify(requestBody),
    signal
  });

  return await this.processStream(response.body!, isGPT5);
}
```

## Key Differences

### Responses API (GPT-5)
- ✅ Uses `input` parameter (not `messages`)
- ✅ Native reasoning support
- ✅ `reasoning_content` in delta
- ✅ `reasoning_effort` parameter
- ✅ Tools supported
- ✅ Streaming supported
- 🎯 Better for complex coding tasks

### Chat Completions API (GPT-4o)
- ✅ Uses `messages` parameter (standard)
- ❌ No native reasoning
- ❌ No `reasoning_content`
- ❌ No `reasoning_effort`
- ✅ Tools supported
- ✅ Streaming supported
- ⚡ Faster, simpler responses

## Best Practices

1. **Always check model type** before choosing endpoint
2. **Only add `reasoning_effort`** for GPT-5 models
3. **Handle both `content` and `reasoning_content`** in stream
4. **Use consistent parameter names** (`max_completion_tokens`)
5. **Provide clear error messages** for endpoint mismatches

## Testing

### Test GPT-5 Endpoint

```bash
curl https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{
    "model": "gpt-5-codex",
    "input": [{"role": "user", "content": "Hello"}],
    "stream": false,
    "reasoning": {"effort": "low"}
  }'
```

### Test GPT-4o Endpoint

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "Hello"}],
    "stream": false
  }'
```

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "Model only supported in v1/responses" | Using wrong endpoint for GPT-5 | Use `/v1/responses` |
| "Parameter 'messages' moved to 'input'" | Using `messages` with Responses API | Use `input` for GPT-5, `messages` for GPT-4o |
| "Parameter 'reasoning_effort' moved to 'reasoning.effort'" | Using flat parameter instead of nested | Use `reasoning: { effort: 'medium' }` |
| "Unsupported parameter: reasoning_effort" | Using reasoning with GPT-4o | Remove parameter for non-GPT-5 |
| "max_tokens not supported" | Using wrong parameter name | Use `max_completion_tokens` |
| "Model does not exist" | API key lacks GPT-5 access | Contact OpenAI or use GPT-4o |
| No reasoning content appearing | Not checking `reasoning_content` | Process both content types |

## See Also

- [Responses API Summary](/docs/RESPONSES_API_SUMMARY.md)
- [GPT-5 Codex Guide](/docs/GPT5_CODEX.md)
- [OpenAI API Reference](https://platform.openai.com/docs/api-reference/responses/create)
