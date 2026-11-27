import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from './store';

function makeFile(name: string): File {
  return new File(['%PDF-1.4 test'], name, { type: 'application/pdf' });
}

describe('AppStore — files slice', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkspace();
  });

  it('adds files as File handles with metadata', () => {
    const file = makeFile('doc.pdf');
    useAppStore.getState().addFiles([file], 5);

    const files = useAppStore.getState().files;
    expect(files.length).toBe(1);
    expect(files[0].file).toBe(file); // same File handle, not bytes
    expect(files[0].name).toBe('doc.pdf');
    expect(files[0].pages).toBe(5);
    expect(files[0].status).toBe('ready');
  });

  it('does NOT store ArrayBuffers in state', () => {
    const file = makeFile('doc.pdf');
    useAppStore.getState().addFiles([file], 3);

    const state = useAppStore.getState();
    expect(state.files[0]).not.toHaveProperty('arrayBuffer');
    expect(state.files[0]).not.toHaveProperty('buffer');
    expect(state.files[0]).not.toHaveProperty('bytes');
    expect(state.files[0].file).toBeInstanceOf(File);
  });

  it('releases the File handle when a file is removed', () => {
    const first = makeFile('a.pdf');
    const second = makeFile('b.pdf');
    useAppStore.getState().addFiles([first, second], 2);

    const firstId = useAppStore.getState().files[0].id;
    useAppStore.getState().removeFile(firstId);

    const files = useAppStore.getState().files;
    expect(files.some((item) => item.file === first)).toBe(false);
    expect(files[0].file).toBe(second);
    expect(files[0]).not.toHaveProperty('buffer');
    expect(files[0]).not.toHaveProperty('arrayBuffer');
  });

  it('reorders files via drag', () => {
    useAppStore.getState().addFiles([makeFile('a.pdf')], 1);
    useAppStore.getState().addFiles([makeFile('b.pdf')], 2);
    useAppStore.getState().addFiles([makeFile('c.pdf')], 3);

    const ids = useAppStore.getState().files.map((f) => f.id);
    useAppStore.getState().reorderFiles(ids[0], ids[2]);

    expect(useAppStore.getState().files.map((f) => f.name)).toEqual(['b.pdf', 'c.pdf', 'a.pdf']);
  });

  it('moves files up and down', () => {
    useAppStore.getState().addFiles([makeFile('a.pdf')], 1);
    useAppStore.getState().addFiles([makeFile('b.pdf')], 2);

    const firstId = useAppStore.getState().files[0].id;
    useAppStore.getState().moveFile(firstId, 'down');
    expect(useAppStore.getState().files.map((f) => f.name)).toEqual(['b.pdf', 'a.pdf']);
  });

  it('sorts files A–Z', () => {
    useAppStore.getState().addFiles([makeFile('z.pdf')], 1);
    useAppStore.getState().addFiles([makeFile('a.pdf')], 1);
    useAppStore.getState().sortFilesAZ();
    expect(useAppStore.getState().files.map((f) => f.name)).toEqual(['a.pdf', 'z.pdf']);
  });

  it('removes a single file', () => {
    useAppStore.getState().addFiles([makeFile('a.pdf')], 1);
    useAppStore.getState().addFiles([makeFile('b.pdf')], 1);
    const id = useAppStore.getState().files[0].id;
    useAppStore.getState().removeFile(id);
    expect(useAppStore.getState().files.map((f) => f.name)).toEqual(['b.pdf']);
  });

  it('clears all files and leaves no byte buffers behind', () => {
    useAppStore.getState().addFiles([makeFile('a.pdf'), makeFile('b.pdf')], 1);
    useAppStore.getState().clearFiles();

    const state = useAppStore.getState();
    expect(state.files).toEqual([]);
    expect(state).not.toHaveProperty('buffers');
    expect(state).not.toHaveProperty('arrayBuffers');
    expect(state.merge.status).toBe('idle');
  });
});

describe('AppStore — split slice', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkspace();
  });

  it('toggles page selection', () => {
    useAppStore.getState().togglePage(1);
    expect(useAppStore.getState().split.selectedPages.has(1)).toBe(true);
    useAppStore.getState().togglePage(1);
    expect(useAppStore.getState().split.selectedPages.has(1)).toBe(false);
  });

  it('selects and clears all pages', () => {
    useAppStore.getState().selectPages([1, 2, 3]);
    expect(useAppStore.getState().split.selectedPages.size).toBe(3);
    useAppStore.getState().clearSelectedPages();
    expect(useAppStore.getState().split.selectedPages.size).toBe(0);
  });

  it('switches split mode', () => {
    useAppStore.getState().setSplitMode('burst');
    expect(useAppStore.getState().split.mode).toBe('burst');
  });

  it('stores range input as string', () => {
    useAppStore.getState().setRangeInput('1-3, 5');
    expect(useAppStore.getState().split.rangeInput).toBe('1-3, 5');
  });
});

describe('AppStore — toasts', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkspace();
  });

  it('adds and dismisses toasts', () => {
    useAppStore.getState().addToast('Test error', 'error');
    expect(useAppStore.getState().toasts.length).toBe(1);
    expect(useAppStore.getState().toasts[0].type).toBe('error');

    const id = useAppStore.getState().toasts[0].id;
    useAppStore.getState().dismissToast(id);
    expect(useAppStore.getState().toasts.length).toBe(0);
  });
});
