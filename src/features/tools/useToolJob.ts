import { useCallback } from 'react';
import { useAppStore } from '@/app/store';
import type { Tool } from '@/data/catalog';
import { downloadBlob } from '@/core/download';
import { getErrorMessage, runJob } from '@/core/pdf/client';
import type { JobError, PdfErrorCode } from '@/core/pdf/types';
import type { ToolJobInput, ToolJobOutput } from '@/core/tools/processTool';
import { hasRealHandler, isRenderTool } from '@/core/tools/status';
import type { ToolFieldFiles, ToolFormValues } from './validateToolForm';

interface EngineFailure {
  code?: PdfErrorCode;
  errorCode?: PdfErrorCode;
  message?: string;
}

export function useToolJob(tool: Tool) {
  const job = useAppStore((state) => state.toolJob);
  const addToast = useAppStore((state) => state.addToast);
  const setToolJob = useAppStore((state) => state.setToolJob);
  const resetToolJob = useAppStore((state) => state.resetToolJob);

  const run = useCallback(
    async (files: File[], values: ToolFormValues, fieldFiles: ToolFieldFiles) => {
      resetToolJob();
      setToolJob({ status: 'running', progress: 0 });

      try {
        // Only File handles live in React state; bytes are read here, at job time.
        const inputs = await Promise.all(
          files.map(async (file) => ({
            name: file.name,
            data: await file.arrayBuffer(),
          }))
        );
        const extraFiles: Record<string, { name: string; data: ArrayBuffer }> = {};
        for (const [name, file] of Object.entries(fieldFiles)) {
          if (file) extraFiles[name] = { name: file.name, data: await file.arrayBuffer() };
        }

        const input: ToolJobInput = {
          toolId: tool.id,
          files: inputs,
          values,
          fieldFiles: extraFiles,
        };
        const onProgress = (progress: number, phase: Parameters<typeof setToolJob>[0]['phase']) =>
          setToolJob({ progress, phase });

        let result: ToolJobOutput;
        if (isRenderTool(tool.id)) {
          // Canvas/PDF.js tools cannot run in the worker; load that engine on demand.
          const { processRenderTool } = await import('@/core/tools/renderClient');
          result = await processRenderTool(input, onProgress);
        } else {
          const { promise } = runJob(
            { type: 'tool', ...input },
            {
              onProgress: (progress, phase) => setToolJob({ progress, phase }),
            }
          );
          result = await promise;
        }

        result.blobs.forEach((data, index) => {
          downloadBlob(data, result.blobNames[index] ?? `${tool.id}-output`);
        });

        setToolJob({ status: 'done', progress: 100 });
        addToast(
          hasRealHandler(tool.id)
            ? `${tool.title} output downloaded.`
            : `Preview output for ${tool.title} downloaded.`,
          'success'
        );
      } catch (err) {
        const failure = err as EngineFailure & Partial<JobError>;
        const code = failure.errorCode ?? failure.code ?? 'CORRUPT';
        setToolJob({ status: 'error', errorCode: code });
        addToast(getErrorMessage(code, failure.message), 'error');
      }
    },
    [tool.id, tool.title, addToast, setToolJob, resetToolJob]
  );

  return { job, run, reset: resetToolJob };
}
