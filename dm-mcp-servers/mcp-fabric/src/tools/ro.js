import { z } from "zod";
import { fabricGet } from "../fabricApi.js";
import { executeSqlReadOnly } from "../sqlClient.js";

export function registerReadOnlyTools(server) {
  server.tool(
    "fabric_list_workspaces",
    {
      roles: z.string().optional(),
      continuationToken: z.string().optional()
    },
    async ({ roles, continuationToken }) => {
      const params = new URLSearchParams();
      if (roles) params.set("roles", roles);
      if (continuationToken) params.set("continuationToken", continuationToken);
      const path = "/workspaces" + (params.toString() ? `?${params}` : "");
      const data = await fabricGet(path);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "fabric_list_items",
    {
      workspaceId: z.string(),
      type: z.string().optional(),
      recursive: z.boolean().optional(),
      continuationToken: z.string().optional()
    },
    async ({ workspaceId, type, recursive, continuationToken }) => {
      const params = new URLSearchParams();
      if (type) params.set("type", type);
      if (recursive !== undefined) params.set("recursive", String(recursive));
      if (continuationToken) params.set("continuationToken", continuationToken);
      const path = `/workspaces/${workspaceId}/items` + (params.toString() ? `?${params}` : "");
      const data = await fabricGet(path);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "fabric_get_item",
    {
      workspaceId: z.string(),
      itemId: z.string()
    },
    async ({ workspaceId, itemId }) => {
      const data = await fabricGet(`/workspaces/${workspaceId}/items/${itemId}`);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.tool(
    "fabric_sql_query_readonly",
    {
      sql: z.string()
    },
    async ({ sql }) => {
      const result = await executeSqlReadOnly(sql);
      return { content: [{ type: "text", text: JSON.stringify(result.recordset ?? [], null, 2) }] };
    }
  );

  server.tool(
    "fabric_sql_get_schema",
    {
      table: z.string(),
      schema: z.string().optional()
    },
    async ({ table, schema }) => {
      const schemaName = schema || "dbo";
      const sql = `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=@schema AND TABLE_NAME=@table ORDER BY ORDINAL_POSITION`;
      const result = await executeSqlReadOnly(sql, { schema: schemaName, table });
      return { content: [{ type: "text", text: JSON.stringify(result.recordset ?? [], null, 2) }] };
    }
  );

  server.tool(
    "fabric_sql_profile_table",
    {
      table: z.string(),
      schema: z.string().optional(),
      columns: z.array(z.string()).optional()
    },
    async ({ table, schema, columns }) => {
      const schemaName = schema || "dbo";
      const cols = (columns && columns.length) ? columns : [];
      let selectParts = ["COUNT(1) AS row_count"];
      for (const col of cols) {
        selectParts.push(`SUM(CASE WHEN [${col}] IS NULL THEN 1 ELSE 0 END) AS [${col}_nulls]`);
      }
      const sql = `SELECT ${selectParts.join(", ")} FROM [${schemaName}].[${table}]`;
      const result = await executeSqlReadOnly(sql);
      return { content: [{ type: "text", text: JSON.stringify(result.recordset?.[0] ?? {}, null, 2) }] };
    }
  );
}
