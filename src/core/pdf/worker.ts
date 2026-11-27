/// <reference lib="webworker" />

import {
  mergePdfs,
  splitPdf,
  mapErrorToCode,
  PdfEngineError,
} from './engine';
import { processTool } from '@/core/tools/processTool';
import type {
  JobRequest,
  JobResponse,
  PdfErrorCode,
  WorkerInbound,
  MergeJobRequest,
  SplitJobRequest,
  ToolJobRequest,
  JobPhase,
} from './types';

const cancelledJobs = new Set<string>();

self.onmessage = async (e: MessageEvent<WorkerInbound>) => {
  const msg = e.data;

  if (msg.type === 'cancel') {
    cancelledJobs.add(msg.id);
    return;
  }

  const request = msg as JobRequest;
  const send = (response: JobResponse) => self.postMessage(response);
  const onProgress = (progress: number, phase: JobPhase) =>
    send({ id: request.id, status: 'running', progress, phase });
  const isCancelled = () => cancelledJobs.has(request.id);

  try {
    if (request.type === 'merge') {
      const result = await handleMerge(request, onProgress, isCancelled);
      send({ id: request.id, status: 'done', progress: 100, ...result });
    } else if (request.type === 'split') {
      const result = await handleSplit(request, onProgress, isCancelled);
      send({ id: request.id, status: 'done', progress: 100, ...result });
    } else if (request.type === 'tool') {
      const result = await handleTool(request, onProgress, isCancelled);
      send({ id: request.id, status: 'done', progress: 100, ...result });
    }
  } catch (err) {
    if (err instanceof PdfEngineError && err.code === 'WORKER_CANCELLED') {
      send({ id: request.id, status: 'cancelled' });
    } else {
      const errorCode: PdfErrorCode = mapErrorToCode(err);
      send({
        id: request.id,
        status: 'error',
        errorCode,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  } finally {
    cancelledJobs.delete(request.id);
  }
};

async function handleMerge(
  request: MergeJobRequest,
  onProgress: (p: number, phase: JobPhase) => void,
  isCancelled: () => boolean
) {
  return mergePdfs(request.files, request.outputName, onProgress, isCancelled);
}

async function handleSplit(
  request: SplitJobRequest,
  onProgress: (p: number, phase: JobPhase) => void,
  isCancelled: () => boolean
) {
  return splitPdf(
    request.file,
    request.mode,
    {
      ranges: request.ranges,
      interval: request.interval,
      zipOutputs: request.zipOutputs,
    },
    onProgress,
    isCancelled
  );
}

async function handleTool(
  request: ToolJobRequest,
  onProgress: (p: number, phase: JobPhase) => void,
  isCancelled: () => boolean
) {
  return processTool(
    {
      toolId: request.toolId,
      files: request.files,
      values: request.values,
      fieldFiles: request.fieldFiles,
    },
    onProgress,
    isCancelled
  );
}
