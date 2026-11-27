import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TOOLS } from '@/data/catalog';
import { ToolForm } from './ToolForm';

const GENERIC = TOOLS.filter((tool) => tool.kind === 'generic');

function render(toolId: string): string {
  const tool = GENERIC.find((item) => item.id === toolId);
  if (!tool) throw new Error(`Missing generic tool: ${toolId}`);
  return renderToStaticMarkup(
    <ToolForm
      tool={tool}
      job={{ status: 'idle', progress: 0 }}
      isRunning={false}
      onRun={vi.fn()}
      onReset={vi.fn()}
    />
  );
}

describe('ToolForm catalog smoke test', () => {
  it('covers every generic tool', () => {
    expect(GENERIC).toHaveLength(31);
  });

  it('renders the dropzone, settings, and process button for every tool', () => {
    for (const tool of GENERIC) {
      const markup = render(tool.id);
      expect(markup, `${tool.id}: dropzone missing`).toContain('Drop your files here');
      expect(markup, `${tool.id}: process button missing`).toContain('>Process</button>');
      expect(markup, `${tool.id}: reset button still present`).not.toContain('restart_alt');
      for (const field of tool.fields) {
        expect(markup, `${tool.id}: field ${field.name} missing`).toContain(field.label);
      }
    }
  });

  it('renders live controls rather than disabled placeholders', () => {
    const editMarkup = render('edit');
    expect(editMarkup).toContain('type="color"');
    expect(editMarkup).toContain('type="file"');
    expect(editMarkup).toContain('type="number"');
    expect(editMarkup).toContain('<select');
    expect(editMarkup).not.toContain('disabled=""');

    expect(render('forms')).toContain('<textarea');
  });

  it('renders a progress bar while a job is running', () => {
    const tool = GENERIC.find((item) => item.id === 'rotate')!;
    const markup = renderToStaticMarkup(
      <ToolForm
        tool={tool}
        job={{ status: 'running', progress: 45, phase: 'processing' }}
        isRunning
        onRun={vi.fn()}
        onReset={vi.fn()}
      />
    );
    expect(markup).toContain('width:45%');
    expect(markup).toContain('processing');
  });
});
