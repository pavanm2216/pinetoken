import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { getLocalDateKey } from "@/lib/attendance-date";

export function useAttendanceGuard() {
  const today = getLocalDateKey();
  const dayOfWeek = new Date(today + "T00:00:00").getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  const [isHoliday, setIsHoliday] = useState(false);
  const [holidayName, setHolidayName] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    supabase.from("holidays").select("name").eq("date", today).maybeSingle()
      .then(({ data: holiday }) => {
        if (holiday) { setIsHoliday(true); setHolidayName(holiday.name); }
        setChecked(true);
      });
  }, [today]);

  const blocked = isWeekend || isHoliday;
  const reason = isWeekend
    ? (dayOfWeek === 0 ? "Sunday — no attendance" : "Saturday — no attendance")
    : isHoliday
    ? `Holiday: ${holidayName}`
    : null;

  return { blocked, reason, checked, isWeekend, isHoliday, holidayName };
}
