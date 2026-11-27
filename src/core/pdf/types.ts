export type PdfErrorCode =
  | 'ENCRYPTED'
  | 'CORRUPT'
  | 'RANGE_OUT_OF_BOUNDS'
  | 'RANGE_MALFORMED'
  | 'TOO_LARGE'
  | 'ZIP_FAILED'
  | 'INVALID_INPUT'
  | 'WORKER_CANCELLED';

export type JobStatus = 'idle' | 'running' | 'done' | 'error' | 'cancelled';

export type JobPhase = 'loading' | 'copying' | 'processing' | 'saving' | 'zipping';

export interface MergeJobRequest {
  id: string;
  type: 'merge';
  files: ArrayBuffer[];
  fileNames: string[];
  outputName: string;
}

export interface SplitJobRequest {
  id: string;
  type: 'split';
  file: ArrayBuffer;
  fileName: string;
  mode: 'range' | 'interval' | 'burst';
  ranges?: Array<[number, number]>;   // zero-indexed inclusive [start, end]
  interval?: number;
  zipOutputs?: boolean;
}

export interface ToolInputFile {
  name: string;
  data: ArrayBuffer;
}

/** Generic catalog tool request. Values are plain strings so they clone cleanly. */
export interface ToolJobRequest {
  id: string;
  type: 'tool';
  toolId: string;
  files: ToolInputFile[];
  values: Record<string, string>;
  fieldFiles: Record<string, ToolInputFile>;
}

export type JobRequest = MergeJobRequest | SplitJobRequest | ToolJobRequest;

// Distributive Omit: preserves the discriminated union when removing `id`.
export type JobRequestWithoutId =
  | Omit<MergeJobRequest, 'id'>
  | Omit<SplitJobRequest, 'id'>
  | Omit<ToolJobRequest, 'id'>;

export interface JobProgress {
  id: string;
  status: 'running';
  progress: number;
  phase: JobPhase;
}

export interface JobDone {
  id: string;
  status: 'done';
  progress: 100;
  blobs: ArrayBuffer[];
  blobNames: string[];
  isZip: boolean;
}

export interface JobError {
  id: string;
  status: 'error';
  errorCode: PdfErrorCode;
  message?: string;
}

export interface JobCancelled {
  id: string;
  status: 'cancelled';
}

export type JobResponse = JobProgress | JobDone | JobError | JobCancelled;

export interface CancelRequest {
  id: string;
  type: 'cancel';
}

export type WorkerInbound = JobRequest | CancelRequest;
