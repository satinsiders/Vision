export const mockFileContents: Record<string, string> = {
  'App.tsx': `import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Features } from './components/Features';

export default function App() {
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
      <Features />
    </div>
  );
}`,
  
  'Header.tsx': `import { Button } from './ui/button';

export function Header() {
  return (
    <header className="py-4 px-8 border-b">
      <nav className="flex items-center justify-between">
        <div className="font-bold">Logo</div>
        <div className="flex gap-6">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
        </div>
        <Button>Get Started</Button>
      </nav>
    </header>
  );
}`,
  
  'Hero.tsx': `export function Hero() {
  return (
    <section className="py-20 px-8 text-center">
      <h1 className="text-5xl font-bold mb-6">
        Build Your Next SaaS Product Faster
      </h1>
      <p className="text-xl mb-8">
        The complete platform for modern teams
      </p>
      <div className="flex gap-4 justify-center">
        <button className="px-6 py-3 bg-primary text-white rounded">
          Get Started Free
        </button>
        <button className="px-6 py-3 border rounded">
          Watch Demo
        </button>
      </div>
    </section>
  );
}`,
  
  'Features.tsx': `import { Card } from './ui/card';

const features = [
  { title: 'Fast', description: 'Lightning fast performance' },
  { title: 'Secure', description: 'Enterprise-grade security' },
  { title: 'Scalable', description: 'Scales with your needs' },
];

export function Features() {
  return (
    <section className="py-16 px-8">
      <h2 className="text-3xl font-bold text-center mb-12">
        Everything you need to succeed
      </h2>
      <div className="grid grid-cols-3 gap-8 max-w-6xl mx-auto">
        {features.map((feature) => (
          <Card key={feature.title} className="p-6">
            <h3 className="font-bold mb-2">{feature.title}</h3>
            <p className="text-muted-foreground">{feature.description}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}`,
  
  'button.tsx': `import { cn } from './utils';

interface ButtonProps {
  children: React.ReactNode;
  variant?: 'default' | 'ghost';
  size?: 'default' | 'sm';
  className?: string;
}

export function Button({ children, className }: ButtonProps) {
  return (
    <button className={cn("px-4 py-2 rounded", className)}>
      {children}
    </button>
  );
}`,
  
  'card.tsx': `import { cn } from './utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn("border rounded-lg", className)}>
      {children}
    </div>
  );
}`,
  
  'dialog.tsx': `// Dialog component implementation
export function Dialog() {
  return null;
}`,
  
  'globals.css': `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #ffffff;
  --foreground: #000000;
  --primary: #0066ff;
}

.dark {
  --background: #000000;
  --foreground: #ffffff;
  --primary: #3b82f6;
}`,
};
