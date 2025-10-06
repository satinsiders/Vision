# Clear Cache Instructions

## If AI Agent Still Stops After Fixes

The AI agent may have cached the old system prompt in your browser's localStorage. Follow these steps to clear it:

### Method 1: Clear Chat History (Recommended)

1. Open Argonaut Vision
2. Click the **trash icon** in the chat header
3. Confirm "Clear all chat history"
4. Send your request again

This removes all old messages that might contain the old system prompt.

### Method 2: Clear Browser Storage (Nuclear Option)

If Method 1 doesn't work:

1. Open browser DevTools (F12 or Cmd+Option+I)
2. Go to **Application** tab (Chrome) or **Storage** tab (Firefox)
3. In the left sidebar, find **Local Storage**
4. Click on your site's domain
5. Find these keys and delete them:
   - Any keys starting with `project_`
   - `active_project_id`
   - `projects`
6. Refresh the page

**⚠️ WARNING:** This will delete all your projects! Only use this if:
- You've backed up important work via GitHub or Export
- The AI is completely broken and not responding

### Method 3: Incognito/Private Window (Testing)

To test if caching is the issue:

1. Open a new Incognito/Private browser window
2. Navigate to Argonaut Vision
3. Create account or log in
4. Set API key
5. Try your request

If it works in Incognito but not in your main browser, caching is the issue.

### Method 4: Hard Refresh

Sometimes just refreshing isn't enough:

- **Windows/Linux:** Ctrl + Shift + R
- **Mac:** Cmd + Shift + R

This forces the browser to reload all files from scratch.

---

## Why This Happens

### Old System Prompts in Chat History

Each project stores its chat messages in localStorage, including the system prompt. If you:
1. Had a conversation with the old system prompt
2. We updated the system prompt
3. You continue the same conversation

The AI sees BOTH the old and new system prompts, causing confusion.

### Solution: Fresh Start

By clearing chat history, you ensure:
- ✅ Only the new system prompt is sent
- ✅ No conflicting instructions
- ✅ Clean conversation state

---

## Verify the Fix Worked

After clearing cache, test with this request:

```
create a simple button component
```

**Expected behavior:**
```
[Chat] Starting OpenAI request...
[ToolExecutor] Executing tool: write_file
[ToolExecutor] Executing tool: edit_file
[Chat] No more tool calls, conversation complete
```

**✅ Success:** AI creates files without explaining

**❌ Still broken:** See troubleshooting below

---

## Troubleshooting

### AI Still Explains After Clearing Cache

If clearing cache didn't work, check:

1. **System prompt is actually updated**
   - Open `/lib/systemPrompt.ts`
   - Look for: "🚨 CRITICAL RULE - READ THIS CAREFULLY 🚨"
   - Should say: "DO NOT output any explanatory text before starting"

2. **API request includes new system prompt**
   - Open DevTools > Network tab
   - Send a request
   - Find the OpenAI API call
   - Check Request Payload > messages[0]
   - Should have the updated CRITICAL RULE text

3. **max_completion_tokens is set**
   - In the same API request
   - Check Request Payload
   - Should see: `"max_completion_tokens": 16000`

### Console Shows Warnings

If you see:
```
[Chat] 🚨 AI IS EXPLAINING INSTEAD OF BUILDING!
[Chat] Attempting to auto-correct by sending continuation prompt...
```

This means:
- ✅ Detection is working
- ✅ Auto-correction is attempting to fix the issue
- ❌ The AI is still misbehaving despite the strong prompt

**Next steps:**
1. Wait for the auto-correction to complete
2. If it works, the AI should create files
3. If it fails again, the system prompt may need to be even stronger

### Auto-Correction Kicks In Every Time

This means the AI model (gpt-5-mini) may not be following instructions well. Try:

1. **Be more specific in your request**
   - ❌ "create a landing page"
   - ✅ "create a landing page with hero, features, and footer components"

2. **Use imperative commands**
   - ❌ "can you create..."
   - ✅ "create"

3. **Consider different model**
   - Try gpt-4o or gpt-4o-mini instead of gpt-5-mini
   - Change in `/lib/openai.ts`, line 71

---

## Prevention

To avoid this issue in the future:

1. **Clear chat between major updates** - If system prompts change, start fresh conversations
2. **Use GitHub backup** - Export your projects regularly
3. **Test in incognito** - Verify fixes work without cache
4. **Monitor console** - Watch for warning messages

---

## Quick Command Reference

### Open DevTools
- **Chrome/Edge:** F12 or Cmd+Option+I (Mac) or Ctrl+Shift+I (Windows/Linux)
- **Firefox:** F12 or Cmd+Option+K (Mac) or Ctrl+Shift+K (Windows/Linux)
- **Safari:** Cmd+Option+C (need to enable Developer menu first)

### Clear Specific localStorage Item
```javascript
// In browser console (DevTools)
localStorage.removeItem('projects');
localStorage.removeItem('active_project_id');
```

### Clear All localStorage
```javascript
// ⚠️ WARNING: Deletes everything!
localStorage.clear();
```

### Check Current System Prompt
```javascript
// In browser console after sending a message
// Network tab > find OpenAI request > Preview > messages
// First message should be role: "system"
```

---

**Last Updated:** 2025-10-06