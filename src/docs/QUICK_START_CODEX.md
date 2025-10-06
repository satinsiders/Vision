# Quick Start: GPT-5 Codex

## TL;DR

**GPT-5 Codex is now the default model.** It combines reasoning (like o1) with tool execution (like GPT-4o). Just start chatting - you'll see it think, then build.

## 30-Second Start

1. **Open the app** → GPT-5 Codex is already selected
2. **Type your request:** "Build a todo app"
3. **Watch reasoning:** Amber box shows the plan
4. **See execution:** Tools create your files
5. **Done!** Your app is built

## What You'll See

### 1. Reasoning (Amber Box)
```
🚀 GPT-5 Codex Reasoning
─────────────────────────
Planning todo app:
- Task list component with add/delete
- Local storage persistence
- Input with validation
- List with checkboxes
Starting with TodoApp.tsx...
```

### 2. Tool Execution (Auto)
```
🔧 Using write_file...
   Created: TodoApp.tsx
   
🔧 Using edit_file...
   Updated: App.tsx
```

### 3. Response
```
✨ Created a complete todo app with:
- Add/delete tasks
- Mark as complete
- Persistent storage
- Clean UI
```

## Common Requests

### Build a Component
```
"Create a modal dialog component"
```

### Add Features
```
"Add dark mode support"
```

### Fix Issues
```
"The button click isn't working, fix it"
```

### Refactor Code
```
"Extract the form validation into a custom hook"
```

## Model Selector

Top of chat interface:

```
🚀 GPT-5 Codex ▼     🧠+🔧 Full Power
```

**Options:**
- 🚀 GPT-5 Codex ← **Recommended (default)**
- GPT-4o ← Fast, no reasoning visibility
- GPT-4o Mini ← Fastest, simple tasks
- o1 ← Deep reasoning, no tools
- o1 Mini ← Balanced reasoning, no tools
- o1 Preview ← Experimental reasoning

**When to Switch:**
- 95% of the time: Stay on Codex
- Very complex analysis: Switch to o1
- Super quick task: Switch to GPT-4o Mini

## Keyboard Shortcuts

- **Enter:** Send message
- **Escape:** Stop generation (during reasoning or response)
- **Shift+Enter:** New line in input

## Stop Generation

If reasoning is going wrong:
1. Press **Escape** or click **Stop** button
2. Clarify your request
3. Try again

## Reasoning Panel

Right sidebar → "Reasoning" tab

- See all reasoning history
- Expand/collapse sections
- Review past thinking
- Learn from AI's approach

## Tips

### Be Specific
❌ "Make a form"
✅ "Create a contact form with name, email, message, and validation"

### Build Incrementally
1. "Create a button component"
2. "Add loading and disabled states"
3. "Add variants: primary, secondary, outline"

### Reference Existing Code
"Update LoginForm to match the style of RegisterForm"

### Ask Questions
"Why did you use useCallback here?"

## What to Expect

### Speed
- Simple task: 3-5 seconds
- Medium task: 5-10 seconds
- Complex task: 10-30 seconds

### Quality
- Production-ready code
- Best practices followed
- Clean, maintainable
- Fully functional

### Reasoning
- Shows the plan first
- Explains approach
- Transparent thinking
- Learn from it

## Example Session

```
You: "Build a login form with validation"

[3 seconds - Codex Reasoning shown]
Creating login form with:
- Email/password fields
- Client-side validation
- Error states
- Submit handling
Using react-hook-form + zod...

[5 seconds - Tools execute]
✓ Created LoginForm.tsx
✓ Updated App.tsx

Codex: "Created a login form with email/password 
validation using react-hook-form and zod schema 
validation. Includes error messages and submit handling."

[Total: 8 seconds]
```

## Troubleshooting

### "Not seeing reasoning"
- Check model selector shows "🚀 GPT-5 Codex"
- Reasoning appears in amber box above response

### "It's not creating files"
- Codex should auto-execute tools
- Check for tool execution indicators (🔧)
- Try being more explicit: "Create the file LoginForm.tsx"

### "Reasoning is too long"
- Add to prompt: "Be brief in reasoning"
- Or just let it finish - thorough reasoning = better code

### "Model not available"
- Ensure you have OpenAI API key set
- Check API key has access to GPT-5 models
- Settings → OpenAI API Key

## Next Steps

1. **Try it:** Ask Codex to build something
2. **Read reasoning:** Learn from its approach
3. **Iterate:** Build on what it creates
4. **Explore:** Try different types of requests

## Documentation

- **Full Guide:** `/docs/GPT5_CODEX.md`
- **Integration Details:** `/docs/GPT5_O1_INTEGRATION.md`
- **Implementation:** `/docs/IMPLEMENTATION_SUMMARY.md`

## Need Help?

Just ask Codex:
```
"How should I structure a multi-step form?"
"What's the best way to handle authentication?"
"Show me how to optimize this component"
```

It will reason through the answer, then potentially create example code!

---

**Remember:** GPT-5 Codex is your coding partner. It thinks out loud (reasoning), then builds (tools). Watch, learn, and create amazing things together! 🚀
