import fs from "fs";
import path from "path";
import { CONFIG } from "./config.js";
import { executeSql } from "./sqlClient.js";
import { fabricPost } from "./fabricApi.js";

let logTableEnsured = false;

async function ensureLogTable() {
  if (logTableEnsured) return;
  const table = CONFIG.runLogTable;
  const sql = `
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[${table}]') AND type in (N'U'))
BEGIN
  CREATE TABLE [dbo].[${table}] (
    [run_id] NVARCHAR(64) NOT NULL,
    [timestamp] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    [tool] NVARCHAR(100) NULL,
    [action] NVARCHAR(200) NULL,
    [target] NVARCHAR(512) NULL,
    [result] NVARCHAR(50) NULL,
    [error] NVARCHAR(MAX) NULL,
    [duration_ms] BIGINT NULL,
    [rows_affected] INT NULL,
    [workspace_id] NVARCHAR(64) NULL
  );
END
`;
  await executeSql(sql);
  logTableEnsured = true;
}

export async function logRun(entry) {
  const data = {
    run_id: entry.runId,
    tool: entry.tool || null,
    action: entry.action || null,
    target: entry.target || null,
    result: entry.result || null,
    error: entry.error || null,
    duration_ms: entry.durationMs ?? null,
    rows_affected: entry.rowsAffected ?? null,
    workspace_id: entry.workspaceId || null
  };

  try {
    if (CONFIG.logMode === "job" || (CONFIG.logItemId && CONFIG.logWorkspaceId)) {
      const wsId = CONFIG.logWorkspaceId || entry.workspaceId;
      if (!wsId || !CONFIG.logItemId) {
        throw new Error("FABRIC_LOG_WORKSPACE_ID and FABRIC_LOG_ITEM_ID are required for FABRIC_LOG_MODE=job");
      }
      const path = `/workspaces/${wsId}/items/${CONFIG.logItemId}/jobs/${CONFIG.logJobType}/instances`;
      await fabricPost(path, {
        executionData: {
          parameters: [
            { name: "payload", value: JSON.stringify(data) }
          ]
        }
      });
    } else {
      await ensureLogTable();
      const table = CONFIG.runLogTable;
      const sql = `
INSERT INTO [dbo].[${table}] (run_id, tool, action, target, result, error, duration_ms, rows_affected, workspace_id)
VALUES (@run_id, @tool, @action, @target, @result, @error, @duration_ms, @rows_affected, @workspace_id);
`;
      await executeSql(sql, data);
    }
  } catch (err) {
    if (CONFIG.logFallbackFile) {
      const dir = path.dirname(CONFIG.logFallbackFile);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.appendFileSync(CONFIG.logFallbackFile, JSON.stringify({ ...data, _error: String(err) }) + "\n");
    } else {
      throw err;
    }
  }
}
