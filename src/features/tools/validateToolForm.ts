import type { Tool } from '@/data/catalog';

export type ToolFormValues = Record<string, string>;
export type ToolFieldFiles = Record<string, File | null>;

export interface ToolFormErrors {
  files?: string;
  fields: Record<string, string>;
}

/** Defaults come from the catalog; selects default to their first choice. */
export function initialValues(tool: Tool): ToolFormValues {
  const values: ToolFormValues = {};
  for (const field of tool.fields) {
    if (field.value !== undefined) {
      values[field.name] = String(field.value);
    } else if (field.type === 'select' && field.choices?.length) {
      values[field.name] = field.choices[0][0];
    } else if (field.type === 'color') {
      values[field.name] = '#000000';
    } else {
      values[field.name] = '';
    }
  }
  return values;
}

/** Accepts extension tokens (.pdf), exact MIME types, and image/* wildcards. */
export function matchesAccept(fileName: string, fileType: string, accept: string): boolean {
  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const name = fileName.toLowerCase();
  const type = fileType.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    if (type === token) return true;
    // Some browsers report an empty type for dropped files; fall back to extension.
    if (!type && token.includes('/')) return name.endsWith(`.${token.split('/')[1]}`);
    return false;
  });
}

export function validateToolForm(
  tool: Tool,
  files: readonly File[],
  values: ToolFormValues,
  fieldFiles: ToolFieldFiles
): ToolFormErrors {
  const errors: ToolFormErrors = { fields: {} };

  if (files.length === 0 && !tool.optional) {
    errors.files = 'Add at least one file to process.';
  } else if (files.length > 1 && !tool.multiple) {
    errors.files = 'This tool accepts one file at a time.';
  } else if (files.length > 0 && tool.accept) {
    const invalid = files.find((file) => !matchesAccept(file.name, file.type, tool.accept ?? ''));
    if (invalid) {
      errors.files = `Unsupported file: ${invalid.name}. Expected ${tool.accept}.`;
    }
  }

  for (const field of tool.fields) {
    const value = (values[field.name] ?? '').trim();

    if (field.type === 'file') {
      const file = fieldFiles[field.name] ?? null;
      if (field.required && !file) {
        errors.fields[field.name] = 'Choose a file.';
      } else if (file && field.accept && !matchesAccept(file.name, file.type, field.accept)) {
        errors.fields[field.name] = `Expected ${field.accept}.`;
      }
      continue;
    }

    if (field.required && !value) {
      errors.fields[field.name] = 'This field is required.';
      continue;
    }
    if (!value) continue;

    if (field.type === 'number') {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        errors.fields[field.name] = 'Enter a valid number.';
      } else if (field.min !== undefined && numeric < field.min) {
        errors.fields[field.name] = `Must be at least ${field.min}.`;
      } else if (field.max !== undefined && numeric > field.max) {
        errors.fields[field.name] = `Must be at most ${field.max}.`;
      }
    } else if (
      field.type === 'select' &&
      field.choices &&
      !field.choices.some(([choice]) => choice === value)
    ) {
      errors.fields[field.name] = 'Choose a valid option.';
    }
  }

  return errors;
}

export function hasErrors(errors: ToolFormErrors): boolean {
  return Boolean(errors.files) || Object.keys(errors.fields).length > 0;
}
