import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Gift, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/employee/holidays-comparison")({ component: HolidaysComparison });

type Holiday = {
  id: string;
  name: string;
  date: string;
  type: string;
  applicable: string;
};

const holidayTypeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Optional: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
};

function HolidaysComparison() {
  const { user } = useAuth();
  const [adminHolidays, setAdminHolidays] = useState<Holiday[]>([]);
  const [hrHolidays, setHrHolidays] = useState<Holiday[]>([]);
  const [employeeHolidays, setEmployeeHolidays] = useState<Holiday[]>([]);
  const [managerHolidays, setManagerHolidays] = useState<Holiday[]>([]);
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        // Get user location
        if (user) {
          const { data: empData } = await supabase
            .from("employees")
            .select("location")
            .eq("auth_user_id", user.id)
            .single();

          if (empData?.location) {
            setUserLocation(empData.location);
          }
        }

        // Fetch all holidays from database
        const { data: holidaysData, error: holidaysError } = await supabase
          .from("holidays")
          .select("*")
          .order("date");

        if (holidaysError) throw holidaysError;

        const allHolidays = (holidaysData || []) as Holiday[];

        // ADMIN sees ALL holidays (no filtering)
        setAdminHolidays(allHolidays);

        // HR sees ALL holidays (no filtering)
        setHrHolidays(allHolidays);

        // EMPLOYEE sees filtered holidays (by location)
        const employeeFiltered = allHolidays.filter((holiday) => {
          if (holiday.applicable === "All") return true;
          if (userLocation && holiday.applicable.toLowerCase() === userLocation.toLowerCase()) {
            return true;
          }
          if (!userLocation && holiday.applicable === "India") return true;
          return false;
        });
        setEmployeeHolidays(employeeFiltered);

        // MANAGER sees filtered holidays (by location) - same as employee
        const managerFiltered = allHolidays.filter((holiday) => {
          if (holiday.applicable === "All") return true;
          if (userLocation && holiday.applicable.toLowerCase() === userLocation.toLowerCase()) {
            return true;
          }
          if (!userLocation && holiday.applicable === "India") return true;
          return false;
        });
        setManagerHolidays(managerFiltered);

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
        <span>Loading comparison data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-semibold">Error:</p>
          <p className="text-red-600 text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Gift className="h-8 w-8" /> Holidays - Dashboard Comparison
        </h1>
        <p className="text-muted-foreground">Verify holidays visibility across all dashboards</p>
      </div>

      {/* User Info */}
      <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-900 dark:text-blue-300">Your Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">User Name:</span>
            <span className="font-medium">{user?.name || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Your Location:</span>
            <span className="font-medium">{userLocation || "Not set (Default: India)"}</span>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-blue-600">{adminHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Admin Sees</p>
            <p className="text-xs text-muted-foreground mt-2">All holidays (no filter)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-purple-600">{hrHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">HR Sees</p>
            <p className="text-xs text-muted-foreground mt-2">All holidays (no filter)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-green-600">{employeeHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Employee Sees</p>
            <p className="text-xs text-muted-foreground mt-2">Filtered by location</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-orange-600">{managerHolidays.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Manager Sees</p>
            <p className="text-xs text-muted-foreground mt-2">Filtered by location</p>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Holiday Visibility Across Dashboards</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-4 font-semibold">Holiday</th>
                  <th className="text-left py-3 px-4 font-semibold">Date</th>
                  <th className="text-left py-3 px-4 font-semibold">Type</th>
                  <th className="text-left py-3 px-4 font-semibold">Applicable</th>
                  <th className="text-center py-3 px-4 font-semibold">Admin</th>
                  <th className="text-center py-3 px-4 font-semibold">HR</th>
                  <th className="text-center py-3 px-4 font-semibold">Employee</th>
                  <th className="text-center py-3 px-4 font-semibold">Manager</th>
                </tr>
              </thead>
              <tbody>
                {adminHolidays.map((holiday) => {
                  const adminSees = adminHolidays.some((h) => h.id === holiday.id);
                  const hrSees = hrHolidays.some((h) => h.id === holiday.id);
                  const employeeSees = employeeHolidays.some((h) => h.id === holiday.id);
                  const managerSees = managerHolidays.some((h) => h.id === holiday.id);

                  return (
                    <tr key={holiday.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{holiday.name}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                          {holiday.date}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                          {holiday.type}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="secondary">{holiday.applicable}</Badge>
                      </td>
                      <td className="text-center py-3 px-4">
                        {adminSees ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                        )}
                      </td>
                      <td className="text-center py-3 px-4">
                        {hrSees ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                        )}
                      </td>
                      <td className="text-center py-3 px-4">
                        {employeeSees ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                        )}
                      </td>
                      <td className="text-center py-3 px-4">
                        {managerSees ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-600 mx-auto" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Detailed View */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Admin & HR View */}
        <Card>
          <CardHeader>
            <CardTitle className="text-blue-900 dark:text-blue-300">Admin & HR Dashboard</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">See ALL holidays ({adminHolidays.length})</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {adminHolidays.map((holiday) => (
                <div key={holiday.id} className="flex items-center justify-between rounded-lg border p-3 bg-blue-50 dark:bg-blue-950/20">
                  <div>
                    <div className="font-medium text-sm">{holiday.name}</div>
                    <div className="text-xs text-muted-foreground">{holiday.date}</div>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                      {holiday.type}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">{holiday.applicable}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Employee & Manager View */}
        <Card>
          <CardHeader>
            <CardTitle className="text-green-900 dark:text-green-300">Employee & Manager Dashboard</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">See filtered holidays ({employeeHolidays.length}) - Location: {userLocation || "India"}</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {employeeHolidays.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No holidays for your location</p>
              ) : (
                employeeHolidays.map((holiday) => (
                  <div key={holiday.id} className="flex items-center justify-between rounded-lg border p-3 bg-green-50 dark:bg-green-950/20">
                    <div>
                      <div className="font-medium text-sm">{holiday.name}</div>
                      <div className="text-xs text-muted-foreground">{holiday.date}</div>
                    </div>
                    <div className="flex gap-2">
                      <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                        {holiday.type}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">{holiday.applicable}</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200">
        <CardHeader>
          <CardTitle className="text-amber-900 dark:text-amber-300">How It Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-300">✓ Admin Dashboard (/admin/holidays)</p>
            <p className="text-muted-foreground">Sees ALL holidays in the database - no filtering</p>
          </div>
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-300">✓ HR Dashboard (/hr/holidays)</p>
            <p className="text-muted-foreground">Sees ALL holidays in the database - no filtering</p>
          </div>
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-300">✓ Employee Dashboard & Leaves (/employee/leaves)</p>
            <p className="text-muted-foreground">Sees only holidays applicable to their location (filtered)</p>
          </div>
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-300">✓ Manager Dashboard & Leaves (/manager/leaves)</p>
            <p className="text-muted-foreground">Sees only holidays applicable to their location (filtered)</p>
          </div>
          <div className="pt-2 border-t">
            <p className="font-semibold text-amber-900 dark:text-amber-300">Holiday Filtering Logic:</p>
            <ul className="list-disc list-inside text-muted-foreground mt-1 space-y-1">
              <li>Holidays with "All" are shown to everyone</li>
              <li>Holidays for specific regions (India, US, EU) are shown only to employees in that region</li>
              <li>If employee location is not set, defaults to India holidays</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
