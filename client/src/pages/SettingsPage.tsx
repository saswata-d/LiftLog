import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileDown, LogOut, Moon, Sun, Database } from "lucide-react";

export default function SettingsPage() {
  const handleExport = (type: 'json' | 'csv') => {
    window.location.href = `/api/export/${type}`;
  };

  return (
    <Layout title="Settings">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Data Management</CardTitle>
            <CardDescription>Export your workout data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
             <Button variant="outline" className="w-full justify-start" onClick={() => handleExport('json')}>
               <FileDown className="mr-2 h-4 w-4" /> Export as JSON
             </Button>
             <Button variant="outline" className="w-full justify-start" onClick={() => handleExport('csv')}>
               <FileDown className="mr-2 h-4 w-4" /> Export as CSV
             </Button>
          </CardContent>
        </Card>

        <Card>
           <CardHeader>
             <CardTitle>Appearance</CardTitle>
           </CardHeader>
           <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                 <div className="flex items-center">
                    <Sun className="w-4 h-4 mr-2" /> 
                    <span className="text-sm font-medium">Theme</span>
                 </div>
                 <span className="text-xs text-muted-foreground">Light (System)</span>
              </div>
           </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground pt-8">
           <p>Fitness Tracker v1.0.0</p>
           <p>Built with ❤️</p>
        </div>
      </div>
    </Layout>
  );
}
