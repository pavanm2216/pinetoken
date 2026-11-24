import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Gift } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/employee/holidays-debug")({ component: HolidaysDebug });

type Holiday = {
  id: string;
  name: string;
  date: string;
  type: string;
  applicable: string;
  created_at?: string;
};

const holidayTypeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Optional: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
};

function HolidaysDebug() {
  const { user } = useAuth();
  const [allHolidays, setAllHolidays] = useState<Holiday[]>([]);
  const [filteredHolidays, setFilteredHolidays] = useState<Holiday[]>([]);
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        // Get user location
        if (user) {
          const { data: empData, error: empError } = await supabase
            .from("employees")
            .select("location")
            .eq("auth_user_id", user.id)
            .single();

          if (empError) {
            console.error("Error fetching employee location:", empError);
          } else if (empData?.location) {
            setUserLocation(empData.location);
          }
        }

        // Fetch all holidays
        const { data: holidaysData, error: holidaysError } = await supabase
          .from("holidays")
          .select("*")
          .order("date");

        if (holidaysError) {
          throw holidaysError;
        }

        const holidays = (holidaysData || []) as Holiday[];
        setAllHolidays(holidays);

        // Filter holidays based on location
        const filtered = holidays.filter((holiday) => {
          if (holiday.applicable === "All") return true;
          if (userLocation && holiday.applicable.toLowerCase() === userLocation.toLowerCase()) {
            return true;
          }
          if (!userLocation && holiday.applicable === "India") return true;
          return false;
        });

        setFilteredHolidays(filtered);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load holidays");
        console.error("Error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Loading holidays data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-semibold">Error loading holidays:</p>
          <p className="text-red-600 text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Gift className="h-8 w-8" /> Holidays - Real Data
        </h1>
        <p className="text-muted-foreground">Live data from Supabase database</p>
      </div>

      {/* User Info */}
      <Card>
        <CardHeader>
          <CardTitle>Your Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">User ID:</span>
            <span className="font-mono text-sm">{user?.id || "Not logged in"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">User Name:</span>
            <span className="font-medium">{user?.name || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Location:</span>
            <span className="font-medium">{userLocation || "Not set"}</span>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold">{allHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Total Holidays</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold">{filteredHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">For Your Location</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold">
              {allHolidays.filter((h) => h.type === "National").length}
            </div>
            <p className="text-sm text-muted-foreground mt-1">National Holidays</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold">
              {allHolidays.filter((h) => h.type === "Festival").length}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Festivals</p>
          </CardContent>
        </Card>
      </div>

      {/* All Holidays Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Holidays in Database ({allHolidays.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {allHolidays.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No holidays found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold">Holiday Name</th>
                    <th className="text-left py-3 px-4 font-semibold">Date</th>
                    <th className="text-left py-3 px-4 font-semibold">Day</th>
                    <th className="text-left py-3 px-4 font-semibold">Type</th>
                    <th className="text-left py-3 px-4 font-semibold">Applicable To</th>
                    <th className="text-left py-3 px-4 font-semibold">For You?</th>
                  </tr>
                </thead>
                <tbody>
                  {allHolidays.map((holiday) => {
                    const holidayDate = new Date(holiday.date);
                    const dayName = holidayDate.toLocaleDateString("en-US", { weekday: "long" });
                    const isForUser = filteredHolidays.some((h) => h.id === holiday.id);

                    return (
                      <tr key={holiday.id} className={`border-b hover:bg-muted/50 ${isForUser ? "bg-green-50 dark:bg-green-950/20" : ""}`}>
                        <td className="py-3 px-4 font-medium">{holiday.name}</td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                            {holiday.date}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">{dayName}</td>
                        <td className="py-3 px-4">
                          <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                            {holiday.type}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary">{holiday.applicable}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          {isForUser ? (
                            <Badge className="bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400">
                              ✓ Yes
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">
                              ✗ No
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filtered Holidays for User */}
      <Card>
        <CardHeader>
          <CardTitle>Holidays for You ({filteredHolidays.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredHolidays.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No holidays applicable to your location</p>
          ) : (
            <div className="space-y-3">
              {filteredHolidays.map((holiday) => {
                const holidayDate = new Date(holiday.date);
                const dayName = holidayDate.toLocaleDateString("en-US", { weekday: "long" });

                return (
                  <div key={holiday.id} className="flex items-start gap-4 rounded-lg border p-4 bg-green-50 dark:bg-green-950/20">
                    <div className={`h-16 w-16 rounded-lg grid place-items-center shrink-0 text-xs font-bold leading-tight text-center ${holidayTypeColor[holiday.type] ?? "bg-muted"}`}>
                      <span>{new Date(holiday.date).toLocaleDateString("en", { month: "short" }).toUpperCase()}</span>
                      <span className="text-lg">{new Date(holiday.date).getDate()}</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-lg">{holiday.name}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {holiday.date} · {dayName}
                      </div>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                          {holiday.type}
                        </Badge>
                        <Badge variant="secondary">{holiday.applicable}</Badge>
                      </div>
                    </div>
                  </div>
                );
              })}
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
          <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs max-h-96 overflow-y-auto">
            {JSON.stringify(
              {
                userInfo: {
                  userId: user?.id,
                  userName: user?.name,
                  userLocation,
                },
                statistics: {
                  totalHolidays: allHolidays.length,
                  filteredHolidays: filteredHolidays.length,
                  byType: {
                    national: allHolidays.filter((h) => h.type === "National").length,
                    festival: allHolidays.filter((h) => h.type === "Festival").length,
                    optional: allHolidays.filter((h) => h.type === "Optional").length,
                  },
                },
                allHolidays,
                filteredHolidays,
              },
              null,
              2
            )}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
