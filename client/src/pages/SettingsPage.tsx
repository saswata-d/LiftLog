import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileDown, FileJson, FileSpreadsheet, Database, Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";

export default function SettingsPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark" | null;
    if (saved) {
      setTheme(saved);
      document.documentElement.classList.toggle("dark", saved === "dark");
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const handleExport = (type: 'json' | 'csv') => {
    window.location.href = `/api/export/${type}`;
  };

  return (
    <Layout title="Settings">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-orange-500" />
              Data Export
            </CardTitle>
            <CardDescription>Export your workout data including exercises, photos, and videos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
             <Button 
               variant="outline" 
               className="w-full justify-start hover:border-orange-500/50" 
               onClick={() => handleExport('json')}
               data-testid="button-export-json"
             >
               <FileJson className="mr-2 h-4 w-4 text-orange-500" /> Export as JSON
             </Button>
             <Button 
               variant="outline" 
               className="w-full justify-start hover:border-orange-500/50" 
               onClick={() => handleExport('csv')}
               data-testid="button-export-csv"
             >
               <FileSpreadsheet className="mr-2 h-4 w-4 text-orange-500" /> Export as CSV
             </Button>
             <p className="text-xs text-muted-foreground mt-2">
               JSON export includes all data: exercises, routines, workouts, sets, and media URLs (thumbnails & videos).
             </p>
          </CardContent>
        </Card>

        <Card>
           <CardHeader>
             <CardTitle>Appearance</CardTitle>
           </CardHeader>
           <CardContent className="space-y-3">
              <Button 
                variant="outline"
                className="w-full justify-between"
                onClick={toggleTheme}
                data-testid="button-toggle-theme"
              >
                <div className="flex items-center">
                  {theme === "light" ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
                  <span className="text-sm font-medium">Theme</span>
                </div>
                <span className="text-xs text-muted-foreground">{theme === "light" ? "Light" : "Dark"}</span>
              </Button>
           </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground pt-8">
           <div className="flex items-center justify-center gap-2 mb-2">
             <div className="w-6 h-6 rounded bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
               <span className="text-white font-bold text-xs">FL</span>
             </div>
             <span className="font-bold">FitLedger</span>
           </div>
           <p>Version 1.0.0</p>
        </div>
      </div>
    </Layout>
  );
}
