# Console Debugging Guide - What You'll See

## How to Open Console

**Windows/Linux**: Press `F12` or `Ctrl+Shift+I`  
**Mac**: Press `Cmd+Option+I`

Then click the **"Console"** tab at the top.

## What Good Logs Look Like

### ✅ Success with Responses API
```
[SimpleChatEngine] GPT-5 Request: {
  model: 'gpt-5-codex',
  tools: 5,
  toolNames: ['view_file', 'write_file', 'edit_file', 'delete_file', 'search_files'],
  messageCount: 2
}

[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses

[SimpleChatEngine] Request body keys: ['model', 'stream', 'input', 'tools', 'tool_choice', 'reasoning', 'max_output_tokens']

[SimpleChatEngine] Response status: 200

[SimpleChatEngine] Processing stream, isGPT5: true

[SimpleChatEngine] Chunk 1: {"id":"chatcmpl-...","object":"chat.completion.chunk","created":1234567890,"model":"gpt-5-codex","choices":[{"index":0,"delta":{"reasoning_content":"The user wants me to create a button component..."},"finish_reason":null}]}

[SimpleChatEngine] Chunk 2: {"choices":[{"delta":{"reasoning_content":" I'll create a reusable React component."}}]}

[SimpleChatEngine] Chunk 3: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_abc123","type":"function","function":{"name":"write_file","arguments":""}}]}}]}

[SimpleChatEngine] Chunk 4: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\"path\""}}]}}]}

... (more chunks streaming tool arguments) ...

[SimpleChatEngine] Stream done. Chunks processed: 28

[SimpleChatEngine] Stream complete. Content length: 45, Reasoning length: 250, Tool calls: 1, Finish reason: tool_calls

[Chat] Using API endpoint: responses
```

**Meaning**: Everything is working perfectly! GPT-5 Codex is using the Responses API, showing reasoning, and calling tools.

---

### ✅ Success with Fallback (Chat Completions)
```
[SimpleChatEngine] GPT-5 Request: {model: 'gpt-5-codex', tools: 5, ...}

[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses

[SimpleChatEngine] Request body keys: ['model', 'stream', 'input', 'tools', 'tool_choice', 'reasoning', 'max_output_tokens']

[SimpleChatEngine] Response status: 404

[SimpleChatEngine] API Error Response: {
  "error": {
    "message": "Invalid URL (POST /v1/responses)",
    "type": "invalid_request_error",
    "param": null,
    "code": null
  }
}

[SimpleChatEngine] Responses API failed, trying Chat Completions API as fallback

[SimpleChatEngine] Fallback succeeded, using Chat Completions API

[SimpleChatEngine] Processing stream, isGPT5: false

[SimpleChatEngine] Chunk 1: {"choices":[{"delta":{"content":"I'll create a button component for you."}}]}

[SimpleChatEngine] Chunk 2: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_xyz","type":"function","function":{"name":"write_file"}}]}}]}

... (more chunks) ...

[SimpleChatEngine] Stream done. Chunks processed: 15

[SimpleChatEngine] Stream complete. Content length: 120, Tool calls: 1, Finish reason: tool_calls

[Chat] Using API endpoint: chat-completions
```

**Meaning**: Responses API doesn't exist (yet), but the fallback to Chat Completions API worked! GPT-5 is working, just via a different endpoint.

---

## What Bad Logs Look Like

### ❌ Model Doesn't Exist
```
[SimpleChatEngine] GPT-5 Request: {model: 'gpt-5-codex', tools: 5, ...}

[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses

[SimpleChatEngine] Response status: 404

[SimpleChatEngine] API Error Response: {
  "error": {
    "message": "The model `gpt-5-codex` does not exist or you do not have access to it.",
    "type": "invalid_request_error",
    "param": null,
    "code": "model_not_found"
  }
}

[SimpleChatEngine] Responses API failed, trying Chat Completions API as fallback

[SimpleChatEngine] Response status: 404

[SimpleChatEngine] API Error Response: {
  "error": {
    "message": "The model `gpt-5-codex` does not exist or you do not have access to it.",
    "type": "invalid_request_error",
    "param": null,
    "code": "model_not_found"
  }
}

Error: The model `gpt-5-codex` does not exist or you do not have access to it.
```

**Meaning**: GPT-5 models aren't available yet with your API key.  
**Action**: Switch to GPT-4o in the model dropdown.

---

### ❌ Invalid API Key
```
[SimpleChatEngine] Sending request to: https://api.openai.com/v1/responses

[SimpleChatEngine] Response status: 401

[SimpleChatEngine] API Error Response: {
  "error": {
    "message": "Incorrect API key provided: sk-proj-****. You can find your API key at https://platform.openai.com/account/api-keys.",
    "type": "invalid_request_error",
    "param": null,
    "code": "invalid_api_key"
  }
}

Error: Incorrect API key provided
```

**Meaning**: Your API key is wrong or expired.  
**Action**: Go to Settings (⚙️) → Update OpenAI API key.

---

### ❌ Rate Limited
```
[SimpleChatEngine] Response status: 429

[SimpleChatEngine] API Error Response: {
  "error": {
    "message": "Rate limit reached for gpt-5-codex in organization org-... Please try again in 20s.",
    "type": "tokens",
    "param": null,
    "code": "rate_limit_exceeded"
  }
}

Error: Rate limit reached
```

