# Authentication System

## Overview

Argonaut Vision uses a simple email/password authentication system for user accounts. GitHub integration is now **optional** and can be configured separately in Account Settings.

## User Authentication Flow

### 1. Registration
- Users create an account with:
  - Name
  - Email
  - Password (minimum 6 characters)
  - Password confirmation
- Accounts are stored locally in browser localStorage
- No backend required for basic functionality

### 2. Login
- Users sign in with email and password
- Session persists in localStorage
- Auto-login on page refresh if session exists

### 3. Account Management
- Users can update their profile (name, email) in Settings > Account
- Users can sign out from the user dropdown menu in the header

## GitHub Integration (Optional)

GitHub connection is now completely optional and managed separately from user authentication.

### Benefits of GitHub Integration
- Push and pull code from repositories
- Create and manage branches
- Commit changes with version control
- Collaborate with team members

### How to Connect GitHub

1. **Navigate to Settings**
   - Click your avatar in the top-right corner
   - Select "Settings" (or use the menu button)

2. **Go to Account Tab**
   - Click the "GitHub" tab

3. **Generate Personal Access Token**
   - Click "Create one on GitHub" link
   - Or visit: https://github.com/settings/tokens/new?scopes=repo,user
   - Required scopes: `repo`, `user`

4. **Enter Token**
   - Paste your GitHub Personal Access Token
   - Click "Connect GitHub"

5. **Success!**
   - Your GitHub account is now connected
   - Access GitHub features from the Git panel in any project

### GitHub Features Available
- Repository management (connect/disconnect repos per project)
- Branch creation and switching
- Commit history viewing
- Code push/pull operations
- File staging and committing

### Disconnect GitHub
- Navigate to Settings > Account > GitHub tab
- Click "Disconnect GitHub"
- This only removes GitHub integration, not your user account

## Info Banner

When GitHub is not connected, a helpful banner appears at the top of the workspace:
- Explains GitHub integration benefits
- Links directly to Settings for easy connection
- Can be dismissed if not needed

## Data Storage

### LocalStorage Keys
- `argonaut_user` - Current logged-in user
- `argonaut_users` - All registered users (email/password pairs)
- `github_token` - GitHub Personal Access Token (if connected)
- `github_user` - GitHub user information (if connected)

### Security Notes
- This is a **client-side demo implementation**
- For production use:
  - Implement proper backend authentication (e.g., Supabase Auth)
  - Never store passwords in plain text
  - Use secure token management
  - Implement proper session handling
  - Add password hashing (bcrypt, Argon2, etc.)

## Future Enhancements

Potential improvements for production:
- Backend authentication with Supabase
- OAuth 2.0 social logins (Google, GitHub)
- Two-factor authentication (2FA)
- Password reset functionality
- Email verification
- Team/organization support
- Role-based access control (RBAC)
