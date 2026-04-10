import sql from "mssql";
import { CONFIG } from "./config.js";
import { getSqlAccessToken } from "./auth.js";

let poolPromise = null;

async function getPool() {
  if (poolPromise) return poolPromise;
  if (!CONFIG.sqlServer) {
    throw new Error("FABRIC_SQL_SERVER is required");
  }
  const token = await getSqlAccessToken();
  poolPromise = sql.connect({
    server: CONFIG.sqlServer,
    database: CONFIG.sqlDatabase,
    options: {
      encrypt: true,
      trustServerCertificate: false
    },
    authentication: {
      type: "azure-active-directory-access-token",
      options: { token }
    }
  });
  return poolPromise;
}

function isReadOnlySql(text) {
  const cleaned = text.trim().toLowerCase();
  if (!cleaned) return false;
  const forbidden = [
    "insert ", "update ", "delete ", "merge ", "create ", "alter ", "drop ", "truncate ", "grant ", "revoke ", "execute ", "exec "
  ];
  for (const kw of forbidden) {
    if (cleaned.includes(kw)) return false;
  }
  return cleaned.startsWith("select") || cleaned.startsWith("with");
}

export async function executeSql(query, params = {}) {
  const pool = await getPool();
  const req = pool.request();
  for (const [k, v] of Object.entries(params)) {
    req.input(k, v);
  }
  const result = await req.query(query);
  return result;
}

export async function executeSqlReadOnly(query, params = {}) {
  if (!isReadOnlySql(query)) {
    throw new Error("Read-only SQL tool only accepts SELECT/WITH queries");
  }
  return executeSql(query, params);
}
