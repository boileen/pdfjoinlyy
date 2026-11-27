import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { JobState } from '@/app/store';
import type { Tool, ToolField } from '@/data/catalog';
import { hasRealHandler } from '@/core/tools/status';
import { formatFileSize } from '@/features/files/validate';
import { Icon } from '@/features/ui/Icon';
import { ProgressBar } from '@/features/ui/ProgressBar';
import {
  hasErrors,
  initialValues,
  validateToolForm,
  type ToolFieldFiles,
  type ToolFormErrors,
  type ToolFormValues,
} from './validateToolForm';

interface ToolFormProps {
  tool: Tool;
  job: JobState;
  isRunning: boolean;
  onRun: (files: File[], values: ToolFormValues, fieldFiles: ToolFieldFiles) => void;
  onReset: () => void;
}

const INPUT_CLASS =
  'w-full rounded-md border border-border bg-surface-low px-3 py-2 text-body-md text-heading outline-none transition-colors focus:border-primary disabled:opacity-60';

export function ToolForm({ tool, job, isRunning, onRun, onReset }: ToolFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [values, setValues] = useState<ToolFormValues>(() => initialValues(tool));
  const [fieldFiles, setFieldFiles] = useState<ToolFieldFiles>({});
  const [errors, setErrors] = useState<ToolFormErrors>({ fields: {} });
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const inputId = `tool-file-${tool.id}`;
  const fieldId = (name: string) => `tool-${tool.id}-${name}`;

  const addFiles = (incoming: FileList | File[] | null) => {
    if (!incoming) return;
    const next = Array.from(incoming);
    if (next.length === 0) return;
    setFiles((current) => (tool.multiple ? [...current, ...next] : next.slice(0, 1)));
    setErrors((current) => ({ ...current, files: undefined }));
  };

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, i) => i !== index));
    setErrors((current) => ({ ...current, files: undefined }));
  };

  const setValue = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current.fields[name]) return current;
      const fields = { ...current.fields };
      delete fields[name];
      return { ...current, fields };
    });
  };

  const setFieldFile = (name: string, file: File | null) => {
    setFieldFiles((current) => ({ ...current, [name]: file }));
    setErrors((current) => {
      if (!current.fields[name]) return current;
      const fields = { ...current.fields };
      delete fields[name];
      return { ...current, fields };
    });
  };

  // A completed job returns the form to its starting state automatically, so
  // there is no manual Reset step between runs. Errors keep the inputs intact
  // so the user can correct them and try again.
  useEffect(() => {
    if (job.status !== 'done') return;
    setFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setValues(initialValues(tool));
    setFieldFiles({});
    setErrors({ fields: {} });
    setSubmitted(false);
    onReset();
  }, [job.status, onReset, tool]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateToolForm(tool, files, values, fieldFiles);
    setErrors(nextErrors);
    setSubmitted(true);
    if (hasErrors(nextErrors)) return;
    onRun(files, values, fieldFiles);
  };

  const renderField = (field: ToolField): ReactNode => {
    const id = fieldId(field.name);
    const error = errors.fields[field.name];
    const common = {
      id,
      disabled: isRunning,
      'aria-invalid': Boolean(error),
      'aria-describedby': error ? `${id}-error` : undefined,
      className: `${INPUT_CLASS}${error ? ' border-error' : ''}`,
    };
    const value = values[field.name] ?? '';

    let control: ReactNode;
    switch (field.type) {
      case 'select':
        control = (
          <select {...common} value={value} onChange={(event) => setValue(field.name, event.target.value)}>
            {(field.choices ?? []).map(([choice, label]) => (
              <option key={choice} value={choice}>
                {label}
              </option>
            ))}
          </select>
        );
        break;
      case 'textarea':
        control = (
          <textarea
            {...common}
            rows={3}
            value={value}
            placeholder={field.placeholder}
            className={`${common.className} resize-y`}
            onChange={(event) => setValue(field.name, event.target.value)}
          />
        );
        break;
      case 'number':
        control = (
          <input
            {...common}
            type="number"
            step={1}
            min={field.min}
            max={field.max}
            value={value}
            placeholder={field.placeholder}
            className={`${common.className} font-mono`}
            onChange={(event) => setValue(field.name, event.target.value)}
          />
        );
        break;
      case 'password':
        control = (
          <input
            {...common}
            type="password"
            autoComplete="off"
            value={value}
            placeholder="••••••••"
            onChange={(event) => setValue(field.name, event.target.value)}
          />
        );
        break;
      case 'file': {
        const chosen = fieldFiles[field.name] ?? null;
        control = (
          <div className="flex items-center gap-2">
            <input
              {...common}
              type="file"
              accept={field.accept}
              className={`${common.className} text-body-sm file:mr-3 file:rounded file:border-0 file:bg-primary-fixed file:px-3 file:py-1 file:text-body-sm file:font-semibold file:text-primary`}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setFieldFile(field.name, event.target.files?.[0] ?? null)
              }
            />
            {chosen && (
              <button
                type="button"
                disabled={isRunning}
                aria-label={`Remove ${chosen.name}`}
                onClick={() => setFieldFile(field.name, null)}
                className="rounded p-1 text-outline hover:text-error disabled:opacity-50"
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
        );
        break;
      }
      case 'color':
        control = (
          <input
            {...common}
            type="color"
            value={value || '#000000'}
            className="h-10 w-full cursor-pointer rounded-md border border-border bg-surface-low p-1 disabled:cursor-not-allowed disabled:opacity-60"
            onChange={(event) => setValue(field.name, event.target.value)}
          />
        );
        break;
      default:
        control = (
          <input
            {...common}
            type="text"
            value={value}
            placeholder={field.placeholder}
            onChange={(event) => setValue(field.name, event.target.value)}
          />
        );
    }

    return (
      <div key={field.name}>
        <label htmlFor={id} className="text-body-sm mb-1.5 block font-medium text-heading">
          {field.label}
          {field.required ? (
            <span className="ml-0.5 text-primary">*</span>
          ) : (
            <span className="ml-1 font-normal text-outline">(optional)</span>
          )}
        </label>
        {control}
        {error && (
          <p id={`${id}-error`} className="text-body-sm mt-1 text-error">
            {error}
          </p>
        )}
        {field.min !== undefined && field.max !== undefined && !error && (
          <p className="text-code-sm mt-1 text-outline">
            Range: {field.min}-{field.max}
          </p>
        )}
      </div>
    );
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(true);
  };
  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {submitted && hasErrors(errors) && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-xl border border-error/30 bg-error/5 p-3 text-body-sm text-error"
        >
          <Icon name="error" size={18} className="mt-0.5 shrink-0" />
          Check the highlighted file or settings before processing.
        </div>
      )}

      <section className="mb-5">
        <h2 className="text-headline-sm mb-3 text-heading">1. Add your files</h2>
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            dragging ? 'border-primary bg-primary-tint' : 'border-border bg-surface'
          }${errors.files ? ' border-error' : ''}`}
        >
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept={tool.accept ?? 'application/pdf,.pdf'}
            multiple={tool.multiple}
            capture={tool.capture ? 'environment' : undefined}
            disabled={isRunning}
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
          />
          <Icon name="upload_file" size={38} className="mx-auto text-primary/70" />
          <p className="text-headline-sm mt-3 text-heading">Drop your files here</p>
          <p className="text-body-sm mt-1 text-body">or browse your files</p>
          <label
            htmlFor={inputId}
            className={`mt-4 inline-flex items-center gap-2 rounded-md bg-primary-container px-4 py-2 text-body-sm font-semibold text-white transition-colors ${
              isRunning ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-primary'
            }`}
          >
            <Icon name="folder_open" size={16} />
            Choose files
          </label>

          {files.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-left">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-2 rounded-lg bg-surface-low px-3 py-2"
                >
                  <Icon name="description" size={16} className="shrink-0 text-outline" />
                  <span className="min-w-0 flex-1 truncate text-body-sm text-heading">{file.name}</span>
                  <span className="text-code-sm text-outline">{formatFileSize(file.size)}</span>
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => removeFile(index)}
                    className="rounded p-0.5 text-outline hover:text-error disabled:opacity-50"
                    aria-label={`Remove ${file.name}`}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {errors.files && <p className="text-body-sm mt-2 text-error">{errors.files}</p>}
          <p className="text-code-sm mt-4 text-outline">
            {tool.accept ?? 'application/pdf,.pdf'}
            {' · '}
            {tool.multiple ? 'multiple files' : 'single file'}
          </p>
        </div>
      </section>

      <section className="mb-5 rounded-xl border border-border bg-surface p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-headline-sm text-heading">2. Set your options</h2>
          <span className="text-code-sm text-outline">
            {tool.fields.length} {tool.fields.length === 1 ? 'setting' : 'settings'}
          </span>
        </div>
        {tool.fields.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">{tool.fields.map(renderField)}</div>
        ) : (
          <p className="text-body-sm text-body">This tool has no extra settings.</p>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-sm text-heading">3. Process</h2>
            <p className="text-body-sm mt-0.5 text-body">
              {hasRealHandler(tool.id)
                ? 'Processes your file and downloads the result.'
                : 'Generates a sample PDF showing the selected settings.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isRunning}
              className="inline-flex items-center gap-2 rounded-md bg-primary-container px-5 py-2.5 text-body-md font-semibold text-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon
                name={isRunning ? 'progress_activity' : 'arrow_forward'}
                size={18}
                className={isRunning ? 'animate-spin' : ''}
              />
              {isRunning ? 'Processing…' : 'Process'}
            </button>
          </div>
        </div>

        {(job.status === 'running' || job.status === 'done') && (
          <div className="mt-4" aria-live="polite">
            <ProgressBar progress={job.progress} />
            <p className="text-code-sm mt-2 text-outline">
              {job.status === 'done'
                ? hasRealHandler(tool.id)
                  ? `${tool.title} output downloaded.`
                  : 'Sample PDF downloaded.'
                : `${job.phase ?? 'processing'} · ${job.progress}%`}
            </p>
          </div>
        )}
      </section>
    </form>
  );
}
