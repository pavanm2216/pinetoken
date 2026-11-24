import { supabase } from "./supabase";

export type Holiday = {
  name: string;
  date: string;
  type: "National" | "Festival" | "Optional";
  applicable: "All" | "India" | "US" | "EU";
};

const HOLIDAYS: Holiday[] = [
  // India National Holidays - 2024
  { name: "Republic Day", date: "2024-01-26", type: "National", applicable: "India" },
  { name: "Holi", date: "2024-03-25", type: "Festival", applicable: "India" },
  { name: "Good Friday", date: "2024-03-29", type: "National", applicable: "All" },
  { name: "Eid ul-Fitr", date: "2024-04-10", type: "Festival", applicable: "India" },
  { name: "Eid ul-Adha", date: "2024-06-17", type: "Festival", applicable: "India" },
  { name: "Independence Day", date: "2024-08-15", type: "National", applicable: "India" },
  { name: "Janmashtami", date: "2024-08-26", type: "Festival", applicable: "India" },
  { name: "Ganesh Chaturthi", date: "2024-09-07", type: "Festival", applicable: "India" },
  { name: "Dussehra", date: "2024-10-12", type: "Festival", applicable: "India" },
  { name: "Diwali", date: "2024-11-01", type: "Festival", applicable: "India" },
  { name: "Guru Nanak Jayanti", date: "2024-11-15", type: "Festival", applicable: "India" },
  { name: "Christmas Day", date: "2024-12-25", type: "National", applicable: "All" },
  
  // India National Holidays - 2025
  { name: "New Year Day", date: "2025-01-01", type: "National", applicable: "All" },
  { name: "Republic Day", date: "2025-01-26", type: "National", applicable: "India" },
  { name: "Holi", date: "2025-03-14", type: "Festival", applicable: "India" },
  { name: "Good Friday", date: "2025-04-18", type: "National", applicable: "All" },
  { name: "Eid ul-Fitr", date: "2025-03-30", type: "Festival", applicable: "India" },
  { name: "Independence Day", date: "2025-08-15", type: "National", applicable: "India" },
  { name: "Diwali", date: "2025-10-20", type: "Festival", applicable: "India" },
  { name: "Christmas Day", date: "2025-12-25", type: "National", applicable: "All" },
  
  // India National Holidays - 2026
  { name: "New Year's Day", date: "2026-01-01", type: "National", applicable: "All" },
  { name: "Republic Day", date: "2026-01-26", type: "National", applicable: "India" },
  { name: "Holi", date: "2026-03-07", type: "Festival", applicable: "India" },
  { name: "Good Friday", date: "2026-04-03", type: "National", applicable: "All" },
  { name: "Eid ul-Fitr", date: "2026-03-20", type: "Festival", applicable: "India" },
  { name: "Independence Day", date: "2026-08-15", type: "National", applicable: "India" },
  { name: "Janmashtami", date: "2026-08-15", type: "Festival", applicable: "India" },
  { name: "Ganesh Chaturthi", date: "2026-08-22", type: "Festival", applicable: "India" },
  { name: "Dussehra", date: "2026-10-02", type: "Festival", applicable: "India" },
  { name: "Diwali", date: "2026-10-29", type: "Festival", applicable: "India" },
  { name: "Guru Nanak Jayanti", date: "2026-11-05", type: "Festival", applicable: "India" },
  { name: "Christmas Day", date: "2026-12-25", type: "National", applicable: "All" },

  // US National Holidays
  { name: "New Year Day", date: "2024-01-01", type: "National", applicable: "US" },
  { name: "Martin Luther King Jr. Day", date: "2024-01-15", type: "National", applicable: "US" },
  { name: "Presidents Day", date: "2024-02-19", type: "National", applicable: "US" },
  { name: "Memorial Day", date: "2024-05-27", type: "National", applicable: "US" },
  { name: "Independence Day", date: "2024-07-04", type: "National", applicable: "US" },
  { name: "Labor Day", date: "2024-09-02", type: "National", applicable: "US" },
  { name: "Columbus Day", date: "2024-10-14", type: "National", applicable: "US" },
  { name: "Veterans Day", date: "2024-11-11", type: "National", applicable: "US" },
  { name: "Thanksgiving Day", date: "2024-11-28", type: "National", applicable: "US" },
  { name: "Christmas Day", date: "2024-12-25", type: "National", applicable: "US" },
  { name: "New Year Day", date: "2025-01-01", type: "National", applicable: "US" },
  { name: "Martin Luther King Jr. Day", date: "2025-01-20", type: "National", applicable: "US" },
  { name: "Presidents Day", date: "2025-02-17", type: "National", applicable: "US" },
  { name: "Memorial Day", date: "2025-05-26", type: "National", applicable: "US" },
  { name: "Independence Day", date: "2025-07-04", type: "National", applicable: "US" },
  { name: "Labor Day", date: "2025-09-01", type: "National", applicable: "US" },
  { name: "Columbus Day", date: "2025-10-13", type: "National", applicable: "US" },
  { name: "Veterans Day", date: "2025-11-11", type: "National", applicable: "US" },
  { name: "Thanksgiving Day", date: "2025-11-27", type: "National", applicable: "US" },
  { name: "Christmas Day", date: "2025-12-25", type: "National", applicable: "US" },
  
  // US National Holidays - 2026
  { name: "New Year Day", date: "2026-01-01", type: "National", applicable: "US" },
  { name: "Martin Luther King Jr. Day", date: "2026-01-19", type: "National", applicable: "US" },
  { name: "Presidents Day", date: "2026-02-16", type: "National", applicable: "US" },
  { name: "Memorial Day", date: "2026-05-25", type: "National", applicable: "US" },
  { name: "Independence Day", date: "2026-07-04", type: "National", applicable: "US" },
  { name: "Labor Day", date: "2026-09-07", type: "National", applicable: "US" },
  { name: "Columbus Day", date: "2026-10-12", type: "National", applicable: "US" },
  { name: "Veterans Day", date: "2026-11-11", type: "National", applicable: "US" },
  { name: "Thanksgiving Day", date: "2026-11-26", type: "National", applicable: "US" },
  { name: "Christmas Day", date: "2026-12-25", type: "National", applicable: "US" },

  // EU/Europe National Holidays
  { name: "New Year Day", date: "2024-01-01", type: "National", applicable: "EU" },
  { name: "Epiphany", date: "2024-01-06", type: "National", applicable: "EU" },
  { name: "Good Friday", date: "2024-03-29", type: "National", applicable: "EU" },
  { name: "Easter Monday", date: "2024-04-01", type: "National", applicable: "EU" },
  { name: "Labour Day", date: "2024-05-01", type: "National", applicable: "EU" },
  { name: "Ascension Day", date: "2024-05-09", type: "National", applicable: "EU" },
  { name: "Whit Monday", date: "2024-05-20", type: "National", applicable: "EU" },
  { name: "Corpus Christi", date: "2024-05-30", type: "National", applicable: "EU" },
  { name: "Assumption of Mary", date: "2024-08-15", type: "National", applicable: "EU" },
  { name: "All Saints Day", date: "2024-11-01", type: "National", applicable: "EU" },
  { name: "Christmas Day", date: "2024-12-25", type: "National", applicable: "EU" },
  { name: "Boxing Day", date: "2024-12-26", type: "National", applicable: "EU" },
  { name: "New Year Day", date: "2025-01-01", type: "National", applicable: "EU" },
  { name: "Epiphany", date: "2025-01-06", type: "National", applicable: "EU" },
  { name: "Good Friday", date: "2025-04-18", type: "National", applicable: "EU" },
  { name: "Easter Monday", date: "2025-04-21", type: "National", applicable: "EU" },
  { name: "Labour Day", date: "2025-05-01", type: "National", applicable: "EU" },
  { name: "Ascension Day", date: "2025-05-29", type: "National", applicable: "EU" },
  { name: "Whit Monday", date: "2025-06-09", type: "National", applicable: "EU" },
  { name: "Corpus Christi", date: "2025-06-19", type: "National", applicable: "EU" },
  { name: "Assumption of Mary", date: "2025-08-15", type: "National", applicable: "EU" },
  { name: "All Saints Day", date: "2025-11-01", type: "National", applicable: "EU" },
  { name: "Christmas Day", date: "2025-12-25", type: "National", applicable: "EU" },
  { name: "Boxing Day", date: "2025-12-26", type: "National", applicable: "EU" },
  
  // EU/Europe National Holidays - 2026
  { name: "New Year Day", date: "2026-01-01", type: "National", applicable: "EU" },
  { name: "Epiphany", date: "2026-01-06", type: "National", applicable: "EU" },
  { name: "Good Friday", date: "2026-04-03", type: "National", applicable: "EU" },
  { name: "Easter Monday", date: "2026-04-06", type: "National", applicable: "EU" },
  { name: "Labour Day", date: "2026-05-01", type: "National", applicable: "EU" },
  { name: "Ascension Day", date: "2026-05-14", type: "National", applicable: "EU" },
  { name: "Whit Monday", date: "2026-05-25", type: "National", applicable: "EU" },
  { name: "Corpus Christi", date: "2026-06-04", type: "National", applicable: "EU" },
  { name: "Assumption of Mary", date: "2026-08-15", type: "National", applicable: "EU" },
  { name: "All Saints Day", date: "2026-11-01", type: "National", applicable: "EU" },
  { name: "Christmas Day", date: "2026-12-25", type: "National", applicable: "EU" },
  { name: "Boxing Day", date: "2026-12-26", type: "National", applicable: "EU" },

  // Optional Holidays
  { name: "Diwali (Optional)", date: "2024-11-01", type: "Optional", applicable: "India" },
  { name: "Holi (Optional)", date: "2024-03-25", type: "Optional", applicable: "India" },
  { name: "Thanksgiving (Optional)", date: "2024-11-28", type: "Optional", applicable: "US" },
  { name: "Black Friday (Optional)", date: "2024-11-29", type: "Optional", applicable: "US" },
  { name: "Cyber Monday (Optional)", date: "2024-12-02", type: "Optional", applicable: "US" },
  { name: "Summer Break (Optional)", date: "2024-08-01", type: "Optional", applicable: "EU" },
  { name: "Diwali (Optional)", date: "2025-10-20", type: "Optional", applicable: "India" },
  { name: "Holi (Optional)", date: "2025-03-14", type: "Optional", applicable: "India" },
  { name: "Thanksgiving (Optional)", date: "2025-11-27", type: "Optional", applicable: "US" },
  { name: "Black Friday (Optional)", date: "2025-11-28", type: "Optional", applicable: "US" },
  { name: "Cyber Monday (Optional)", date: "2025-12-01", type: "Optional", applicable: "US" },
  { name: "Summer Break (Optional)", date: "2025-08-01", type: "Optional", applicable: "EU" },
  
  // Optional Holidays - 2026
  { name: "Diwali (Optional)", date: "2026-10-29", type: "Optional", applicable: "India" },
  { name: "Holi (Optional)", date: "2026-03-07", type: "Optional", applicable: "India" },
  { name: "Thanksgiving (Optional)", date: "2026-11-26", type: "Optional", applicable: "US" },
  { name: "Black Friday (Optional)", date: "2026-11-27", type: "Optional", applicable: "US" },
  { name: "Cyber Monday (Optional)", date: "2026-11-30", type: "Optional", applicable: "US" },
  { name: "Summer Break (Optional)", date: "2026-08-01", type: "Optional", applicable: "EU" },
];