**Meaning**: You've sent too many requests too quickly.  
**Action**: Wait 20 seconds and try again.

---

### ⚠️ Empty Response (Reasoning Only)
```
[SimpleChatEngine] Stream done. Chunks processed: 5

[SimpleChatEngine] Finish reason: stop

[SimpleChatEngine] Stream complete. Content length: 0, Reasoning length: 180, Tool calls: 0

[SimpleChatEngine] WARNING: Got reasoning but no content or tool calls. The model may not be using tools properly.
```

**Meaning**: Model thought about it but didn't generate output or call tools.  
**Action**: This might mean the model is in early access and not fully working yet. Try the fallback or GPT-4o.

---

## Log Interpretation Quick Reference

| Log Message | Meaning | Good/Bad |
|-------------|---------|----------|
| `Response status: 200` | Request succeeded | ✅ Good |
| `Response status: 404` | Endpoint/model not found | ⚠️ Check next line |
| `Response status: 401` | Bad API key | ❌ Bad - Fix key |
| `Response status: 429` | Rate limited | ⚠️ Wait a moment |
| `Responses API failed, trying...` | Auto-fallback triggered | ℹ️ Normal |
| `Fallback succeeded` | Fallback worked | ✅ Good |
| `Tool calls: 1` (or more) | Model called tools | ✅ Good |
| `Tool calls: 0` | No tools called | ⚠️ Unexpected |
| `Finish reason: tool_calls` | Stopped to execute tools | ✅ Good |
| `Finish reason: stop` | Normal completion | ✅ Good |
| `Finish reason: length` | Hit token limit | ⚠️ Response cut off |
| `WARNING: Got reasoning but no...` | Model didn't output | ❌ Bad |

---

## What to Do Based on Logs

### If you see "Response status: 200"
✅ **Everything is working!** No action needed.

### If you see "Fallback succeeded"
✅ **Working via fallback!** This is fine. The Responses API doesn't exist, but Chat Completions API works.

### If you see "model does not exist"
❌ **GPT-5 not available.**  
1. Switch to GPT-4o from model dropdown
2. Or wait for GPT-5 general availability

### If you see "Incorrect API key"
❌ **Bad API key.**  
1. Click ⚙️ Settings
2. Update OpenAI API Key
3. Get key from https://platform.openai.com/api-keys

### If you see "Rate limit"
⚠️ **Too many requests.**  
1. Wait 20-60 seconds
2. Try again
3. Consider upgrading API plan

### If you see "WARNING: Got reasoning but no content"
⚠️ **Model issue.**  
1. Check if fallback is working
2. Try GPT-4o instead
3. Model might be in beta/early access

---

## Copy-Paste Diagnostic

Want to test your API key and model access? Paste this in console:

```javascript
// Test GPT-5 Codex availability
(async () => {
  const apiKey = localStorage.getItem('openai_api_key');
  
  if (!apiKey) {
    console.log('❌ No API key found. Set one in Settings.');
    return;
  }
  
  console.log('🧪 Testing GPT-5 Codex...');
  
  // Try Chat Completions API
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-5-codex',
      messages: [{role: 'user', content: 'Hi'}],
      max_completion_tokens: 5
    })
  });
  
  const data = await response.json();
  
  if (response.ok) {
    console.log('✅ GPT-5 Codex is available!');
    console.log('Response:', data);
  } else {
    console.log('❌ GPT-5 Codex not available');
    console.log('Error:', data.error?.message);
    console.log('\nTrying GPT-4o instead...');
    
    // Try GPT-4o as fallback
    const gpt4Response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [{role: 'user', content: 'Hi'}],
        max_completion_tokens: 5
      })
    });
    
    const gpt4Data = await gpt4Response.json();
    
    if (gpt4Response.ok) {
      console.log('✅ GPT-4o is available!');
      console.log('Recommendation: Use GPT-4o for now');
    } else {
      console.log('❌ GPT-4o also failed:', gpt4Data.error?.message);
      console.log('Check your API key in Settings');
    }
  }
})();
```

---

## Tips

1. **Clear console before testing**: Click 🚫 or press `Ctrl+L` to start fresh

2. **Look for the first error**: The first error message usually tells you what's wrong

3. **Check the badge**: Look at the model selector - does it show `🔗 Responses` or `🔗 Fallback`?

4. **Watch the Network tab**: 
   - Click "Network" tab in DevTools
   - Filter by "openai"
   - See actual HTTP requests/responses

5. **Copy logs for help**: If stuck, copy console logs and share for debugging

---

## Common Patterns

### Pattern: Works immediately
```
Response status: 200 → Processing stream → Tool calls: X → Success
```
**Meaning**: Perfect! Model is working.

### Pattern: Fallback then works
```
404 → Fallback → 200 → Processing stream → Tool calls: X → Success
```
**Meaning**: Also perfect! Fallback handled it.

### Pattern: Fails both attempts
```
404 "model not found" → Fallback → 404 "model not found" → Error
```
**Meaning**: Model unavailable. Use GPT-4o.

### Pattern: Immediate 401
```
Response status: 401 → "Incorrect API key"
```
**Meaning**: Fix API key in Settings.

---

**Need more help? Share your console logs!**
