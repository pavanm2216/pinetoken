import { supabase } from "./supabase";

export type Holiday = {
  id: string;
  name: string;
  date: string;
  type: string;
  applicable: string;
  created_at?: string;
  updated_at?: string;
};

/**
 * Fetch all holidays from the database
 */
export async function fetchAllHolidays() {
  try {
    const { data, error } = await supabase
      .from("holidays")
      .select("*")
      .order("date");

    if (error) throw error;
    return data as Holiday[];
  } catch (error) {
    console.error("Error fetching holidays:", error);
    throw error;
  }
}

/**
 * Fetch upcoming holidays (from today onwards)
 */
export async function fetchUpcomingHolidays() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("holidays")
      .select("*")
      .gte("date", today)
      .order("date");

    if (error) throw error;
    return data as Holiday[];
  } catch (error) {
    console.error("Error fetching upcoming holidays:", error);
    throw error;
  }
}

/**
 * Fetch holidays by type
 */
export async function fetchHolidaysByType(type: string) {
  try {
    const { data, error } = await supabase
      .from("holidays")
      .select("*")
      .eq("type", type)
      .order("date");

    if (error) throw error;
    return data as Holiday[];
  } catch (error) {
    console.error("Error fetching holidays by type:", error);
    throw error;
  }
}

/**
 * Fetch holidays by applicable region
 */
export async function fetchHolidaysByRegion(region: string) {
  try {
    const { data, error } = await supabase
      .from("holidays")
      .select("*")
      .or(`applicable.eq.${region},applicable.eq.All`)
      .order("date");

    if (error) throw error;
    return data as Holiday[];
  } catch (error) {
    console.error("Error fetching holidays by region:", error);
    throw error;
  }
}

/**
 * Get holiday statistics
 */
export async function getHolidayStats() {
  try {
    const holidays = await fetchAllHolidays();
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = holidays.filter((h) => h.date >= today);

    const stats = {
      total: holidays.length,
      byType: {
        national: holidays.filter((h) => h.type === "National").length,
        festival: holidays.filter((h) => h.type === "Festival").length,
        optional: holidays.filter((h) => h.type === "Optional").length,
      },
      byRegion: {
        all: holidays.filter((h) => h.applicable === "All").length,
        india: holidays.filter((h) => h.applicable === "India" || h.applicable === "All").length,
        us: holidays.filter((h) => h.applicable === "US" || h.applicable === "All").length,
        eu: holidays.filter((h) => h.applicable === "EU" || h.applicable === "All").length,
      },
      upcoming: upcoming.length,
    };

    return stats;
  } catch (error) {
    console.error("Error getting holiday stats:", error);
    throw error;
  }
}

/**
 * Add a new holiday
 */
export async function addHoliday(holiday: Omit<Holiday, "id" | "created_at" | "updated_at">) {
  try {
    const { data, error } = await supabase
      .from("holidays")
      .insert([holiday])
      .select();

    if (error) throw error;
    return data?.[0] as Holiday;
  } catch (error) {
    console.error("Error adding holiday:", error);
    throw error;
  }
}

/**
 * Update a holiday
 */
export async function updateHoliday(id: string, updates: Partial<Holiday>) {
  try {
    const { data, error } = await supabase
      .from("holidays")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) throw error;
    return data?.[0] as Holiday;
  } catch (error) {
    console.error("Error updating holiday:", error);
    throw error;
  }
}

/**
 * Delete a holiday
 */
export async function deleteHoliday(id: string) {
  try {
    const { error } = await supabase
      .from("holidays")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error deleting holiday:", error);
    throw error;
  }
}
