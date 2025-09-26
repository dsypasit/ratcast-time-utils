import { showHUD, Clipboard } from "@raycast/api";

export default async function main() {
  const timestamp = Date.now(); // milliseconds
  await Clipboard.copy(timestamp.toString());
  await showHUD(`📋 Copied timestamp: ${timestamp}`);
}
