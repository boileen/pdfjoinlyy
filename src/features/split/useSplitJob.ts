import { useCallback } from 'react';
import { useAppStore } from '@/app/store';
import { getErrorMessage, runJob } from '@/core/pdf/client';
import { downloadBlob } from '@/core/download';
import { parseRanges } from '@/core/parse/ranges';
import { MESSAGES } from '@/core/messages';
import type { JobError } from '@/core/pdf/types';
import { rangesFromSelectedPages } from './rangeUtils';

export function useSplitJob() {
  const addToast = useAppStore((s) => s.addToast);
  const setSplitJob = useAppStore((s) => s.setSplitJob);
  const resetSplitJob = useAppStore((s) => s.resetSplitJob);

  const split = useCallback(async () => {
    const { files, split: state } = useAppStore.getState();
    const item = files[0];

    if (!item) {
      addToast('Add a PDF to split first.', 'error');
      return;
    }
    if (item.pages <= 0) {
      addToast(MESSAGES.errors.unsupportedFile, 'error');
      return;
    }
    if (item.pages === 1) {
      addToast(MESSAGES.split.singlePageGuard, 'error');
      return;
    }

    let ranges: Array<[number, number]> = [];

    if (state.mode === 'extract') {
      const selected = [...state.selectedPages].sort((a, b) => a - b);
      if (selected.length === 0) {
        addToast('Select at least one page to extract.', 'error');
        return;
      }
      ranges = rangesFromSelectedPages(selected, item.pages);
    } else if (state.mode === 'range') {
      const parsed = parseRanges(state.rangeInput, item.pages);
      if (parsed.errors.length > 0) {
        addToast(parsed.errors[0], 'error');
        return;
      }
      ranges = parsed.ranges;
    }

    resetSplitJob();
    setSplitJob({ status: 'running', progress: 0 });

    try {
      // React state still holds only the File handle; bytes are read at job time.
      const buffer = await item.file.arrayBuffer();
      const engineMode =
        state.mode === 'interval' ? 'interval' : state.mode === 'burst' ? 'burst' : 'range';
      const interval =
        Number.isInteger(state.interval) && state.interval > 0
          ? Math.min(state.interval, item.pages)
          : 1;

      const { promise } = runJob(
        {
          type: 'split',
          file: buffer,
          fileName: item.name,
          mode: engineMode,
          ranges,
          interval,
          zipOutputs: true,
        },
        {
          onProgress: (progress, phase) => setSplitJob({ progress, phase }),
        }
      );

      const result = await promise;
      result.blobs.forEach((data, index) => {
        downloadBlob(data, result.blobNames[index] || `pdfjoinly-split-${index + 1}.pdf`);
      });

      setSplitJob({ status: 'done', progress: 100 });
      const count = result.blobs.length;
      addToast(
        result.isZip
          ? `Split complete — ${count} PDF${count !== 1 ? 's' : ''} packaged in a ZIP.`
          : 'Split complete — your PDF is ready.',
        'success'
      );
    } catch (err) {
      const jobErr = err as JobError;
      const code = jobErr.errorCode || 'CORRUPT';
      setSplitJob({ status: 'error', errorCode: code });
      addToast(getErrorMessage(code), 'error');
    }
  }, [addToast, setSplitJob, resetSplitJob]);

  return { split };
}
