import { ReactNode } from "react";
import { Navigation } from "./Navigation";

export function Layout({ children, title, action }: { children: ReactNode; title?: string; action?: ReactNode }) {
  return (
    <div className="min-h-full bg-muted/20 dark:bg-background pb-24" style={{ minHeight: 'calc(var(--vh, 1vh) * 100)' }}>
      <header className="bg-white/80 dark:bg-card/80 backdrop-blur-md sticky top-0 z-40 border-b border-border/40 px-4 py-4 flex justify-between items-center gap-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-md shadow-orange-500/20">
            <span className="text-white font-bold text-sm">FL</span>
          </div>
          <h1 className="text-xl font-bold font-display tracking-tight text-foreground">{title || "FitLedger"}</h1>
        </div>
        {action}
      </header>
      <main className="container max-w-md mx-auto px-4 py-6">
        {children}
      </main>
      <Navigation />
    </div>
  );
}
