import { useCallback } from 'react';
import { useAppStore } from '@/app/store';
import { runJob, getErrorMessage } from '@/core/pdf/client';
import { downloadBlob } from '@/core/download';
import type { JobError } from '@/core/pdf/types';

export function useMergeJob() {
  const addToast = useAppStore((s) => s.addToast);
  const setMergeJob = useAppStore((s) => s.setMergeJob);
  const resetMergeJob = useAppStore((s) => s.resetMergeJob);

  const merge = useCallback(async () => {
    const { files, merge: mergeState } = useAppStore.getState();
    if (files.length === 0) {
      addToast('Add at least one PDF to merge.', 'error');
      return;
    }

    resetMergeJob();
    setMergeJob({ status: 'running', progress: 0 });

    try {
      // Read bytes only at job time — React state keeps File handles only
      const buffers = await Promise.all(files.map((f) => f.file.arrayBuffer()));

      const { promise } = runJob(
        {
          type: 'merge',
          files: buffers,
          fileNames: files.map((f) => f.name),
          outputName: mergeState.outputName || 'pdfjoinly-merged.pdf',
        },
        {
          onProgress: (progress, phase) => setMergeJob({ progress, phase }),
        }
      );

      const result = await promise;
      downloadBlob(result.blobs[0], result.blobNames[0]);
      setMergeJob({ status: 'done', progress: 100 });
      addToast('PDFs merged and downloaded successfully.', 'success');
    } catch (err) {
      const jobErr = err as JobError;
      const message = getErrorMessage(jobErr.errorCode || 'CORRUPT');
      setMergeJob({ status: 'error', errorCode: jobErr.errorCode || 'CORRUPT' });
      addToast(message, 'error');
    }
  }, [addToast, setMergeJob, resetMergeJob]);

  return { merge };
}
