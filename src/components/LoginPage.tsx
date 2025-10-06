import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Sparkles, Code2, GitBranch, Zap } from 'lucide-react';
import { login, register, User } from '../lib/auth';
import { toast } from 'sonner@2.0.3';
import argonautLogo from 'figma:asset/8c3e39355636af4227161e01fc34abb344494520.png';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register state
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!loginEmail.trim() || !loginPassword.trim()) {
      toast.error('Please enter your email and password');
      return;
    }

    setIsLoading(true);
    try {
      const result = login(loginEmail, loginPassword);
      
      if (result.success && result.user) {
        toast.success(`Welcome back, ${result.user.name}!`);
        onLogin(result.user);
      } else {
        toast.error(result.error || 'Login failed');
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!registerName.trim() || !registerEmail.trim() || !registerPassword.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    if (registerPassword !== registerConfirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const result = register(registerEmail, registerPassword, registerName);
      
      if (result.success && result.user) {
        toast.success(`Welcome to Argonaut Vision, ${result.user.name}!`);
        onLogin(result.user);
      } else {
        toast.error(result.error || 'Registration failed');
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-background via-background to-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left side - Branding & Features */}
        <div className="space-y-8">
          <div className="flex items-center justify-center lg:justify-start gap-4">
            <img src={argonautLogo} alt="Argonaut Vision" className="h-12 w-12" />
            <div className="flex items-baseline gap-2.5">
              <span className="text-5xl tracking-tight" style={{ fontFamily: 'system-ui, -apple-system, sans-serif', letterSpacing: '-0.02em' }}>Argonaut</span>
              <span className="text-5xl tracking-tight" style={{ fontFamily: 'system-ui, -apple-system, sans-serif', letterSpacing: '-0.02em' }}>Vision</span>
            </div>
          </div>

          <div className="space-y-3 text-center lg:text-left">
            <h2 className="text-muted-foreground max-w-lg">
              Build stunning web applications with AI-powered development tools
            </h2>
          </div>

          <div className="grid gap-4 max-w-lg mx-auto lg:mx-0">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border/50">
              <div className="rounded-lg bg-vision-accent/10 p-2">
                <Sparkles className="h-5 w-5 text-vision-accent" />
              </div>
              <div>
                <h3 className="mb-1">AI-Powered Development</h3>
                <p className="text-sm text-muted-foreground">
                  Build faster with intelligent code generation and suggestions
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border/50">
              <div className="rounded-lg bg-vision-accent/10 p-2">
                <Code2 className="h-5 w-5 text-vision-accent" />
              </div>
              <div>
                <h3 className="mb-1">Live Preview</h3>
                <p className="text-sm text-muted-foreground">
                  See your changes in real-time with instant feedback
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border/50">
              <div className="rounded-lg bg-vision-accent/10 p-2">
                <GitBranch className="h-5 w-5 text-vision-accent" />
              </div>
              <div>
                <h3 className="mb-1">GitHub Integration</h3>
                <p className="text-sm text-muted-foreground">
                  Connect your repositories and manage version control seamlessly
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border/50">
              <div className="rounded-lg bg-vision-accent/10 p-2">
                <Zap className="h-5 w-5 text-vision-accent" />
              </div>
              <div>
                <h3 className="mb-1">Multi-Project Workspace</h3>
                <p className="text-sm text-muted-foreground">
                  Organize and switch between multiple projects effortlessly
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Login/Register Form */}
        <Card className="w-full max-w-md mx-auto lg:mx-0">
          <CardHeader>
            <CardTitle>Welcome</CardTitle>
            <CardDescription>
              Sign in to your account or create a new one
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-6">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-6">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Name</Label>
                    <Input
                      id="register-name"
                      type="text"
                      placeholder="John Doe"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="you@example.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="••••••••"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Must be at least 6 characters
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-confirm-password">Confirm Password</Label>
                    <Input
                      id="register-confirm-password"
                      type="password"
                      placeholder="••••••••"
                      value={registerConfirmPassword}
                      onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Creating account...' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 p-4 bg-muted/30 rounded-lg border border-border/50">
              <p className="text-xs text-muted-foreground text-center">
                💡 <strong>Note:</strong> Your data is stored locally in your browser. For production use with team collaboration, consider connecting to Supabase in Settings.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
