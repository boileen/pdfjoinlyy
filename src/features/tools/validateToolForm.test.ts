import { describe, expect, it } from 'vitest';
import { getTool, TOOLS } from '@/data/catalog';
import {
  hasErrors,
  initialValues,
  matchesAccept,
  validateToolForm,
} from './validateToolForm';

const pdf = () => new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });

describe('validateToolForm', () => {
  it('accept tokens support extensions, exact MIME types and wildcards', () => {
    expect(matchesAccept('scan.PDF', '', 'application/pdf,.pdf')).toBe(true);
    expect(matchesAccept('photo.png', 'image/png', 'image/jpeg,image/png')).toBe(true);
    expect(matchesAccept('photo.webp', 'image/webp', 'image/*')).toBe(true);
    expect(matchesAccept('notes.txt', 'text/plain', 'application/pdf,.pdf')).toBe(false);
  });

  it('requires a file unless the tool marks it optional', () => {
    const remove = getTool('remove')!;
    const html = getTool('html')!;

    expect(hasErrors(validateToolForm(remove, [], {}, {}))).toBe(true);
    expect(validateToolForm(html, [], {}, {}).files).toBeUndefined();
  });

  it('enforces single-file tools and accept lists', () => {
    const scan = getTool('scan')!;
    const twoImages = [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
    ];
    expect(validateToolForm(scan, twoImages, {}, {}).files).toMatch(/one file at a time/);

    const wrongType = [pdf()];
    expect(validateToolForm(scan, wrongType, {}, {}).files).toMatch(/Unsupported file/);
  });

  it('validates required fields, number ranges and select choices', () => {
    const compress = getTool('compress')!;
    const values = { quality: 'ultra' };
    expect(validateToolForm(compress, [pdf()], values, {}).fields.quality).toMatch(/valid option/);

    const crop = getTool('crop')!;
    const cropValues = initialValues(crop);
    expect(validateToolForm(crop, [pdf()], { ...cropValues, left: '-5' }, {}).fields.left).toMatch(/at least 0/);
    expect(validateToolForm(crop, [pdf()], { ...cropValues, left: '6000' }, {}).fields.left).toMatch(/at most 5000/);

    const unlock = getTool('unlock')!;
    expect(validateToolForm(unlock, [pdf()], { password: '' }, {}).fields.password).toMatch(/required/);
  });

  it('validates per-field file inputs against their accept list', () => {
    const watermark = getTool('watermark')!;
    const values = initialValues(watermark);
    const badFieldFile = { image: pdf() };

    expect(
      validateToolForm(watermark, [pdf()], values, badFieldFile).fields.image
    ).toMatch(/Expected image\/png,image\/jpeg/);
  });

  it('gives every generic tool valid defaults (blank required fields stay required)', () => {
    for (const tool of TOOLS.filter((item) => item.kind === 'generic')) {
      const errors = validateToolForm(tool, [pdf()], initialValues(tool), {});
      for (const [name, message] of Object.entries(errors.fields)) {
        expect(message, `${tool.id}.${name} has an invalid default`).not.toMatch(
          /valid number|at least|at most|valid option|Expected/
        );
      }
    }
  });
});
