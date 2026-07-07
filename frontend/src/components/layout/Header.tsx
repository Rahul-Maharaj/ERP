'use client';
import { useUIStore } from '@/store/auth';
import { Menu, Bell, Search } from 'lucide-react';
import { motion } from 'framer-motion';

export function Header({ title }: { title?: string }) {
  const { toggleSidebar } = useUIStore();
  return (
    <header className="h-14 border-b border-border bg-background/80 backdrop-blur-sm flex items-center justify-between px-5 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <button onClick={toggleSidebar} className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
          <Menu className="h-4 w-4" />
        </button>
        {title && <h2 className="text-sm font-semibold font-display text-foreground hidden sm:block">{title}</h2>}
      </div>
      <div className="flex items-center gap-2">
        <button className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
          <Bell className="h-4 w-4" />
        </button>
        <div className="h-6 w-px bg-border" />
        <div className="text-xs text-muted-foreground hidden md:block">
          {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </header>
  );
}
