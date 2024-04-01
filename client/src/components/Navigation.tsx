import { Link, useLocation } from "wouter";
import { Dumbbell, ListChecks, PlayCircle, CalendarClock, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { href: "/exercises", icon: Dumbbell, label: "Exercises" },
    { href: "/routines", icon: ListChecks, label: "Routines" },
    { href: "/", icon: PlayCircle, label: "Workout", isPrimary: true },
    { href: "/history", icon: CalendarClock, label: "History" },
    { href: "/settings", icon: Settings, label: "Settings" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-card border-t border-border/50 pb-safe z-50">
      <div className="flex justify-around items-end h-16 px-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.label} href={item.href} className="flex-1 group" data-testid={`nav-${item.label.toLowerCase()}`}>
              <div className="flex flex-col items-center justify-center p-2 cursor-pointer touch-manipulation">
                <div className={cn(
                  "flex items-center justify-center transition-all duration-300",
                  item.isPrimary ? 
                    "w-12 h-12 mb-6 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/30 translate-y-2" : 
                    "w-6 h-6 mb-1 text-muted-foreground group-hover:text-orange-500",
                  isActive && !item.isPrimary && "text-orange-500 scale-110"
                )}>
                  <item.icon className={cn(item.isPrimary ? "w-6 h-6" : "w-5 h-5")} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                {!item.isPrimary && (
                  <span className={cn(
                    "text-[10px] font-medium transition-colors",
                    isActive ? "text-orange-500" : "text-muted-foreground group-hover:text-orange-500"
                  )}>
                    {item.label}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
