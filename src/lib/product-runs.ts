import day1 from "../../examples/day-1/verified.json";
import day2 from "../../examples/day-2/verified.json";
import day3 from "../../examples/day-3/verified.json";
import day4 from "../../examples/day-4/verified.json";
import day5 from "../../examples/day-5/verified.json";

type RecordedDay = {
  day: number;
  at: string;
  checks: {
    route: string;
    http: number;
    calls: { method: string; path: string; model?: string; status: number; ms: number }[];
    output: unknown;
  }[];
};

// Read-only evidence. Paid actions use their own HTTP routes and never fall back here.
export const records: RecordedDay[] = [day1, day2, day3, day4, day5];
export const stepNames = [
  ["Extract the bill", "Transcribe the payment", "Translate and speak the balance"],
  ["Ask Advisor", "Ask Diallo", "Read and compare the renewal"],
  ["Create drafts and check for duplicates"],
  ["Diallo’s web call", "Hindi family memo"],
  ["Both entries in Form 26AS", "Second entry missing"],
];
