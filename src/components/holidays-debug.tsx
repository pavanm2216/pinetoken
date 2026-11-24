import { useState, useEffect } from "react";
import { fetchAllHolidays, getHolidayStats } from "@/lib/holiday-queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

export function HolidaysDebugView() {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [holidaysData, statsData] = await Promise.all([
          fetchAllHolidays(),
          getHolidayStats(),
        ]);
        setHolidays(holidaysData);
        setStats(statsData);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load holidays");
        console.error("Error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading holidays data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800 font-semibold">Error loading holidays:</p>
        <p className="text-red-600 text-sm mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Holidays Live Data</h1>
        <p className="text-muted-foreground">Real-time data from Supabase database</p>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold">{stats.total}</div>
              <p className="text-sm text-muted-foreground mt-1">Total Holidays</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold">{stats.byType.national}</div>
              <p className="text-sm text-muted-foreground mt-1">National</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold">{stats.byType.festival}</div>
              <p className="text-sm text-muted-foreground mt-1">Festival</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold">{stats.byType.optional}</div>
              <p className="text-sm text-muted-foreground mt-1">Optional</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-3xl font-bold">{stats.upcoming}</div>
              <p className="text-sm text-muted-foreground mt-1">Upcoming</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Holidays Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Holidays ({holidays.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {holidays.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No holidays found in database</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold">Holiday Name</th>
                    <th className="text-left py-3 px-4 font-semibold">Date</th>
                    <th className="text-left py-3 px-4 font-semibold">Type</th>
                    <th className="text-left py-3 px-4 font-semibold">Applicable To</th>
                    <th className="text-left py-3 px-4 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.map((holiday) => (
                    <tr key={holiday.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{holiday.name}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                          {holiday.date}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline">{holiday.type}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="secondary">{holiday.applicable}</Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground">
                        {holiday.created_at ? new Date(holiday.created_at).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Raw JSON */}
      <Card>
        <CardHeader>
          <CardTitle>Raw Data (JSON)</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
            {JSON.stringify({ holidays, stats }, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
