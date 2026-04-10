import axios from "axios";
import { CONFIG } from "./config.js";
import { getFabricAccessToken } from "./auth.js";

async function request(method, path, body) {
  const token = await getFabricAccessToken();
  const url = `${CONFIG.fabricApiBase}${path}`;
  const res = await axios({
    method,
    url,
    data: body,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    }
  });
  return res.data;
}

export async function fabricGet(path) {
  return request("get", path);
}

export async function fabricPost(path, body) {
  return request("post", path, body);
}
