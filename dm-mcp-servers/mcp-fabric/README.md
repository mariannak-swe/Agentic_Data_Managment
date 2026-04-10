# MCP Fabric Servers

Two MCP servers with tool separation:

- **fabric_ro**: read-only discovery and profiling tools.
- **fabric_dev_rw**: Dev-only write tools, strict workspace allowlist, and mandatory run logging.

## Requirements
- Node.js 18+
- Microsoft Fabric REST access (service principal or managed identity)
- Fabric REST access (service principal or managed identity)
- SQL endpoint access for read-only queries (Lakehouse or Warehouse)
- Notebook execution access for Lakehouse writes

## Setup

1) Install dependencies

```
npm install
```

2) Configure environment

Copy `.env.example` and set values:

```
FABRIC_SQL_SERVER=<sql-endpoint-server>
FABRIC_SQL_DATABASE=LakehouseCodex
FABRIC_DEV_WORKSPACE_ALLOWLIST=<workspace-id>
```

## Run

- Read-only server:

```
npm run dev:ro
```

- Dev read/write server:

```
npm run dev:rw
```

### Start scripts (Windows)

```
powershell -ExecutionPolicy Bypass -File scripts\\start_ro.ps1
powershell -ExecutionPolicy Bypass -File scripts\\start_dev.ps1
```

## Logging

Logging modes:
- **SQL (Warehouse)**: set `FABRIC_LOG_MODE=sql` and `FABRIC_SQL_SERVER` for `mcp_run_log`.
- **Notebook (Lakehouse)**: set `FABRIC_LOG_MODE=job` and configure `FABRIC_LOG_WORKSPACE_ID` + `FABRIC_LOG_ITEM_ID` for a logging notebook that writes to `mcp_run_log` in the Lakehouse.
- **File fallback**: set `FABRIC_LOG_FALLBACK_FILE` for JSONL logging if primary logging fails.

### Lakehouse log ingestion (POC)
If job parameters are not supported for notebooks, keep `FABRIC_LOG_MODE=file` and ingest JSONL logs:
1) Copy JSONL logs to Lakehouse Files: `Files/mcp_run_log/*.jsonl`
2) Run the log ingestion notebook created by `scripts/create_log_ingest_notebook.js`

Helper script to copy logs into OneLake Files (set env vars first):

```
set MCP_RUNLOG_FILE=C:\\Users\\marianna.karniouchin\\Desktop\\MK\\Codex\\dm-mcp-servers\\mcp-fabric\\runlogs\\fabric_dev_rw.jsonl
set ONE_LAKE_LOG_DIR=<local OneLake synced path to Files\\mcp_run_log>
node scripts\\copy_runlogs_to_onelake.js
```

## Tool Summary

### fabric_ro
- `fabric_list_workspaces`
- `fabric_list_items`
- `fabric_get_item`
- `fabric_sql_query_readonly`
- `fabric_sql_get_schema`
- `fabric_sql_profile_table`

### fabric_dev_rw
- All read-only tools
- `fabric_sql_execute`
- `fabric_run_item_job` (Job Scheduler API)
- `fabric_run_notebook` (Notebook run wrapper)
- `fabric_unit_test_sql`
- `fabric_get_run_log_summary`

## Notes
- The Job Scheduler API runs pipelines/notebooks using:
  `POST /v1/workspaces/{workspaceId}/items/{itemId}/jobs/{jobType}/instances`.
- Lakehouse SQL endpoint is read-only. Use `fabric_run_notebook` for Lakehouse writes and logging.
