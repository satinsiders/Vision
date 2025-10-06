# GitHub OAuth Setup Guide

This guide explains how to set up GitHub OAuth for Figma Make in a production environment.

## Overview

Figma Make uses GitHub OAuth to authenticate users and enable seamless version control integration. The current implementation uses a demo mode with Personal Access Tokens, but can be easily upgraded to full OAuth.

## Setting Up GitHub OAuth (Production)

### 1. Create a GitHub App

1. Go to [GitHub Settings > Developer settings > GitHub Apps](https://github.com/settings/apps)
2. Click "New GitHub App"
3. Fill in the required information:
   - **GitHub App name**: Figma Make (or your preferred name)
   - **Homepage URL**: Your production URL (e.g., `https://figmamake.example.com`)
   - **Callback URL**: `https://figmamake.example.com/auth/github/callback`
   - **Webhook**: Uncheck "Active" (not needed for OAuth)

### 2. Set Permissions

Under "Repository permissions", set:
- **Contents**: Read and write
- **Workflows**: Read and write
- **Metadata**: Read-only (automatically set)

Under "Account permissions":
- **Email addresses**: Read-only

### 3. Get Your Credentials

After creating the app:
1. Note your **Client ID** 
2. Generate a **Client Secret** and save it securely
3. Download the private key (optional, for advanced features)

### 4. Update the Code

In `/lib/github.ts`, update the OAuth configuration:

```typescript
const GITHUB_CLIENT_ID = 'your_client_id_here';
const REDIRECT_URI = 'https://figmamake.example.com/auth/github/callback';
```

### 5. Create a Backend Callback Handler

You'll need a backend endpoint to handle the OAuth callback. Here's a Node.js/Express example:

```javascript
app.get('/auth/github/callback', async (req, res) => {
  const { code, state } = req.query;
  
  // Verify state to prevent CSRF attacks
  // Exchange code for access token
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  
  const data = await response.json();
  const accessToken = data.access_token;
  
  // Get user information
  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      'Authorization': `token ${accessToken}`,
    },
  });
  
  const user = await userResponse.json();
  
  // Store token securely and redirect to app
  // Option 1: Set secure, httpOnly cookie
  // Option 2: Return token to frontend (less secure)
  
  res.redirect(`/?token=${accessToken}&user=${encodeURIComponent(JSON.stringify(user))}`);
});
```

### 6. Security Considerations

1. **Never expose your client secret** in frontend code
2. **Use HTTPS** in production
3. **Implement CSRF protection** using the state parameter
4. **Store tokens securely** (httpOnly cookies or secure storage)
5. **Implement token refresh** for long-lived sessions
6. **Add rate limiting** to prevent abuse

## Demo Mode (Current Implementation)

For development and testing, Figma Make supports Personal Access Tokens:

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Select scopes:
   - `repo` - Full control of private repositories
   - `workflow` - Update GitHub Actions workflows
   - `user:email` - Read user email addresses
4. Generate and copy the token
5. Use it to sign in to Figma Make

## User Flow

### OAuth Flow (Production)

1. User clicks "Continue with GitHub"
2. Redirects to GitHub authorization page
3. User approves permissions
4. GitHub redirects to callback URL with code
5. Backend exchanges code for access token
6. User is authenticated and redirected to app

### Token Flow (Demo)

1. User selects "Personal Token" tab
2. User generates token on GitHub
3. User pastes token into Figma Make
4. Token is validated
5. User is authenticated

## Repository Connection

Once authenticated, users can:

1. **Connect to existing repositories**
   - Search their repositories
   - Select one to connect
   - All git operations work through UI

2. **Create new repositories**
   - Enter repository name
   - Choose public/private
   - Repository is created and connected automatically

All git operations (commit, push, pull, branch management) are handled through natural language and UI buttons - no command line required!

## Troubleshooting

### "Invalid token" error
- Ensure token has correct scopes
- Check token hasn't expired
- Verify token is for the correct account

### Repository not found
- Check repository permissions
- Verify user has access
- Ensure repository exists

### Push/pull errors
- Verify repository permissions are read+write
- Check branch exists
- Ensure no conflicts in the repository

## Next Steps

- Implement proper backend OAuth flow
- Add token refresh mechanism
- Implement webhook support for live updates
- Add team/organization repository support
- Implement fine-grained permissions
