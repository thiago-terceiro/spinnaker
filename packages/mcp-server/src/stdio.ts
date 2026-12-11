#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createSpinnakerMcpServer } from './server.js';

async function main() {
  const server = createSpinnakerMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('Failed to start Spinnaker MCP server:', error);
  process.exit(1);
});
