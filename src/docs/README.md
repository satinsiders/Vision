# Argonaut Vision Documentation

## 🚀 Quick Start

**New to Argonaut Vision?** Start here:
- [Quick Start with GPT-5 Codex](QUICK_START_CODEX.md) - 30-second guide to get building

## 📚 Core Documentation

### AI Models
- [**GPT-5 Codex Guide**](GPT5_CODEX.md) ⭐ **Recommended** - Complete guide to the default AI model
- [GPT-5 & o1 Integration](GPT5_O1_INTEGRATION.md) - All available models explained
- [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - Technical overview of AI system

### Features
- [Simple Chat System](SIMPLE_CHAT_REWRITE.md) - How the chat engine works
- [Chat System Integration](CHAT_SYSTEM_INTEGRATION.md) - Reasoning tracking & stop functionality
- [Authentication](AUTHENTICATION.md) - User authentication system
- [GitHub Integration](GITHUB_LOGIN_FEATURE.md) - GitHub OAuth and features
- [Version Control](GIT_FEATURES.md) - Git features and usage

### Implementation Details
- [GPT-5 Codex Implementation](GPT5_CODEX_IMPLEMENTATION.md) - Technical implementation details
- [Smart Prompts](SMART_PROMPT_IMPLEMENTATION_COMPLETE.md) - Intelligent prompt handling
- [Prompt Selection](SMART_PROMPT_SELECTION.md) - How prompt optimization works

### Setup & Configuration
- [GitHub OAuth Setup](GITHUB_OAUTH_SETUP.md) - Configure GitHub integration
- [Clear Cache Instructions](CLEAR_CACHE_INSTRUCTIONS.md) - Reset application state

## 🎯 By Use Case

### I want to build an app
→ [Quick Start](QUICK_START_CODEX.md) - Just start chatting with GPT-5 Codex

### I want to understand the AI models
→ [GPT-5 Codex Guide](GPT5_CODEX.md) - Everything about Codex
→ [GPT-5 & o1 Integration](GPT5_O1_INTEGRATION.md) - All models compared

### I want to know how it works
→ [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - System overview
→ [Simple Chat System](SIMPLE_CHAT_REWRITE.md) - Chat engine details

### I want to configure features
→ [GitHub OAuth Setup](GITHUB_OAUTH_SETUP.md) - GitHub integration
→ [Authentication](AUTHENTICATION.md) - User system

### I'm having issues
→ [Clear Cache Instructions](CLEAR_CACHE_INSTRUCTIONS.md) - Reset everything
→ [GPT-5 Codex Guide - Troubleshooting](GPT5_CODEX.md#troubleshooting) - Common issues

## 📖 Documentation Index

### AI & Chat
| Document | Description | Audience |
|----------|-------------|----------|
| [QUICK_START_CODEX.md](QUICK_START_CODEX.md) | 30-second start guide | Everyone |
| [GPT5_CODEX.md](GPT5_CODEX.md) | Complete Codex guide | Users & Developers |
| [GPT5_O1_INTEGRATION.md](GPT5_O1_INTEGRATION.md) | All models explained | Advanced Users |
| [GPT5_CODEX_IMPLEMENTATION.md](GPT5_CODEX_IMPLEMENTATION.md) | Implementation details | Developers |
| [SIMPLE_CHAT_REWRITE.md](SIMPLE_CHAT_REWRITE.md) | Chat engine architecture | Developers |
| [CHAT_SYSTEM_INTEGRATION.md](CHAT_SYSTEM_INTEGRATION.md) | Reasoning & controls | Developers |
| [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) | System overview | Everyone |

### Features & Integrations
| Document | Description | Audience |
|----------|-------------|----------|
| [AUTHENTICATION.md](AUTHENTICATION.md) | User authentication | Developers |
| [GITHUB_LOGIN_FEATURE.md](GITHUB_LOGIN_FEATURE.md) | GitHub OAuth | Users & Developers |
| [GITHUB_OAUTH_SETUP.md](GITHUB_OAUTH_SETUP.md) | GitHub configuration | Administrators |
| [GIT_FEATURES.md](GIT_FEATURES.md) | Version control | Users |

### Advanced Topics
| Document | Description | Audience |
|----------|-------------|----------|
| [SMART_PROMPT_IMPLEMENTATION_COMPLETE.md](SMART_PROMPT_IMPLEMENTATION_COMPLETE.md) | Smart prompts | Developers |
| [SMART_PROMPT_SELECTION.md](SMART_PROMPT_SELECTION.md) | Prompt optimization | Developers |
| [README_SMART_PROMPTS.md](README_SMART_PROMPTS.md) | Prompt system overview | Developers |

### Maintenance
| Document | Description | Audience |
|----------|-------------|----------|
| [CLEAR_CACHE_INSTRUCTIONS.md](CLEAR_CACHE_INSTRUCTIONS.md) | Reset application | Users |

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                  Argonaut Vision                     │
│         AI-Powered Web App Builder                   │
└─────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
   ┌─────────┐      ┌─────────┐      ┌─────────┐
   │   UI    │      │   AI    │      │  Tools  │
   │ Layer   │◄────►│ Engine  │◄────►│ System  │
   └─────────┘      └─────────┘      └─────────┘
        │                  │                  │
        │            ┌─────┴─────┐           │
        │            ▼           ▼           │
        │      ┌──────────┐ ┌──────────┐    │
        │      │ Codex/o1 │ │ GPT-4o   │    │
        │      │Reasoning │ │  Tools   │    │
        │      └──────────┘ └──────────┘    │
        │                                    │
        └────────────────┬───────────────────┘
                         │
                    ┌────┴────┐
                    ▼         ▼
              ┌─────────┐ ┌─────────┐
              │  File   │ │Version  │
              │ System  │ │Control  │
              └─────────┘ └─────────┘
```

## 🎓 Learning Path

### Beginner
1. [Quick Start](QUICK_START_CODEX.md) - Get started immediately
2. [GPT-5 Codex Guide](GPT5_CODEX.md) - Understand the AI
3. Try building something simple

### Intermediate
1. [GPT-5 & o1 Integration](GPT5_O1_INTEGRATION.md) - Explore all models
2. [Chat System Integration](CHAT_SYSTEM_INTEGRATION.md) - Advanced features
3. [Version Control](GIT_FEATURES.md) - Project management

### Advanced
1. [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - System architecture
2. [Simple Chat System](SIMPLE_CHAT_REWRITE.md) - Engine internals
3. [GPT-5 Codex Implementation](GPT5_CODEX_IMPLEMENTATION.md) - Deep dive

## 🔑 Key Concepts

### GPT-5 Codex
The default AI model that combines:
- **Reasoning:** Shows you its thinking process
- **Tools:** Executes code to build your app
- **Optimized:** Specifically trained for coding

[Read more →](GPT5_CODEX.md)

### Reasoning Panel
Watch the AI think in real-time:
- See planning before execution
- Understand decision-making
- Learn from AI's approach
- Review history

[Read more →](CHAT_SYSTEM_INTEGRATION.md)

### Tool Execution
AI can modify your project:
- Create files
- Edit code
- Delete files
- Search content

[Read more →](SIMPLE_CHAT_REWRITE.md)

### Version Control
Track changes and collaborate:
- Git integration
- Commit history
- Branch management
- GitHub sync

[Read more →](GIT_FEATURES.md)

## 🚀 Model Comparison

| Model | Reasoning | Tools | Speed | Best For |
|-------|-----------|-------|-------|----------|
| **GPT-5 Codex** | ✅ | ✅ | Fast | **Everything** ⭐ |
| GPT-4o | ❌ | ✅ | Fast | Quick tasks |
| GPT-4o Mini | ❌ | ✅ | Fastest | Simple tasks |
| o1 | ✅ | ❌ | Slow | Analysis only |
| o1 Mini | ✅ | ❌ | Medium | Planning only |

**Recommendation:** Use GPT-5 Codex for 95% of tasks.

[Full comparison →](GPT5_O1_INTEGRATION.md)

## 📝 Recent Changes

### Latest: GPT-5 Codex Integration (Current)
- Added GPT-5 Codex as default model
- Native reasoning + tool execution
- Optimized for coding workflows
- Comprehensive documentation

[Full details →](GPT5_CODEX_IMPLEMENTATION.md)

### Previous: Simple Chat Rewrite
- Rebuilt chat engine from scratch
- Added stop functionality
- Improved reasoning tracking
- Enhanced reliability

[Full details →](SIMPLE_CHAT_REWRITE.md)

## 🤝 Contributing

Want to improve the documentation?

1. Identify what's missing or unclear
2. Create/update the relevant `.md` file
3. Follow existing formatting
4. Add to this README index

## 📬 Support

### Common Issues
- **Can't see reasoning:** Check model is GPT-5 Codex
- **No file changes:** Ensure API key has model access
- **Tool not executing:** Try being more explicit in request
- **App not working:** Try [Clear Cache](CLEAR_CACHE_INSTRUCTIONS.md)

### Getting Help
1. Check [Quick Start](QUICK_START_CODEX.md) troubleshooting
2. Review [GPT-5 Codex Guide](GPT5_CODEX.md) FAQ
3. Clear cache and try again
4. Ask GPT-5 Codex directly!

## 🎯 Quick Links

**Most Important:**
- [Quick Start](QUICK_START_CODEX.md) - Start here
- [GPT-5 Codex Guide](GPT5_CODEX.md) - Main documentation
- [All Models Explained](GPT5_O1_INTEGRATION.md) - Model comparison

**Setup:**
- [GitHub OAuth](GITHUB_OAUTH_SETUP.md) - Connect GitHub
- [Clear Cache](CLEAR_CACHE_INSTRUCTIONS.md) - Reset app

**Development:**
- [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - Overview
- [Chat Engine](SIMPLE_CHAT_REWRITE.md) - Architecture
- [Codex Implementation](GPT5_CODEX_IMPLEMENTATION.md) - Details

---

**Welcome to Argonaut Vision** - Where AI reasoning meets executable code. Happy building! 🚀
