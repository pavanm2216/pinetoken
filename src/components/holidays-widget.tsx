import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Calendar } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export type Holiday = {
  id: string;
  name: string;
  date: string;
  type: string;
  applicable: string;
};

const typeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Optional: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
};

export function HolidaysWidget({ limit = 5 }: { limit?: number }) {
  const { user } = useAuth();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<string | null>(null);

  useEffect(() => {
    const loadHolidays = async () => {
      try {
        setLoading(true);

        // Get user's location from employees table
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

        // Fetch all holidays
        const { data, error: fetchError } = await supabase
          .from("holidays")
          .select("*")
          .gte("date", new Date().toISOString().slice(0, 10))
          .order("date");

        if (fetchError) throw fetchError;

        // Filter holidays based on user's location
        const filteredHolidays = (data || []).filter((holiday: Holiday) => {
          // Show if applicable to "All"
          if (holiday.applicable === "All") return true;

          // Show if applicable to user's location
          if (userLocation && holiday.applicable.toLowerCase() === userLocation.toLowerCase()) {
            return true;
          }

          // Show if applicable to India (default for Indian employees)
          if (!userLocation && holiday.applicable === "India") return true;

          return false;
        });

        setHolidays(filteredHolidays.slice(0, limit));
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load holidays");
        console.error("Error loading holidays:", err);
      } finally {
        setLoading(false);
      }
    };

    loadHolidays();
  }, [user, limit]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4" /> Upcoming Holidays
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          <span className="text-sm text-muted-foreground">Loading holidays...</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4" /> Upcoming Holidays
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-4 w-4" /> Upcoming Holidays
          {userLocation && <span className="text-xs font-normal text-muted-foreground ml-auto">{userLocation}</span>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {holidays.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No upcoming holidays.</p>
        ) : (
          <div className="space-y-3">
            {holidays.map((holiday) => (
              <div key={holiday.id} className="flex items-start gap-3 rounded-lg border p-3">
                <div className={`h-12 w-12 rounded-lg grid place-items-center shrink-0 text-xs font-bold leading-tight text-center ${typeColor[holiday.type] ?? "bg-muted"}`}>
                  <span>{new Date(holiday.date).toLocaleDateString("en", { month: "short" }).toUpperCase()}</span>
                  <span>{new Date(holiday.date).getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm truncate">{holiday.name}</div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[10px]">{holiday.type}</Badge>
                    <span>{holiday.applicable}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
