import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerReadOnlyTools } from "./tools/ro.js";

const server = new McpServer({
  name: "fabric_ro",
  version: "0.1.0"
});

registerReadOnlyTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
