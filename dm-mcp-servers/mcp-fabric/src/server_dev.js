import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerReadOnlyTools } from "./tools/ro.js";
import { registerDevTools } from "./tools/dev.js";

const server = new McpServer({
  name: "fabric_dev_rw",
  version: "0.1.0"
});

registerReadOnlyTools(server);
registerDevTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
