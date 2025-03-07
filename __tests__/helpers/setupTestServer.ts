import createServer from "../../src/createServer";

let appInstance: any;

export async function setupTestServer() {
  if (!appInstance) {
    const server = await createServer();
    appInstance = server.getApp();
  }

  return appInstance;
}