import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppStore, type PdfFile } from '@/app/store';
import { Icon } from '@/features/ui/Icon';
import { PdfThumbnail } from './PdfThumbnail';
import { formatFileSize } from '@/features/files/validate';

interface FileCardProps {
  item: PdfFile;
  index: number;
  total: number;
}

export function FileCard({ item, index, total }: FileCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const moveFile = useAppStore((s) => s.moveFile);
  const removeFile = useAppStore((s) => s.removeFile);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-lg border bg-surface p-3 ${
        isDragging ? 'z-10 border-primary shadow-lg' : 'border-border'
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none p-1 text-body hover:text-heading active:cursor-grabbing"
        aria-label={`Drag to reorder ${item.name}`}
      >
        <Icon name="drag_indicator" size={20} />
      </button>

      <PdfThumbnail file={item.file} className="h-16 w-12 flex-shrink-0" />

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-heading" title={item.name}>
          {item.name}
        </div>
        <div className="text-code-md mt-0.5 text-body">
          {item.pages} pages · {formatFileSize(item.size)}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => moveFile(item.id, 'up')}
          disabled={index === 0}
          className="rounded p-1.5 text-body hover:bg-surface-low disabled:opacity-30"
          aria-label={`Move ${item.name} up`}
        >
          <Icon name="keyboard_arrow_up" size={18} />
        </button>
        <button
          onClick={() => moveFile(item.id, 'down')}
          disabled={index === total - 1}
          className="rounded p-1.5 text-body hover:bg-surface-low disabled:opacity-30"
          aria-label={`Move ${item.name} down`}
        >
          <Icon name="keyboard_arrow_down" size={18} />
        </button>
        <button
          onClick={() => removeFile(item.id)}
          className="rounded p-1.5 text-error hover:bg-red-50"
          aria-label={`Remove ${item.name}`}
        >
          <Icon name="delete" size={18} />
        </button>
      </div>
    </div>
  );
}
