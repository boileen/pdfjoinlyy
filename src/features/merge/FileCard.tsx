import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppStore, type PdfFile } from '@/app/store';
import { Icon } from '@/features/ui/Icon';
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
      className={`file-item flex items-center gap-3 rounded-xl border border-slate-100 bg-surface p-3 shadow-sm transition-all hover:shadow-md ${
        isDragging ? 'z-10 border-primary ring-2 ring-primary/20 shadow-lg' : ''
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab p-1 text-outline hover:text-heading active:cursor-grabbing"
        title="Drag to reorder"
        aria-label={`Drag to reorder ${item.name}`}
      >
        <Icon name="drag_indicator" size={20} />
      </div>

      {/* Simulated Document Sheetlet */}
      <div className="relative flex h-13 w-10 shrink-0 flex-col justify-between overflow-hidden rounded-md bg-surface-container-high p-1 shadow-inner">
        <div className="flex h-2 w-4 items-center justify-center rounded-[2px] bg-primary-container">
          <span className="text-[6px] font-bold tracking-tighter text-on-primary">PDF</span>
        </div>
        <div className="my-auto space-y-0.5">
          <div className="h-0.5 w-full rounded-full bg-outline-variant" />
          <div className="h-0.5 w-4/5 rounded-full bg-outline-variant" />
          <div className="h-0.5 w-3/5 rounded-full bg-outline-variant" />
        </div>
        <div className="text-right font-mono text-[7px] font-semibold text-outline">
          {index + 1}
        </div>
      </div>

      {/* File Details */}
      <div className="min-w-0 flex-1 pr-1">
        <div className="truncate text-body-sm font-semibold text-heading" title={item.name}>
          {item.name}
        </div>
        <div className="mt-0.5">
          <span className="inline-block rounded-md bg-surface-low px-2 py-0.5 font-mono text-code-sm text-body">
            {item.pages} page{item.pages !== 1 ? 's' : ''} · {formatFileSize(item.size)}
          </span>
        </div>
      </div>

      {/* Reorder & Action Controls */}
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          onClick={() => moveFile(item.id, 'up')}
          disabled={index === 0}
          className="rounded-md p-1 text-outline transition-colors hover:bg-surface-container hover:text-heading disabled:opacity-20"
          title="Move Up"
          aria-label={`Move ${item.name} up`}
        >
          <Icon name="keyboard_arrow_up" size={18} />
        </button>
        <button
          onClick={() => moveFile(item.id, 'down')}
          disabled={index === total - 1}
          className="rounded-md p-1 text-outline transition-colors hover:bg-surface-container hover:text-heading disabled:opacity-20"
          title="Move Down"
          aria-label={`Move ${item.name} down`}
        >
          <Icon name="keyboard_arrow_down" size={18} />
        </button>
        <button
          onClick={() => removeFile(item.id)}
          className="ml-0.5 rounded-md p-1 text-outline transition-colors hover:bg-red-50 hover:text-error"
          title="Remove"
          aria-label={`Remove ${item.name}`}
        >
          <Icon name="delete" size={18} />
        </button>
      </div>
    </div>
  );
}
