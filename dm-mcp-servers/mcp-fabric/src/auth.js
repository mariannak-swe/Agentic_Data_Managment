import {
  DefaultAzureCredential,
  ClientSecretCredential,
  AzureCliCredential,
  ManagedIdentityCredential
} from "@azure/identity";
import { CONFIG } from "./config.js";

function getEnv(name, fallbackName) {
  return process.env[name] || (fallbackName ? process.env[fallbackName] : "");
}

function buildCredential() {
  const mode = (CONFIG.authMode || "").toLowerCase();

  if (mode === "client_secret") {
    const tenantId = getEnv("FABRIC_TENANT_ID", "AZURE_TENANT_ID");
    const clientId = getEnv("FABRIC_CLIENT_ID", "AZURE_CLIENT_ID");
    const clientSecret = getEnv("FABRIC_CLIENT_SECRET", "AZURE_CLIENT_SECRET");
    if (!tenantId || !clientId || !clientSecret) {
      throw new Error("FABRIC_TENANT_ID/FABRIC_CLIENT_ID/FABRIC_CLIENT_SECRET are required for client_secret mode.");
    }
    return new ClientSecretCredential(tenantId, clientId, clientSecret);
  }

  if (mode === "azurecli") {
    return new AzureCliCredential();
  }

  if (mode === "managed") {
    return new ManagedIdentityCredential();
  }

  return new DefaultAzureCredential();
}

const credential = buildCredential();

export async function getFabricAccessToken() {
  if (CONFIG.accessTokenOverride) return CONFIG.accessTokenOverride;
  const token = await credential.getToken(CONFIG.fabricApiScope);
  if (!token?.token) throw new Error("Failed to acquire Fabric API token");
  return token.token;
}

export async function getSqlAccessToken() {
  if (CONFIG.sqlAccessTokenOverride) return CONFIG.sqlAccessTokenOverride;
  const token = await credential.getToken(CONFIG.sqlScope);
  if (!token?.token) throw new Error("Failed to acquire SQL access token");
  return token.token;
}
