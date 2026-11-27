import type {
  JobRequestWithoutId,
  JobResponse,
  JobProgress,
  JobDone,
  JobError,
  PdfErrorCode,
  JobPhase,
} from './types';

interface PendingJob {
  resolve: (value: JobDone) => void;
  reject: (error: JobError) => void;
  onProgress?: (progress: number, phase: JobPhase) => void;
}

let worker: Worker | null = null;
const pending = new Map<string, PendingJob>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<JobResponse>) => {
      const response = e.data;
      const job = pending.get(response.id);
      if (!job) return;

      if (response.status === 'running') {
        const p = response as JobProgress;
        job.onProgress?.(p.progress, p.phase);
      } else if (response.status === 'done') {
        pending.delete(response.id);
        job.resolve(response as JobDone);
      } else if (response.status === 'error') {
        pending.delete(response.id);
        job.reject(response as JobError);
      } else if (response.status === 'cancelled') {
        pending.delete(response.id);
        job.reject({
          id: response.id,
          status: 'error',
          errorCode: 'WORKER_CANCELLED',
          message: 'Operation cancelled.',
        } as JobError);
      }
    };
    worker.onerror = (e) => {
      console.error('PDF worker error:', e);
      pending.forEach((job, id) => {
        job.reject({
          id,
          status: 'error',
          errorCode: 'CORRUPT',
          message: 'Worker crashed.',
        } as JobError);
      });
      pending.clear();
    };
  }
  return worker;
}

export interface RunJobOptions {
  onProgress?: (progress: number, phase: JobPhase) => void;
}

export function runJob<T extends JobDone>(
  request: JobRequestWithoutId,
  options: RunJobOptions = {}
): { promise: Promise<T>; cancel: () => void; id: string } {
  const id = crypto.randomUUID();
  const w = getWorker();

  const promise = new Promise<T>((resolve, reject) => {
    pending.set(id, {
      resolve: resolve as (value: JobDone) => void,
      reject,
      onProgress: options.onProgress,
    });
    w.postMessage({ ...request, id });
  });

  return {
    promise,
    cancel: () => w.postMessage({ id, type: 'cancel' }),
    id,
  };
}

export function getErrorMessage(code: PdfErrorCode, detail?: string): string {
  if (detail) return detail;
  const messages: Record<PdfErrorCode, string> = {
    ENCRYPTED: 'This PDF is password-protected. Please unlock it before merging or splitting.',
    CORRUPT: 'Unsupported file. Please select valid .PDF documents only.',
    RANGE_OUT_OF_BOUNDS: 'Page number out of range for this document.',
    RANGE_MALFORMED: 'Invalid range format. Use examples like 1-3, 5, 8-12.',
    TOO_LARGE: 'Total file size exceeds the recommended 150 MB limit.',
    ZIP_FAILED: 'Could not package the split files. Please try again.',
    INVALID_INPUT: 'Check the tool settings and try again.',
    WORKER_CANCELLED: 'Operation cancelled.',
  };
  return messages[code] || 'An unexpected error occurred.';
}
