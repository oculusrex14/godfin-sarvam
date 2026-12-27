import { CallError, chat } from "./calls";

export function readQuestions(text: string) {
  const problem = new CallError("Gemma did not ask about both space and device backup. Check the offer details.", 502);
  let data;
  try { data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/gi, "")); } catch { throw problem; }
  if (!data || typeof data !== "object" || Object.keys(data).length !== 2 ||
      [data.space, data.backup].some(s => typeof s !== "string" || s.length > 80 || !/^[a-zA-Z ,’'\-]+\?$/.test(s)) ||
      !/how (much|many)/i.test(data.space) || !/space|storage|GB|gigabyte/i.test(data.space) ||
      !/iphone/i.test(data.backup) || !/back ?up/i.test(data.backup)) throw problem;
  return { space: String(data.space), backup: String(data.backup) };
}

export async function askRequirements(key: string) {
  const result = await chat(key, "gemma4", [
    {role:"system",content:"Write two simple questions to check storage needs. Reply as JSON only. Key space asks how many GB of storage the person uses. Key backup asks if they need a full iPhone backup. Each under 65 characters, only English words, a single question mark at the end. Do not assume a device or a price."},
    {role:"user",content:"I pay 830 rupees a month for storage. Is there a cheaper plan that still works for me?"},
  ], 100);
  if (result.model !== "gemma4") throw new CallError("Gemma 4 is required for this check.", 502);
  return { ...readQuestions(result.text), model: result.model, usage: result.usage };
}
