export type OfferSalaryRow = { label: string; monthly: number };
export const isOfferTotal = (label: string) => /^(total(?:\s*\(ctc\))?|(?:annual\s+)?ctc|total\s+ctc)$/i.test(label.trim());
export function offerMonthlyCTC(rows: OfferSalaryRow[]) {
  const total = rows.find(c => isOfferTotal(c.label));
  if (total) return Number(total.monthly) || 0;
  return rows.filter(c => !/^(base compensation|gross compensation)$/i.test(c.label.trim())).reduce((sum,c) => sum + (Number(c.monthly) || 0), 0);
}
export function parseOfferSalaryCSV(text: string): OfferSalaryRow[] {
  const records: string[][] = [];
  let record: string[] = [], cell = "", quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '"') {
      if (quoted && input[i+1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\n' || c === '\r')) {
      record.push(cell.trim()); cell = "";
      if (c !== ',') { if (record.some(Boolean)) records.push(record); record = []; if (c === '\r' && input[i+1] === '\n') i++; }
    } else cell += c;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted cell.");
  record.push(cell.trim()); if (record.some(Boolean)) records.push(record);
  const headers = records.shift()?.map(h => h.toLowerCase().replace(/[^a-z]/g, "")) ?? [];
  const name = headers.findIndex(h => ["label","particulars","component","salarycomponent","name"].includes(h));
  const monthly = headers.findIndex(h => ["monthly","permonth","monthlygross","monthlyamount"].includes(h));
  const annual = headers.findIndex(h => ["annual","annually","perannum","annualgross","annualamount"].includes(h));
  if (name < 0 || (monthly < 0 && annual < 0)) throw new Error("Use CSV headers Particulars, Monthly, Annual. Monthly or Annual is required.");
  const amount = (value: string) => Number(value.replace(/[₹,\s]/g, ""));
  const rows = records.map((r,i) => {
    const label = r[name]?.trim();
    const m = monthly >= 0 && r[monthly] !== "" && r[monthly] !== undefined ? amount(r[monthly]) : undefined;
    const a = annual >= 0 && r[annual] !== "" && r[annual] !== undefined ? amount(r[annual]) : undefined;
    const value = m ?? (a === undefined ? NaN : a / 12);
    if (!label || !Number.isFinite(value) || value < 0 || (a !== undefined && (!Number.isFinite(a) || a < 0))) throw new Error(`Invalid component name or amount in CSV row ${i+2}.`);
    if (m !== undefined && a !== undefined && Math.abs(m * 12 - a) > 1) throw new Error(`Monthly and annual values disagree in CSV row ${i+2}.`);
    return { label, monthly: value };
  });
  if (!rows.length) throw new Error("The salary CSV has no component rows.");
  return rows;
}
