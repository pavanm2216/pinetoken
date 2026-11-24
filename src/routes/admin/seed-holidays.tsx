import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { seedHolidays, getHolidayStats } from "@/lib/seed-holidays";

export const Route = createFileRoute("/admin/seed-holidays")({
  component: SeedHolidaysPage,
});

function SeedHolidaysPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);

  const handleSeedHolidays = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      await seedHolidays();
      const newStats = await getHolidayStats();
      setStats(newStats);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to seed holidays");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Seed Holidays</h1>
        <p className="text-muted-foreground">
          Insert comprehensive holidays for India, US, and EU regions
        </p>
      </div>

      {/* Action Card */}
      <Card>
        <CardHeader>
          <CardTitle>Database Operations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This will delete all existing holidays and insert a fresh set of holidays for 2024-2026
            including National holidays, Festivals, and Optional holidays for India, US, and EU.
          </p>

          <Button
            onClick={handleSeedHolidays}
            disabled={loading}
            size="lg"
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Seeding Holidays...
              </>
            ) : (
              "Seed Holidays"
            )}
          </Button>

          {success && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-green-900">Success!</p>
                <p className="text-sm text-green-700 mt-1">
                  {stats?.total || 0} holidays have been inserted successfully.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-red-900">Error</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Holiday Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="font-semibold mb-3">By Type</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">National</span>
                    <Badge variant="outline">{stats.byType.national}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Festival</span>
                    <Badge variant="outline">{stats.byType.festival}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Optional</span>
                    <Badge variant="outline">{stats.byType.optional}</Badge>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">By Region</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">All</span>
                    <Badge variant="outline">{stats.byRegion.all}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">India</span>
                    <Badge variant="outline">{stats.byRegion.india}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">US</span>
                    <Badge variant="outline">{stats.byRegion.us}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">EU</span>
                    <Badge variant="outline">{stats.byRegion.eu}</Badge>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center">
                <span className="font-semibold">Total Holidays</span>
                <span className="text-2xl font-bold">{stats.total}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Holiday Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>What Will Be Inserted</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">India Holidays</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• 12 National Holidays (Republic Day, Independence Day, etc.)</li>
              <li>• 20 Festival Holidays (Holi, Diwali, Eid, Janmashtami, etc.)</li>
              <li>• 6 Optional Holidays</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">US Holidays</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• 30 National Holidays (Independence Day, Thanksgiving, etc.)</li>
              <li>• 9 Optional Holidays (Black Friday, Cyber Monday, etc.)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">EU Holidays</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• 36 National Holidays (Easter, Labour Day, Christmas, etc.)</li>
              <li>• 3 Optional Holidays (Summer Break)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">All Regions</h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-4">
              <li>• 9 Global Holidays (Good Friday, Christmas, New Year)</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
