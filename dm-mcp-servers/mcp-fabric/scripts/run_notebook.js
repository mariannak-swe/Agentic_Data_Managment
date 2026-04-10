import "dotenv/config";
import axios from "axios";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

async function main() {
  const token = await getFabricAccessToken();
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const wsId = process.env.FABRIC_DEV_WORKSPACE_ID || (CONFIG.devWorkspaceAllowlist[0] || "");
  const itemId = process.env.NOTEBOOK_ITEM_ID;
  if (!wsId || !itemId) {
    throw new Error("Set FABRIC_DEV_WORKSPACE_ID and NOTEBOOK_ITEM_ID env vars.");
  }

  const jobType = process.env.NOTEBOOK_JOB_TYPE || "RunNotebook";
  const url = `${CONFIG.fabricApiBase}/workspaces/${wsId}/items/${itemId}/jobs/instances?jobType=${encodeURIComponent(jobType)}`;
  const lakehouseId = process.env.FABRIC_LAKEHOUSE_ID || "";
  const lakehouseName = process.env.FABRIC_LAKEHOUSE_NAME || "";
  const payload = process.env.NOTEBOOK_PAYLOAD || "";
  const paramMode = (process.env.NOTEBOOK_PARAM_MODE || "array").toLowerCase();
  const paramType = process.env.NOTEBOOK_PARAM_TYPE || "String";
  const executionData = {};
  if (lakehouseId && lakehouseName) {
    executionData.configuration = {
      defaultLakehouse: {
        id: lakehouseId,
        name: lakehouseName,
        workspaceId: wsId
      }
    };
  }
  if (payload) {
    if (paramMode === "map") {
      executionData.parameters = { payload };
    } else {
      executionData.parameters = [
        { name: "payload", value: payload, type: paramType }
      ];
    }
  }
  const res = await axios.post(url, executionData || {}, { headers, validateStatus: () => true });
  console.log(`Status: ${res.status}`);
  console.log(JSON.stringify(res.data ?? {}, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
