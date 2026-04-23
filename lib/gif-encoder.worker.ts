/// <reference lib="webworker" />

import { encodeGif } from "./gif-encoder";
import type { WorkerMessage, WorkerResponse } from "./types";

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;

  if (msg.type === "encode") {
    try {
      const bytes = encodeGif(msg.frames, msg.settings, (progress) => {
        const resp: WorkerResponse = { type: "progress", progress };
        self.postMessage(resp);
      });

      const buffer = bytes.buffer as ArrayBuffer;
      const resp: WorkerResponse = { type: "done", buffer };
      self.postMessage(resp, [buffer]);
    } catch (err) {
      const resp: WorkerResponse = {
        type: "error",
        message: err instanceof Error ? err.message : "Encoding failed",
      };
      self.postMessage(resp);
    }
  }
};
