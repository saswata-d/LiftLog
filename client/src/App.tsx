import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Loader2, Dumbbell } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import ExercisesPage from "@/pages/ExercisesPage";
import RoutinesPage from "@/pages/RoutinesPage";
import WorkoutPage from "@/pages/WorkoutPage";
import HistoryPage from "@/pages/HistoryPage";
import SettingsPage from "@/pages/SettingsPage";
import NotFound from "@/pages/not-found";

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ minHeight: 'calc(var(--vh, 1vh) * 100)' }}>
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-br from-orange-50 to-white dark:from-gray-900 dark:to-gray-800">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-xl shadow-orange-500/30 mb-6">
          <Dumbbell className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl font-bold font-display text-center mb-2">LiftLog</h1>
        <p className="text-muted-foreground text-center mb-8 max-w-sm">
          Track your strength training with minimal friction. Log sets, build routines, and see your progress.
        </p>
        <Button 
          asChild
          size="lg"
          className="bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 shadow-lg px-8"
        >
          <a href="/api/login" data-testid="button-login" className="flex items-center gap-3">
            <SiGoogle className="w-5 h-5" />
            Sign in with Google
          </a>
        </Button>
      </div>
      <footer className="p-4 text-center text-xs text-muted-foreground border-t">
        LiftLog - Your Personal Strength Training Tracker
      </footer>
    </div>
  );
}

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/" component={WorkoutPage} />
      <Route path="/exercises" component={ExercisesPage} />
      <Route path="/routines" component={RoutinesPage} />
      <Route path="/history" component={HistoryPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ minHeight: 'calc(var(--vh, 1vh) * 100)' }}>
        <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return <AuthenticatedRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
