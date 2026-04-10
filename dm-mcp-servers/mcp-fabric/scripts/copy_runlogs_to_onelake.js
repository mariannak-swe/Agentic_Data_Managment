import fs from "fs";
import path from "path";

const source = process.env.MCP_RUNLOG_FILE;
const targetDir = process.env.ONE_LAKE_LOG_DIR;

if (!source || !targetDir) {
  console.error("Set MCP_RUNLOG_FILE and ONE_LAKE_LOG_DIR env vars.");
  process.exit(1);
}

if (!fs.existsSync(source)) {
  console.error(`Source file not found: ${source}`);
  process.exit(1);
}

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const ts = new Date().toISOString().replace(/[:.]/g, "-");
const dest = path.join(targetDir, `mcp_run_log_${ts}.jsonl`);

fs.copyFileSync(source, dest);
console.log(dest);
