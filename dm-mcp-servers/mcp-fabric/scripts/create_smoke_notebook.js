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

function buildIpynbFromPy(pyText) {
  const lines = pyText.split(/\r?\n/).map(l => l + "\n");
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
    metadata: {
      language_info: { name: "python" }
    }
  };
}

async function createNotebook(displayName, pyFilePath) {
  const token = await getFabricAccessToken();
  const wsId = getWorkspaceId();
  const pyText = fs.readFileSync(pyFilePath, "utf8");
  const ipynb = buildIpynbFromPy(pyText);

  const body = {
    displayName,
    description: "MCP smoke test",
    definition: {
      format: "ipynb",
      parts: [
        {
          path: "artifact.content.ipynb",
          payload: toBase64(ipynb),
          payloadType: "InlineBase64"
        }
      ]
    }
  };

  const url = `${CONFIG.fabricApiBase}/workspaces/${wsId}/notebooks`;
  const res = await axios.post(url, body, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true
  });

  if (res.status === 201) return res.data;
  if (res.status === 202) {
    for (let i = 0; i < 12; i++) {
      await new Promise(r => setTimeout(r, 5000));
      const list = await axios.get(`${CONFIG.fabricApiBase}/workspaces/${wsId}/items?type=Notebook`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const found = (list.data?.value || []).find(x => x.displayName === displayName);
      if (found) return found;
    }
  }

  throw new Error(`Create notebook failed: ${res.status} ${JSON.stringify(res.data)}`);
}

async function main() {
  const wsId = getWorkspaceId();
  const smokePath = path.join(__dirname, "..", "templates", "fabric_smoke_notebook.py");
  console.log("Workspace:", wsId);
  const item = await createNotebook("MCP_Smoke_Notebook", smokePath);
  console.log("Smoke notebook item:", JSON.stringify(item, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
