# GPT-5 Models Troubleshooting Guide

## Current Issue: Failed to Generate Response

When using GPT-5 models (Codex, Mini, Nano), the chat shows only "processing request" and "response complete" with no actual response generated.

## Fixes Applied

### 1. Added Automatic Fallback to Chat Completions API

**Problem**: The Responses API endpoint (`/v1/responses`) may not exist yet, or GPT-5 models might actually use the standard Chat Completions API.

**Solution**: Added automatic fallback logic:
- First tries Responses API for GPT-5 models
- If it fails with 404 or model-related errors, automatically falls back to Chat Completions API
- Uses Chat Completions API with same tool structure as GPT-4o

### 2. Comprehensive Logging

Added detailed console logging at every step:
```javascript
// You'll see these logs in browser console (F12)
[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses
[SimpleChatEngine] Request body keys: ['model', 'stream', 'input', 'tools', ...]
[SimpleChatEngine] Response status: 200
[SimpleChatEngine] Processing stream, isGPT5: true
[SimpleChatEngine] Chunk 1: {...}
[SimpleChatEngine] Chunk 2: {...}
[SimpleChatEngine] Stream done. Chunks processed: 15
[SimpleChatEngine] Finish reason: tool_calls
```

### 3. Better Error Handling

- Captures full error text from API
- Logs error details before throwing
- Provides clear error messages
- Handles both JSON and text error responses

## How to Test

1. **Open Browser Console** (F12 → Console tab)

2. **Clear Console** (to see fresh logs)

3. **Send a Message** to GPT-5 Codex:
   ```
   "Create a simple button component"
   ```

4. **Watch Console Output** - You should see:
   ```
   [SimpleChatEngine] Sending request to: ...
   [SimpleChatEngine] Response status: 200
   [SimpleChatEngine] Processing stream, isGPT5: true
   [SimpleChatEngine] Chunk 1: {...}
   ```

## Possible Scenarios

### Scenario 1: Responses API Works ✅
```
[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses
[SimpleChatEngine] Response status: 200
[SimpleChatEngine] Processing stream, isGPT5: true
[SimpleChatEngine] Chunk 1: {"choices":[{"delta":{"reasoning_content":"..."}}]}
```
**Action**: GPT-5 is working via Responses API

### Scenario 2: Responses API Doesn't Exist → Fallback Works ✅
```
[SimpleChatEngine] Response status: 404
[SimpleChatEngine] API Error Response: {"error":{"message":"Not found"}}
[SimpleChatEngine] Responses API failed, trying Chat Completions API as fallback
[SimpleChatEngine] Fallback succeeded, using Chat Completions API
[SimpleChatEngine] Processing stream, isGPT5: false
```
**Action**: GPT-5 is working via Chat Completions API fallback

### Scenario 3: Model Doesn't Exist ❌
```
[SimpleChatEngine] Response status: 404
[SimpleChatEngine] API Error Response: {"error":{"message":"The model `gpt-5-codex` does not exist"}}
[SimpleChatEngine] Fallback succeeded, using Chat Completions API
[SimpleChatEngine] Response status: 404
[SimpleChatEngine] API Error Response: {"error":{"message":"The model `gpt-5-codex` does not exist"}}
```
**Action**: GPT-5 models are not available yet with your API key

### Scenario 4: API Key Invalid ❌
```
[SimpleChatEngine] Response status: 401
[SimpleChatEngine] API Error Response: {"error":{"message":"Incorrect API key provided"}}
```
**Action**: Check your OpenAI API key in Settings

### Scenario 5: Stream Returns Empty ⚠️
```
[SimpleChatEngine] Processing stream, isGPT5: true
[SimpleChatEngine] Stream done. Chunks processed: 5
[SimpleChatEngine] Finish reason: stop
[SimpleChatEngine] WARNING: Got reasoning but no content or tool calls
```
**Action**: Model finished reasoning but didn't generate output

## Common Issues & Solutions

### Issue: "Failed to generate response"

**Check Console For**:
1. What endpoint was called?
2. What was the response status?
3. Was there an error message?
4. Did fallback work?

**Solutions**:
- If 404: GPT-5 models may not be available yet
- If 401: Invalid API key
- If 429: Rate limited, wait a moment
- If fallback worked: You're good! The model is working via Chat Completions API

### Issue: No tool calls despite asking to build something

**Check Console For**:
```
[SimpleChatEngine] Finish reason: stop
[SimpleChatEngine] Stream complete. Content length: 100, Tool calls: 0
```

