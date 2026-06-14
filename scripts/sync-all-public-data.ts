import { syncFuelEconomy } from "./sync-fueleconomy";
import { syncNhtsaRecalls } from "./sync-nhtsa-recalls";
import { syncNhtsaSafety } from "./sync-nhtsa-safety";
import { syncVpic } from "./sync-vpic";

async function main() {
  await syncVpic();
  await syncFuelEconomy();
  await syncNhtsaRecalls();
  await syncNhtsaSafety();
}

main();
