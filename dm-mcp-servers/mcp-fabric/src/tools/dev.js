import { z } from "zod";
import crypto from "crypto";
import { fabricPost } from "../fabricApi.js";
import { executeSql, executeSqlReadOnly } from "../sqlClient.js";
import { logRun } from "../logger.js";
import { CONFIG } from "../config.js";

function assertAllowed(workspaceId) {
  if (!CONFIG.devWorkspaceAllowlist.length) {
    throw new Error("Dev allowlist is empty. Set FABRIC_DEV_WORKSPACE_ALLOWLIST.");
  }
  if (!CONFIG.devWorkspaceAllowlist.includes(workspaceId)) {
    throw new Error(`Workspace ${workspaceId} is not in DEV allowlist.`);
  }
}

export function registerDevTools(server) {
  server.tool(
    "fabric_sql_execute",
    {
      workspaceId: z.string(),
      sql: z.string()
    },
    async ({ workspaceId, sql }) => {
      assertAllowed(workspaceId);
      const runId = crypto.randomUUID();
      const start = Date.now();
      let rows = null;
      let error = null;
      try {
        const result = await executeSql(sql);
        rows = result.rowsAffected?.[0] ?? null;
        await logRun({
          runId,
          tool: "fabric_sql_execute",
          action: "sql",
          target: "sql",
          result: "success",
          durationMs: Date.now() - start,
          rowsAffected: rows,
          workspaceId
        });
        return { content: [{ type: "text", text: JSON.stringify(result.recordset ?? [], null, 2) }] };
      } catch (err) {
        error = String(err);
        await logRun({
          runId,
          tool: "fabric_sql_execute",
          action: "sql",
          target: "sql",
          result: "error",
          error,
          durationMs: Date.now() - start,
          rowsAffected: rows,
          workspaceId
        });
        throw err;
      }
    }
  );

  server.tool(
    "fabric_run_item_job",
    {
      workspaceId: z.string(),
      itemId: z.string(),
      jobType: z.string(),
      executionData: z.any().optional()
    },
    async ({ workspaceId, itemId, jobType, executionData }) => {
      assertAllowed(workspaceId);
      const runId = crypto.randomUUID();
      const start = Date.now();
      let error = null;
      try {
        const path = `/workspaces/${workspaceId}/items/${itemId}/jobs/${jobType}/instances`;
        const data = await fabricPost(path, executionData ? { executionData } : undefined);
        await logRun({
          runId,
          tool: "fabric_run_item_job",
          action: `job:${jobType}`,
          target: itemId,
          result: "accepted",
          durationMs: Date.now() - start,
          workspaceId
        });
        return { content: [{ type: "text", text: JSON.stringify(data ?? {}, null, 2) }] };
      } catch (err) {
        error = String(err);
        await logRun({
          runId,
          tool: "fabric_run_item_job",
          action: `job:${jobType}`,
          target: itemId,
          result: "error",
          error,
          durationMs: Date.now() - start,
          workspaceId
        });
        throw err;
      }
    }
  );

  server.tool(
    "fabric_run_notebook",
    {
      workspaceId: z.string(),
      notebookItemId: z.string(),
      jobType: z.string().optional(),
      executionData: z.any().optional()
    },
    async ({ workspaceId, notebookItemId, jobType, executionData }) => {
      assertAllowed(workspaceId);
      const runId = crypto.randomUUID();
      const start = Date.now();
      let error = null;
      try {
        const jt = jobType || "RunNotebook";
        const path = `/workspaces/${workspaceId}/items/${notebookItemId}/jobs/instances?jobType=${encodeURIComponent(jt)}`;
        const data = await fabricPost(path, executionData ? { executionData } : undefined);
        await logRun({
          runId,
          tool: "fabric_run_notebook",
          action: `job:${jt}`,
          target: notebookItemId,
          result: "accepted",
          durationMs: Date.now() - start,
          workspaceId
        });
        return { content: [{ type: "text", text: JSON.stringify(data ?? {}, null, 2) }] };
      } catch (err) {
        error = String(err);
        await logRun({
          runId,
          tool: "fabric_run_notebook",
          action: "job:run",
          target: notebookItemId,
          result: "error",
          error,
          durationMs: Date.now() - start,
          workspaceId
        });
        throw err;
      }
    }
  );

  server.tool(
    "fabric_unit_test_sql",
    {
      workspaceId: z.string(),
      tests: z.array(z.object({
        id: z.string(),
        sql: z.string(),
        expectType: z.enum(["row_count_equals", "rows_should_be_zero"]),
        expectValue: z.number().optional()
      }))
    },
    async ({ workspaceId, tests }) => {
      assertAllowed(workspaceId);
      const runId = crypto.randomUUID();
      const start = Date.now();
      const results = [];
      let error = null;

      try {
        for (const t of tests) {
          const res = await executeSqlReadOnly(t.sql);
          const value = res.recordset?.[0] ? Object.values(res.recordset[0])[0] : null;
          let pass = false;
          if (t.expectType === "rows_should_be_zero") {
            pass = Number(value) === 0;
          } else if (t.expectType === "row_count_equals") {
            pass = Number(value) === Number(t.expectValue ?? 0);
          }
          results.push({ id: t.id, value, pass });
        }

        await logRun({
          runId,
          tool: "fabric_unit_test_sql",
          action: "unit_tests",
          target: "sql",
          result: "success",
          durationMs: Date.now() - start,
          workspaceId
        });

        return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
      } catch (err) {
        error = String(err);
        await logRun({
          runId,
          tool: "fabric_unit_test_sql",
          action: "unit_tests",
          target: "sql",
          result: "error",
          error,
          durationMs: Date.now() - start,
          workspaceId
        });
        throw err;
      }
    }
  );

  server.tool(
    "fabric_get_run_log_summary",
    {
      workspaceId: z.string(),
      sinceMinutes: z.number().optional()
    },
    async ({ workspaceId, sinceMinutes }) => {
      assertAllowed(workspaceId);
      const minutes = sinceMinutes ?? 1440;
      const sql = `SELECT tool, action, COUNT(*) AS count FROM [dbo].[${CONFIG.runLogTable}] WHERE [timestamp] >= DATEADD(MINUTE, -@mins, SYSUTCDATETIME()) GROUP BY tool, action ORDER BY count DESC`;
      const res = await executeSqlReadOnly(sql, { mins: minutes });
      return { content: [{ type: "text", text: JSON.stringify(res.recordset ?? [], null, 2) }] };
    }
  );
}
