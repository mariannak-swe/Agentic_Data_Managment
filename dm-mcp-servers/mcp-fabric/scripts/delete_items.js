import "dotenv/config";
import axios from "axios";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

async function main() {
  const token = await getFabricAccessToken();
  const headers = { Authorization: `Bearer ${token}` };

  const wsId = process.env.FABRIC_DEV_WORKSPACE_ID;
  const ids = (process.env.ITEM_IDS || "").split(",").map(v => v.trim()).filter(Boolean);
  if (!wsId || !ids.length) throw new Error("Set FABRIC_DEV_WORKSPACE_ID and ITEM_IDS (comma-separated)");

  for (const id of ids) {
    const url = `${CONFIG.fabricApiBase}/workspaces/${wsId}/items/${id}`;
    const res = await axios.delete(url, { headers, validateStatus: () => true });
    console.log(id, res.status);
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
