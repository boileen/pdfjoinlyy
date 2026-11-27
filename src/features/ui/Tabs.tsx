interface TabsProps {
  active: string;
  items: { id: string; label: string }[];
  onChange: (id: string) => void;
}

export function Tabs({ active, items, onChange }: TabsProps) {
  return (
    <div className="flex gap-1 border-b border-border pb-2">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onChange(item.id)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
            active === item.id
              ? 'border-primary text-primary'
              : 'border-transparent text-body hover:text-heading'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
