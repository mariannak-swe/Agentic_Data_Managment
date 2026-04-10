import "dotenv/config";
import fs from "fs";
import path from "path";
import axios from "axios";
import { fileURLToPath } from "url";
import { getFabricAccessToken } from "../src/auth.js";
import { CONFIG } from "../src/config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getWorkspaceId() {
  if (process.env.FABRIC_DEV_WORKSPACE_ID) return process.env.FABRIC_DEV_WORKSPACE_ID;
  if (CONFIG.devWorkspaceAllowlist.length) return CONFIG.devWorkspaceAllowlist[0];
  throw new Error("Workspace id not set. Use FABRIC_DEV_WORKSPACE_ID or FABRIC_DEV_WORKSPACE_ALLOWLIST");
}

function toBase64(obj) {
  const json = JSON.stringify(obj, null, 2);
  return Buffer.from(json, "utf8").toString("base64");
}

function buildIpynbFromPy(pyText, lakehouseInfo) {
  const lines = pyText.split(/\r?\n/).map(l => l + "\n");
  const metadata = {
    language_info: { name: "python" }
  };
  if (lakehouseInfo?.id && lakehouseInfo?.name) {
    metadata.dependencies = {
      lakehouse: {
        default_lakehouse: lakehouseInfo.id,
        default_lakehouse_name: lakehouseInfo.name,
        default_lakehouse_workspace_id: lakehouseInfo.workspaceId
      }
    };
  }
  return {
    nbformat: 4,
    nbformat_minor: 5,
    cells: [
      {
        cell_type: "code",
        source: lines,
        execution_count: null,
        outputs: [],
        metadata: {}
      }
    ],
    metadata
  };
}

async function getLakehouseInfo(wsId) {
  if (process.env.FABRIC_LAKEHOUSE_ID && process.env.FABRIC_LAKEHOUSE_NAME) {
    return {
      id: process.env.FABRIC_LAKEHOUSE_ID,
      name: process.env.FABRIC_LAKEHOUSE_NAME,
      workspaceId: wsId
    };
  }
  const token = await getFabricAccessToken();
  const list = await axios.get(`${CONFIG.fabricApiBase}/workspaces/${wsId}/items`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const items = list.data?.value || [];
  const lakehouse = items.find(x => (x.type || "").toLowerCase() === "lakehouse");
  if (!lakehouse) return null;
  return { id: lakehouse.id, name: lakehouse.displayName, workspaceId: wsId };
}

async function createNotebook(displayName, pyFilePath, description, lakehouseInfo) {
  const token = await getFabricAccessToken();
  const wsId = getWorkspaceId();
  const pyText = fs.readFileSync(pyFilePath, "utf8");
  const ipynb = buildIpynbFromPy(pyText, lakehouseInfo);

  const body = {
    displayName,
    description,
    definition: {
      format: "ipynb",
      parts: [
        {
          path: "artifact.content.ipynb",
          payload: toBase64(ipynb),
          payloadType: "InlineBase64",
          ...(lakehouseInfo?.name ? { default_lakehouse_name: lakehouseInfo.name } : {}),
          ...(lakehouseInfo?.workspaceId ? { default_lakehouse_workspace_id: lakehouseInfo.workspaceId } : {})
        }
      ]
    }
  };

  const url = `${CONFIG.fabricApiBase}/workspaces/${wsId}/notebooks`;
  const res = await axios.post(url, body, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true
  });

  if (res.status === 201) {
    return res.data;
  }

  if (res.status === 202) {
    // LRO: poll items list by displayName
    for (let i = 0; i < 12; i++) {
      await new Promise(r => setTimeout(r, 5000));
      const list = await axios.get(`${CONFIG.fabricApiBase}/workspaces/${wsId}/items?type=Notebook`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const found = (list.data?.value || []).find(x => x.displayName === displayName);
      if (found) return found;
    }
    throw new Error("Notebook creation accepted but item not found after polling.");
  }

  const err = res.data || {};
  if (res.status === 400 && err.errorCode === "ItemDisplayNameNotAvailableYet") {
    const fallbackName = `${displayName}_${Date.now()}`;
    return createNotebook(fallbackName, pyFilePath, description, lakehouseInfo);
  }

  throw new Error(`Create notebook failed: ${res.status} ${JSON.stringify(res.data)}`);
}

async function main() {
  const wsId = getWorkspaceId();
  const logPath = path.join(__dirname, "..", "templates", "fabric_log_notebook.py");
  const pocPath = path.join(__dirname, "..", "templates", "fabric_poc_table_notebook.py");
  const lakehouseInfo = await getLakehouseInfo(wsId);

  console.log("Workspace:", wsId);
  if (lakehouseInfo) {
    console.log("Lakehouse:", lakehouseInfo);
  }
  const logName = process.env.LOG_NOTEBOOK_NAME || "MCP_Log_Notebook";
  const pocName = process.env.POC_NOTEBOOK_NAME || "MCP_POC_Table_Notebook";
  const logItem = await createNotebook(logName, logPath, "MCP run log writer", lakehouseInfo);
  const pocItem = await createNotebook(pocName, pocPath, "MCP POC table creator", lakehouseInfo);

  console.log("Log notebook item:", JSON.stringify(logItem, null, 2));
  console.log("POC notebook item:", JSON.stringify(pocItem, null, 2));

  console.log("Set FABRIC_LOG_MODE=job and FABRIC_LOG_ITEM_ID to the log notebook item id.");
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
