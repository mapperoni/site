import { execute } from "./engine.ts";
import type { Job } from "./workspace.ts";

self.onmessage = async (event: MessageEvent<Job>) => {
  const response = await execute(event.data);
  const archive = "result" in response ? response.result.archive : undefined;
  self.postMessage(response, { transfer: archive ? [archive.buffer] : [] });
};
