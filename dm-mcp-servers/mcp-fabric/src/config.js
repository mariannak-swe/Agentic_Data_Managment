import "dotenv/config";

function parseList(value) {
  if (!value) return [];
  return value.split(",").map(v => v.trim()).filter(Boolean);
}

export const CONFIG = {
  authMode: process.env.FABRIC_AUTH_MODE || "",
  fabricApiBase: process.env.FABRIC_API_BASE || "https://api.fabric.microsoft.com/v1",
  fabricApiScope: process.env.FABRIC_API_SCOPE || "https://api.fabric.microsoft.com/.default",
  sqlScope: process.env.FABRIC_SQL_SCOPE || "https://database.windows.net/.default",
  sqlServer: process.env.FABRIC_SQL_SERVER || "",
  sqlDatabase: process.env.FABRIC_SQL_DATABASE || "LakehouseCodex",
  runLogTable: process.env.FABRIC_RUNLOG_TABLE || "mcp_run_log",
  logMode: process.env.FABRIC_LOG_MODE || "sql",
  logWorkspaceId: process.env.FABRIC_LOG_WORKSPACE_ID || "",
  logItemId: process.env.FABRIC_LOG_ITEM_ID || "",
  logJobType: process.env.FABRIC_LOG_JOB_TYPE || "run",
  logFallbackFile: process.env.FABRIC_LOG_FALLBACK_FILE || "",
  devWorkspaceAllowlist: parseList(process.env.FABRIC_DEV_WORKSPACE_ALLOWLIST),
  accessTokenOverride: process.env.FABRIC_ACCESS_TOKEN || "",
  sqlAccessTokenOverride: process.env.FABRIC_SQL_ACCESS_TOKEN || "",
};
