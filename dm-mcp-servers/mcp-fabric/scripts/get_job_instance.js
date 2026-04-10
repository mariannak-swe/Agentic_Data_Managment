import "dotenv/config";
import axios from "axios";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

async function tryGet(url, headers) {
  const res = await axios.get(url, { headers, validateStatus: () => true });
  return { status: res.status, data: res.data };
}

async function main() {
  const token = await getFabricAccessToken();
  const headers = { Authorization: `Bearer ${token}` };

  const wsId = process.env.FABRIC_DEV_WORKSPACE_ID;
  const itemId = process.env.NOTEBOOK_ITEM_ID;
  const jobId = process.env.JOB_INSTANCE_ID;
  if (!wsId || !itemId || !jobId) throw new Error("Set FABRIC_DEV_WORKSPACE_ID, NOTEBOOK_ITEM_ID, JOB_INSTANCE_ID");

  const urls = [
    `${CONFIG.fabricApiBase}/workspaces/${wsId}/items/${itemId}/jobs/instances/${jobId}`,
    `${CONFIG.fabricApiBase}/workspaces/${wsId}/items/${itemId}/jobs/instances/${jobId}?jobType=RunNotebook`,
    `${CONFIG.fabricApiBase}/jobs/instances/${jobId}`
  ];

  for (const u of urls) {
    const res = await tryGet(u, headers);
    console.log("URL:", u);
    console.log("Status:", res.status);
    console.log(JSON.stringify(res.data ?? {}, null, 2));
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
