import { create } from 'zustand';
import type { JobPhase, PdfErrorCode } from '@/core/pdf/types';

// ---------- Types ----------

export interface PdfFile {
  id: string;
  file: File;              // handle to disk — NEVER the ArrayBuffer
  name: string;
  size: number;
  pages: number;
  thumbUrl?: string;
  status: 'queued' | 'error' | 'ready';
  errorCode?: PdfErrorCode;
}

export type JobStatus = 'idle' | 'running' | 'done' | 'error';

export interface JobState {
  status: JobStatus;
  progress: number;
  phase?: JobPhase;
  errorCode?: PdfErrorCode;
}

export interface Toast {
  id: string;
  message: string;
  type: 'info' | 'error' | 'success';
}

export type SplitMode = 'extract' | 'range' | 'interval' | 'burst';

// ---------- Store ----------

interface AppStore {
  // Files slice
  files: PdfFile[];
  addFiles: (files: File[], pages?: number) => void;
  removeFile: (id: string) => void;
  reorderFiles: (activeId: string, overId: string) => void;
  moveFile: (id: string, direction: 'up' | 'down') => void;
  sortFilesAZ: () => void;
  clearFiles: () => void;
  setFilePages: (id: string, pages: number) => void;
  setFileError: (id: string, code: PdfErrorCode) => void;

  // Merge slice
  merge: JobState & { outputName: string };
  setOutputName: (name: string) => void;
  setMergeJob: (patch: Partial<JobState>) => void;
  resetMergeJob: () => void;

  // Split slice
  split: JobState & {
    mode: SplitMode;
    selectedPages: Set<number>;
    rangeInput: string;
    interval: number;
  };
  setSplitMode: (mode: SplitMode) => void;
  togglePage: (page: number) => void;
  selectPages: (pages: number[]) => void;
  clearSelectedPages: () => void;
  setRangeInput: (input: string) => void;
  setInterval: (interval: number) => void;
  setSplitJob: (patch: Partial<JobState>) => void;
  resetSplitJob: () => void;

  // Generic tools slice (kept separate from merge/split)
  toolJob: JobState;
  setToolJob: (patch: Partial<JobState>) => void;
  resetToolJob: () => void;

  // Toasts
  toasts: Toast[];
  addToast: (message: string, type?: Toast['type']) => void;
  dismissToast: (id: string) => void;

  // Global reset
  resetWorkspace: () => void;
}

const idleJob: JobState = { status: 'idle', progress: 0 };

export const useAppStore = create<AppStore>((set, get) => ({
  // ---------- Files ----------
  files: [],

  addFiles: (files, pages = 0) => set((state) => ({
    files: [
      ...state.files,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        file,
        name: file.name,
        size: file.size,
        pages,
        status: 'ready' as const,
      })),
    ],
  })),

  removeFile: (id) => set((state) => ({
    files: state.files.filter((f) => f.id !== id),
  })),

  reorderFiles: (activeId, overId) => set((state) => {
    const from = state.files.findIndex((f) => f.id === activeId);
    const to = state.files.findIndex((f) => f.id === overId);
    if (from === -1 || to === -1 || from === to) return state;
    const files = [...state.files];
    const [moved] = files.splice(from, 1);
    files.splice(to, 0, moved);
    return { files };
  }),

  moveFile: (id, direction) => set((state) => {
    const index = state.files.findIndex((f) => f.id === id);
    const target = direction === 'up' ? index - 1 : index + 1;
    if (index === -1 || target < 0 || target >= state.files.length) return state;
    const files = [...state.files];
    [files[index], files[target]] = [files[target], files[index]];
    return { files };
  }),

  sortFilesAZ: () => set((state) => ({
    files: [...state.files].sort((a, b) => a.name.localeCompare(b.name)),
  })),

  clearFiles: () => set({ files: [], merge: { ...get().merge, ...idleJob } }),

  setFilePages: (id, pages) => set((state) => ({
    files: state.files.map((f) => f.id === id ? { ...f, pages } : f),
  })),

  setFileError: (id, errorCode) => set((state) => ({
    files: state.files.map((f) => f.id === id
      ? { ...f, status: 'error' as const, errorCode }
      : f),
  })),

  // ---------- Merge ----------
  merge: { ...idleJob, outputName: 'pdfjoinly-merged.pdf' },

  setOutputName: (name) => set((s) => ({ merge: { ...s.merge, outputName: name } })),
  setMergeJob: (patch) => set((s) => ({ merge: { ...s.merge, ...patch } })),
  resetMergeJob: () => set((s) => ({ merge: { ...s.merge, ...idleJob } })),

  // ---------- Split ----------
  split: {
    ...idleJob,
    mode: 'extract',
    selectedPages: new Set<number>(),
    rangeInput: '',
    interval: 5,
  },

  setSplitMode: (mode) => set((s) => ({ split: { ...s.split, mode } })),

  togglePage: (page) => set((s) => {
    const next = new Set(s.split.selectedPages);
    if (next.has(page)) next.delete(page);
    else next.add(page);
    return { split: { ...s.split, selectedPages: next } };
  }),

  selectPages: (pages) => set((s) => ({
    split: { ...s.split, selectedPages: new Set(pages) },
  })),

  clearSelectedPages: () => set((s) => ({
    split: { ...s.split, selectedPages: new Set<number>() },
  })),

  setRangeInput: (input) => set((s) => ({ split: { ...s.split, rangeInput: input } })),
  setInterval: (interval) => set((s) => ({ split: { ...s.split, interval } })),
  setSplitJob: (patch) => set((s) => ({ split: { ...s.split, ...patch } })),
  resetSplitJob: () => set((s) => ({ split: { ...s.split, ...idleJob } })),

  // ---------- Generic tools ----------
  toolJob: { ...idleJob },

  setToolJob: (patch) => set((s) => ({ toolJob: { ...s.toolJob, ...patch } })),
  resetToolJob: () => set({ toolJob: { ...idleJob } }),

  // ---------- Toasts ----------
  toasts: [],

  addToast: (message, type = 'info') => set((s) => ({
    toasts: [...s.toasts, { id: crypto.randomUUID(), message, type }],
  })),

  dismissToast: (id) => set((s) => ({
    toasts: s.toasts.filter((t) => t.id !== id),
  })),

  // ---------- Global ----------
  resetWorkspace: () => set({
    files: [],
    merge: { ...idleJob, outputName: 'pdfjoinly-merged.pdf' },
    split: {
      ...idleJob,
      mode: 'range',
      selectedPages: new Set<number>(),
      rangeInput: '',
      interval: 5,
    },
    toolJob: { ...idleJob },
  }),
}));
