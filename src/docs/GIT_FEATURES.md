# Git Features for Vibe Coders

## Overview
Complete GitHub integration designed for fast, intuitive version control workflows.

## Branch Management

### Select Branch
- **Dropdown selector** - Quick switch between all branches
- Shows default branch badge
- Instantly switch context without complex commands

### Create Branch
- **Create button** (+) - One click to create new branch
- Automatically switches to new branch after creation
- Branch naming guidance (e.g., `feature/new-feature`)

### Merge Branch
- **Merge button** - Visual merge workflow
- Select target branch from dropdown
- Creates merge commit automatically
- No command line needed

### Delete Branch
- **Delete button** - Remove unused branches
- Safety checks: can't delete current or default branch
- Confirmation dialog prevents accidents

## Version Control Workflow

### Quick Actions

1. **Pull** - Get latest changes from remote
   - Downloads new commits
   - Updates file state
   - Shows number of commits pulled

2. **Push** - Send your commits to remote
   - Only enabled when you have commits to push
   - Shows number of commits (e.g., "Push (3)")
   - Clears "ahead" status after push

3. **Sync** - Pull + Push in one click
   - Ideal for keeping in sync
   - Pulls latest changes first
   - Then pushes your commits
   - One-button workflow for vibe coders

4. **Commit** - Save your changes
   - Disabled until you have changes
   - Opens dialog for commit message
   - Choose "Commit Only" or "Commit & Push"

5. **Quick Push** ⚡ - Commit + Push instantly
   - Write message and immediately push
   - Perfect for rapid iteration
   - Most common workflow in one action

## Visual Status Indicators

### Sync Status Badges
- **↑ X ahead** - You have X commits not pushed
- **↓ X behind** - Remote has X commits you don't have

### Changes Panel
- **M** - Modified files (yellow)
- **A** - Added files (green)
- **D** - Deleted files (red)
- Shows count of changed files

### Commit History
- Chronological list of all commits
- Shows message, author, timestamp
- Short SHA for reference
- Relative time (e.g., "2h ago", "3d ago")

## Workflows for Vibe Coders

### Scenario 1: Quick Fix
1. Make changes in editor
2. See files listed under "Changes"
3. Click "Quick Push" ⚡
4. Type message → "Commit & Push"
5. Done!

### Scenario 2: Feature Branch
1. Click + button to create branch
2. Name it (e.g., `feature/dark-mode`)
3. Make changes
4. Commit changes
5. Switch branch selector to main
6. Click merge button
7. Select feature branch → Merge
8. Click delete button to remove old branch

### Scenario 3: Collaboration
1. Click "Pull" to get teammate's changes
2. Make your changes
3. Click "Sync" to pull latest + push yours
4. All in sync!

### Scenario 4: Experiment Safely
1. Create new branch for experiment
2. Try things out
3. If it works: merge to main
4. If it doesn't: switch to main, delete branch
5. No mess in main branch

## Benefits for Vibe Coders

✅ **No command line** - Everything is visual and clickable
✅ **Fast workflows** - Optimized for common patterns
✅ **Clear status** - Always know where you stand
✅ **Safe defaults** - Hard to make destructive mistakes
✅ **One-click actions** - Sync, Quick Push, etc.
✅ **Visual feedback** - Toast notifications for every action
✅ **Branch strategy** - Easy to use feature branches
✅ **GitHub integration** - Real repository connection

## Tips

- Use **Quick Push** for rapid development
- Use **Sync** before starting work each day
- Create **feature branches** for new features
- **Merge often** to avoid conflicts
- **Delete merged branches** to keep things clean
- Check **Changes panel** before committing
- Read **commit history** to see what changed
