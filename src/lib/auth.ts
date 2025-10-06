// Simple authentication system for Argonaut Vision
// For production, consider using a proper auth service like Supabase Auth

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

const AUTH_STORAGE_KEY = 'argonaut_user';
const USERS_STORAGE_KEY = 'argonaut_users';

export function loadCurrentUser(): User | null {
  const stored = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!stored) return null;
  
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveCurrentUser(user: User): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

export function clearCurrentUser(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function loadUsers(): Array<{ email: string; password: string; user: User }> {
  const stored = localStorage.getItem(USERS_STORAGE_KEY);
  if (!stored) return [];
  
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function saveUsers(users: Array<{ email: string; password: string; user: User }>): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export function register(email: string, password: string, name: string): { success: boolean; error?: string; user?: User } {
  const users = loadUsers();
  
  // Check if user already exists
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { success: false, error: 'An account with this email already exists' };
  }
  
  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  
  // Validate password
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }
  
  // Create new user
  const user: User = {
    id: crypto.randomUUID(),
    email,
    name,
    createdAt: Date.now(),
  };
  
  users.push({ email, password, user });
  saveUsers(users);
  saveCurrentUser(user);
  
  return { success: true, user };
}

export function login(email: string, password: string): { success: boolean; error?: string; user?: User } {
  const users = loadUsers();
  
  const userRecord = users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  
  if (!userRecord) {
    return { success: false, error: 'Invalid email or password' };
  }
  
  saveCurrentUser(userRecord.user);
  return { success: true, user: userRecord.user };
}

export function logout(): void {
  clearCurrentUser();
}

export function updateUserProfile(updates: Partial<Pick<User, 'name' | 'email'>>): { success: boolean; error?: string; user?: User } {
  const currentUser = loadCurrentUser();
  if (!currentUser) {
    return { success: false, error: 'Not authenticated' };
  }
  
  const users = loadUsers();
  const userIndex = users.findIndex(u => u.user.id === currentUser.id);
  
  if (userIndex === -1) {
    return { success: false, error: 'User not found' };
  }
  
  // Check if email is being changed and if it's already taken
  if (updates.email && updates.email !== currentUser.email) {
    if (users.some(u => u.user.id !== currentUser.id && u.email.toLowerCase() === updates.email!.toLowerCase())) {
      return { success: false, error: 'This email is already in use' };
    }
    users[userIndex].email = updates.email;
  }
  
  // Update user
  const updatedUser = { ...currentUser, ...updates };
  users[userIndex].user = updatedUser;
  
  saveUsers(users);
  saveCurrentUser(updatedUser);
  
  return { success: true, user: updatedUser };
}
