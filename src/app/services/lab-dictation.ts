// Puts spoken lab results into the result rows.
// "Hemoglobin 12.5, WBC 8000" → the row named Hemoglobin gets 12.5, the row named WBC gets 8000.
// A value said without a test name goes into the next empty row: "12.5, 8000".
import { LabResult } from './visit';

export function fillLabResults(rows: LabResult[], spoken: string): number {
  const parts = spoken
    .split(/,|\bnext\b/i)
    .map((part) => part.trim())
    .filter(Boolean);

  // Longer names first, so "Blood sugar fasting" wins over "Blood sugar"
  const named = rows
    .filter((row) => row.name.trim())
    .sort((a, b) => b.name.length - a.name.length);

  let filled = 0;
  for (const part of parts) {
    const lower = part.toLowerCase();
    let row = named.find((item) => lower.includes(item.name.trim().toLowerCase()));
    let value = part;

    if (row) {
      const start = lower.indexOf(row.name.trim().toLowerCase());
      value = (part.slice(0, start) + part.slice(start + row.name.trim().length)).replace(/^\s*(?:is|=|:)\s*/i, '');
    } else {
      row = rows.find((item) => !item.result.trim());
    }

    value = value.trim();
    if (row && value) {
      row.result = value;
      row.done = true;
      filled++;
    }
  }
  return filled;
}
