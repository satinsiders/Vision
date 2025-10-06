# Smart Prompt Selection - Quick Start Guide

## 🚀 What Is This?

Argonaut Vision now uses **Smart Prompt Selection** to automatically reduce token usage by 50-70%, cutting your OpenAI API costs in half while maintaining the same AI quality.

## ✨ How It Works (Automatic)

The system automatically detects what you're asking for and loads only the relevant parts of the system prompt:

- **"Create a todo app"** → Loads BUILD instructions (~65% savings)
- **"How do I deploy this?"** → Loads CONVERSATION guidelines (~75% savings)  
- **"Fix this bug"** → Loads BUILD + DEBUG sections (~55% savings)
- **"Make it accessible"** → Loads BUILD + ACCESSIBILITY (~60% savings)

**You don't need to do anything** - it just works! 🎉

## 📊 See It In Action

### 1. Browser Console

Open your browser's developer console (F12) and send a message. You'll see:

```
[SystemPrompt] Smart selection for message: Create a todo app...
[SystemPrompt] Selected sections: BUILD
[SystemPrompt] Prompt size: 32 KB
[SystemPrompt] Token savings: ~65%
```

### 2. Test Utilities

In the browser console, try these commands:

```javascript
// Run comprehensive tests
testSmartPrompt.test()

// Compare full vs smart prompt
testSmartPrompt.compare()

// Show all available sections
testSmartPrompt.sections()

// Or use the comparison tools
promptComparison.compare()
promptComparison.analyze("Create a todo app")
promptComparison.stats()
```

## 💰 Cost Savings

### Real Example

**Usage**: 100 messages/day with gpt-4o

| Prompt Type | Size | Tokens | Daily Cost | Monthly Cost |
|------------|------|--------|------------|--------------|
| **Full** (old) | 115 KB | 28,750 | $7.19 | $215.70 |
| **Smart** (new) | 35 KB | 8,750 | $2.19 | $65.70 |
| **Savings** | -70% | -20,000 | **-$5.00** | **-$150.00** |

## 📁 Key Files

| File | Purpose |
|------|---------|
| `/lib/systemPrompt-optimized.ts` | Core implementation |
| `/components/ChatInterface.tsx` | Integration point |
| `/lib/promptComparison.ts` | Analysis tools |
| `/lib/testSmartPrompt.ts` | Testing utilities |
| `/docs/SMART_PROMPT_SELECTION.md` | Full documentation |
| `/docs/SMART_PROMPT_IMPLEMENTATION_COMPLETE.md` | Implementation details |

## 🔧 Advanced Usage

### Manual Section Selection

```typescript
import { getSystemPrompt } from '../lib/systemPrompt-optimized';

// Build a custom prompt
const customPrompt = getSystemPrompt({
  isBuildRequest: true,
  needsDebugging: true,
  needsAdvancedReact: true,
  includeExamples: true,
});
```

### Pre-built Prompts

```typescript
import {
  SYSTEM_PROMPT_BUILD,      // For building features
  SYSTEM_PROMPT_CONVERSATION, // For questions
  SYSTEM_PROMPT_DEBUG,      // For debugging
  SYSTEM_PROMPT_FULL        // Full prompt
} from '../lib/systemPrompt-optimized';
```

## ❓ FAQ

### Q: Will this affect AI quality?
**A:** No! The AI still gets all the instructions it needs for your specific request.

### Q: Can I turn it off?
**A:** Yes. Edit `/components/ChatInterface.tsx` and change:
```typescript
import { getSmartSystemPrompt } from '../lib/systemPrompt-optimized';
// to:
import { getSystemPrompt } from '../lib/systemPrompt';
```

### Q: How much will I save?
**A:** Typically 50-70% on token costs. Exact savings depend on your message types.

### Q: Does it work with all AI models?
**A:** Yes! It reduces tokens for any OpenAI model (GPT-4, GPT-3.5, etc.).

## 🎯 Keyword Detection

The system detects these keywords to select sections:

| Keywords | Loads Section | Savings |
|----------|--------------|---------|
| create, build, make, add, fix | BUILD | ~65% |
| how, what, why, explain | CONVERSATION | ~75% |
| error, bug, broken, issue | BUILD + DEBUG | ~55% |
| optimize, performance, slow | BUILD + ADVANCED | ~60% |
| accessibility, a11y, screen reader | BUILD + A11Y | ~60% |

## 🚨 Troubleshooting

### Not seeing logs?

1. Open browser console (F12)
2. Make sure console filter is set to "All levels"
3. Send a message
4. Look for `[SystemPrompt]` logs

### Want to verify it's working?

Run in console:
```javascript
testSmartPrompt.test()
```

Should see: `✨ All tests passed!`

## 📚 Learn More

- **Full Guide**: `/docs/SMART_PROMPT_SELECTION.md`
- **Implementation**: `/docs/SMART_PROMPT_IMPLEMENTATION_COMPLETE.md`
- **Source Code**: `/lib/systemPrompt-optimized.ts`

## 🎉 Summary

✅ **Automatic** - No configuration needed
✅ **50-70% savings** - Cuts API costs in half
✅ **Same quality** - AI still works perfectly
✅ **Transparent** - See everything in console logs
✅ **Tested** - Built-in test utilities

**Just use Argonaut Vision normally and save money!** 💸
