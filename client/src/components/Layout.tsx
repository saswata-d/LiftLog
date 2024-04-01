import { ReactNode } from "react";
import { Navigation } from "./Navigation";

export function Layout({ children, title, action }: { children: ReactNode; title?: string; action?: ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/20 pb-24">
      {title && (
        <header className="bg-white/80 backdrop-blur-md sticky top-0 z-40 border-b border-border/40 px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">{title}</h1>
          {action}
        </header>
      )}
      <main className="container max-w-md mx-auto px-4 py-6">
        {children}
      </main>
      <Navigation />
    </div>
  );
}
