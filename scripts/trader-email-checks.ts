/** Trader sign-in addresses come from the name, on @rareoud.com. */
import { traderEmailBase } from "../lib/deals/trader-email";

const cases: [string, string][] = [
  ["محمد الحلبي", "mohammad.alhalabi@rareoud.com"],
  ["أحمد خالد", "ahmad.khaled@rareoud.com"],
  ["عبد الله ناصر", "abdullah.nasser@rareoud.com"],
  ["عبدالمجيد سعيد", "abdulmjid.saeed@rareoud.com"],
  ["يوسف", "yousef@rareoud.com"],
  ["محمد علي حسن", "mohammad.hasan@rareoud.com"],
  ["John Smith", "john.smith@rareoud.com"],
  ["  ", "trader@rareoud.com"],
];
let bad = 0;
for (const [name, want] of cases) {
  const got = traderEmailBase(name);
  if (got !== want) {
    bad++;
    console.log("FAIL", name, got, "≠", want);
  }
  if (!/^[a-z0-9.]+@rareoud\.com$/.test(got)) {
    bad++;
    console.log("FAIL not a clean address", got);
  }
}
console.log(`trader-email: ${cases.length * 2 - bad}/${cases.length * 2}`);
process.exit(bad ? 1 : 0);