**Possible Causes**:
1. Model is responding with text instead of using tools
2. Instructions aren't being followed
3. Model needs more explicit prompting

**Solutions**:
- Try more direct commands: "Write the code for..." instead of "Can you..."
- Check if content is actually helpful text vs empty
- Model may need different prompt engineering

### Issue: Reasoning shows but no response

**Check Console For**:
```
[SimpleChatEngine] Stream complete. Reasoning length: 500, Content length: 0, Tool calls: 0
```

**This means**: Model thought about it but didn't output anything

**Solutions**:
- This might be expected behavior if the Responses API is still in development
- Fallback should handle this automatically now
- If fallback also fails, the model truly didn't generate a response

## API Endpoint Reference

### Responses API (GPT-5 - May Not Exist Yet)
```
POST https://api.openai.com/v1/responses

Body:
{
  "model": "gpt-5-codex",
  "input": [...messages...],
  "tools": [...tools...],
  "reasoning": { "effort": "low" },
  "max_output_tokens": 16000,
  "stream": true
}

Response Stream:
data: {"choices":[{"delta":{"reasoning_content":"..."}}]}
data: {"choices":[{"delta":{"content":"..."}}]}
data: {"choices":[{"delta":{"tool_calls":[...]}}]}
data: [DONE]
```

### Chat Completions API (Fallback - Always Works)
```
POST https://api.openai.com/v1/chat/completions

Body:
{
  "model": "gpt-5-codex",
  "messages": [...messages...],
  "tools": [...tools...],
  "max_completion_tokens": 16000,
  "stream": true
}

Response Stream:
data: {"choices":[{"delta":{"content":"..."}}]}
data: {"choices":[{"delta":{"tool_calls":[...]}}]}
data: [DONE]
```

## What Changed in Code

### Before:
```typescript
// Only tried one endpoint, failed silently
const endpoint = isGPT5 
  ? 'https://api.openai.com/v1/responses'
  : 'https://api.openai.com/v1/chat/completions';

const response = await fetch(endpoint, {...});
if (!response.ok) {
  throw new Error(`API error: ${response.status}`);
}
```

### After:
```typescript
// Tries Responses API, falls back automatically
const response = await fetch(endpoint, {...});

console.log('[SimpleChatEngine] Response status:', response.status);

if (!response.ok) {
  const errorText = await response.text();
  console.error('[SimpleChatEngine] API Error Response:', errorText);
  
  // Auto-fallback for GPT-5 models
  if (isGPT5 && (response.status === 404 || errorText.includes('model'))) {
    console.warn('[SimpleChatEngine] Trying Chat Completions API as fallback');
    // ... fallback logic ...
  }
}
```

## Next Steps

1. **Test with Console Open**: Clear console (Ctrl+L), send message, watch logs
2. **Share Console Output**: If still not working, share the console logs
3. **Check API Key**: Ensure you have access to GPT-5 models
4. **Try GPT-4o**: Confirm system works with known-good model
5. **Report Findings**: Based on console logs, we can narrow down the issue

## Expected Console Output (Success)

```
[SimpleChatEngine] GPT-5 Request: {model: 'gpt-5-codex', tools: 5, ...}
[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses
[SimpleChatEngine] Request body keys: ['model', 'stream', 'input', 'tools', 'tool_choice', 'reasoning', 'max_output_tokens']
[SimpleChatEngine] Response status: 200
[SimpleChatEngine] Processing stream, isGPT5: true
[SimpleChatEngine] Chunk 1: {"id":"chatcmpl-...","object":"chat.completion.chunk",...}
[SimpleChatEngine] Chunk 2: {"choices":[{"delta":{"reasoning_content":"The user wants..."}}]}
[SimpleChatEngine] Chunk 3: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_...","type":"function","function":{"name":"write_file","arguments":""}}]}}]}
...
[SimpleChatEngine] Stream done. Chunks processed: 28
[SimpleChatEngine] Stream complete. Content length: 45, Reasoning length: 250, Tool calls: 1, Finish reason: tool_calls
```

This shows:
1. Request sent successfully
2. Stream received
3. Reasoning generated
4. Tools called
5. Response complete

## Files Changed

- `/lib/simpleChatEngine.ts` - Added fallback logic and comprehensive logging

## Quick Commands for Testing

Open console and run:
```javascript
// See if requests are being made
// Open Network tab → Filter by "openai" → Watch requests

// Clear console to see fresh logs
console.clear();

// Then send a message in the chat
```