/**
 * Insert all holidays into the database
 */
export async function seedHolidays() {
  try {
    // First, delete existing holidays to avoid duplicates
    const { error: deleteError } = await supabase.from("holidays").delete().neq("id", "");

    if (deleteError) {
      console.error("Error deleting existing holidays:", deleteError);
      throw deleteError;
    }

    // Insert new holidays in batches
    const batchSize = 10;
    for (let i = 0; i < HOLIDAYS.length; i += batchSize) {
      const batch = HOLIDAYS.slice(i, i + batchSize);
      const { error: insertError } = await supabase.from("holidays").insert(batch);

      if (insertError) {
        console.error(`Error inserting batch ${i / batchSize + 1}:`, insertError);
        throw insertError;
      }
    }

    console.log(`✅ Successfully inserted ${HOLIDAYS.length} holidays`);
    return { success: true, count: HOLIDAYS.length };
  } catch (error) {
    console.error("Error seeding holidays:", error);
    throw error;
  }
}

/**
 * Get holiday statistics
 */
export async function getHolidayStats() {
  try {
    const { data, error } = await supabase.from("holidays").select("*");

    if (error) throw error;

    const holidays = data || [];
    const stats = {
      total: holidays.length,
      byType: {
        national: holidays.filter((h) => h.type === "National").length,
        festival: holidays.filter((h) => h.type === "Festival").length,
        optional: holidays.filter((h) => h.type === "Optional").length,
      },
      byRegion: {
        all: holidays.filter((h) => h.applicable === "All").length,
        india: holidays.filter((h) => h.applicable === "India").length,
        us: holidays.filter((h) => h.applicable === "US").length,
        eu: holidays.filter((h) => h.applicable === "EU").length,
      },
    };

    return stats;
  } catch (error) {
    console.error("Error getting holiday stats:", error);
    throw error;
  }
}
