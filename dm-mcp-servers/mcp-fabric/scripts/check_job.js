import "dotenv/config";
import axios from "axios";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

async function main() {
  const token = await getFabricAccessToken();
  const headers = { Authorization: `Bearer ${token}` };

  const wsId = process.env.FABRIC_DEV_WORKSPACE_ID;
  const itemId = process.env.NOTEBOOK_ITEM_ID;
  if (!wsId || !itemId) throw new Error("Set FABRIC_DEV_WORKSPACE_ID and NOTEBOOK_ITEM_ID");

  const jobType = process.env.NOTEBOOK_JOB_TYPE || "RunNotebook";
  const url = `${CONFIG.fabricApiBase}/workspaces/${wsId}/items/${itemId}/jobs/instances?jobType=${encodeURIComponent(jobType)}`;
  const res = await axios.get(url, { headers, validateStatus: () => true });
  console.log(`Status: ${res.status}`);
  console.log(JSON.stringify(res.data ?? {}, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
