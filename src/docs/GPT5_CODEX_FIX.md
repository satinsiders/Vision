# GPT-5 Codex Immediate Shutdown Fix

## Problem
GPT-5 Codex was running but shutting down immediately with only "processing request" and "response complete" in the reasoning log. No tool calls were being executed.

## Root Causes Identified

### 1. Redundant 'think' Tool for GPT-5 Models
**Issue**: GPT-5 models have NATIVE reasoning capabilities via `reasoning_content` in the API response. The `think` tool was redundant and potentially confusing the model.

**Fix**: Removed `think` tool from `RESPONSES_TOOLS` array (line 168-245 in simpleChatEngine.ts)
- GPT-5 models now have 5 tools: view_file, write_file, edit_file, delete_file, search_files
- GPT-4o models still have all 6 tools including `think` (in `CHAT_TOOLS`)

### 2. Unclear Instructions About Tool Usage
**Issue**: The instructions didn't emphasize that GPT-5 models should EXECUTE with tools, not just explain.

**Fix**: Rewrote `GPT5_INSTRUCTIONS` to be more explicit:
- Added "CRITICAL" and "MANDATORY" markers
- Emphasized "IMMEDIATELY use tools"
- Added clear DO/DON'T examples
- Explicitly told model NOT to use 'think' tool since it has native reasoning

### 3. Reasoning Effort Too High
**Issue**: `reasoning: { effort: 'medium' }` might have been causing the model to spend too much time reasoning and not enough executing.

**Fix**: Changed to `reasoning: { effort: 'low' }` (line 450)
- This makes the model reason quickly and focus on tool execution
- Reasoning is still visible but more concise

### 4. No Logging/Debugging
**Issue**: When the model failed to use tools, there was no visibility into what was happening.

**Fix**: Added comprehensive logging:
- Log GPT-5 request details (model, tools, message count)
- Log stream processing events
- Log finish reason
- Warn if we get reasoning but no content or tool calls
- Log when content/tool calls are received

### 5. No Fallback for Empty Responses
**Issue**: If the model returned neither content nor tool calls, the system would just return an empty response.

**Fix**: Added validation in `chat()` method (line 304-313):
- Check if we have neither content nor reasoning
- Return a helpful error message asking user to try again
- Ensure we always return content, even if it's a placeholder

## Changes Made

### `/lib/simpleChatEngine.ts`

1. **Removed 'think' from RESPONSES_TOOLS** (line 168-232)
   - GPT-5 models use native reasoning instead
   - Cleaner tool list

2. **Updated GPT5_INSTRUCTIONS** (line 61-76)
   - More forceful about tool usage
   - Clear examples of what to do vs not do
   - Explicit mention of native reasoning

3. **Changed reasoning effort to 'low'** (line 450)
   - Faster reasoning, more tool execution

4. **Added logging** (lines 432, 450-456, 483-498, 507-512)
   - Console logs for debugging
   - Warnings for problematic states

5. **Added empty response handling** (lines 304-313)
   - Fallback message if no response generated

## Testing Checklist

After these changes, test the following:

- [ ] GPT-5 Codex uses tools immediately when asked to build something
- [ ] Reasoning is still visible in the reasoning panel
- [ ] GPT-5 Mini and GPT-5 Nano also work correctly
- [ ] GPT-4o and GPT-4o Mini still work (they still have the 'think' tool)
- [ ] Console logs show tool calls being made
- [ ] No more immediate shutdowns with empty responses

## Expected Behavior Now

When you ask GPT-5 Codex to "create a button component":

1. **Reasoning phase** (visible in reasoning panel):
   - Brief analysis: "User wants a button component..."
   - Plan: "I'll create it in components/Button.tsx..."

2. **Tool execution** (visible as tool calls):
   - Call `write_file` with path and full code
   - Return success message

3. **Final response** (visible in chat):
   - "I've created a Button component with..."

**NOT** just reasoning with no tool calls.

## Additional Notes

### Why 'think' Tool is Still in SimpleToolExecutor
The `think` tool is still handled in SimpleToolExecutor (line 36-38) for backward compatibility:
- GPT-4o models still use it (they don't have native reasoning)
- Legacy conversations might reference it
- It's harmless to keep - just returns "Thinking: {thought}"

### Why Native Reasoning is Better
GPT-5's native reasoning:
- Streamed in real-time as the model thinks
- Visible in `reasoning_content` field
- More natural and integrated
- Doesn't require a separate tool call
- Shown in dedicated reasoning section of UI

### Model Comparison

| Model | Reasoning | Tools | 'think' Tool |
|-------|-----------|-------|--------------|
| GPT-5 Codex | ✅ Native | ✅ Yes | ❌ No (redundant) |
| GPT-5 Mini | ✅ Native | ✅ Yes | ❌ No (redundant) |
| GPT-5 Nano | ✅ Native | ✅ Yes | ❌ No (redundant) |
| GPT-4o | ❌ No | ✅ Yes | ✅ Yes (needed) |
| GPT-4o Mini | ❌ No | ✅ Yes | ✅ Yes (needed) |

## Troubleshooting

If GPT-5 Codex still doesn't use tools:

1. **Check console logs**: Look for "WARNING: Got reasoning but no content or tool calls"
2. **Check API key**: Ensure you have access to GPT-5 models
3. **Check request logs**: Should show 5 tools being sent
4. **Try different phrasing**: "Build a todo app" vs "Can you build a todo app?"
5. **Check OpenAI API status**: api.openai.com/status

If you see errors:

- **401 Unauthorized**: Invalid API key
- **404 Not Found**: Model not available (GPT-5 may not be released yet)
- **429 Rate Limited**: Too many requests, wait a moment
- **500 Server Error**: OpenAI issue, try again later

## Future Improvements

1. Add telemetry to track tool usage rates
2. A/B test different reasoning efforts (low/medium/high)
3. Add user preference for reasoning verbosity
4. Implement retry logic for failed tool calls
5. Add tool usage analytics to reasoning panel
