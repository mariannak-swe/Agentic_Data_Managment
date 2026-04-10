import "dotenv/config";
import axios from "axios";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

async function main() {
  const token = await getFabricAccessToken();
  const headers = { Authorization: `Bearer ${token}` };

  const ws = await axios.get(`${CONFIG.fabricApiBase}/workspaces`, { headers });
  const workspaces = ws.data?.value || ws.data || [];
  console.log("Workspaces:");
  console.log(JSON.stringify(workspaces, null, 2));

  const preferred = process.env.FABRIC_DEV_WORKSPACE_ID || (workspaces[0]?.id || "");
  if (preferred) {
    const items = await axios.get(`${CONFIG.fabricApiBase}/workspaces/${preferred}/items`, { headers });
    const list = items.data?.value || items.data || [];
    console.log("Items in workspace:");
    console.log(JSON.stringify(list, null, 2));
    const lakehouses = list.filter(x => (x.type || "").toLowerCase() === "lakehouse");
    console.log("Lakehouses:");
    console.log(JSON.stringify(lakehouses, null, 2));
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
