export const sources = {
  apple: "https://www.apple.com/in/icloud/",
  microsoft: "https://www.microsoft.com/en-in/microsoft-365/onedrive/onedrive-plans-and-pricing",
} as const;

export type Prices = { apple50: number; microsoft100: number; apple200: number };
export type OfferSheet = { checked: string; prices: Prices; picks: number[] };
export const needs = [
  { gb: 40, iphone: false, label: "40 GB" },
  { gb: 80, iphone: false, label: "80 GB" },
  { gb: 160, iphone: false, label: "160 GB" },
  { gb: 80, iphone: true, label: "80 GB · iPhone backup" },
];

export function compareStorage(prices: Prices, needed: number, iphone: boolean) {
  const plans = [
    { name: "iCloud+", link: sources.apple, gb: 50, price: prices.apple50 },
    { name: "Microsoft 365 Basic", link: sources.microsoft, gb: 100, price: prices.microsoft100 },
    { name: "iCloud+", link: sources.apple, gb: 200, price: prices.apple200 },
  ].map(plan => ({ ...plan, reason: plan.gb < needed ? "Too small"
    : iphone && plan.link !== sources.apple ? "Files only" : "" }));
  const best = plans.filter(p => !p.reason && Number.isSafeInteger(p.price) && p.price > 0 && p.price < 830)
    .sort((a, b) => a.price - b.price || b.gb - a.gb)[0];
  return { plans, best, saved: best ? 830 - best.price : 0 };
}
