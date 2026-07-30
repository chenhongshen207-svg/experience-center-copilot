"use client";

interface Props {
  prompts: { id: string; label: string; icon: string }[];
  onSelect: (prompt: string) => void;
}

export default function QuickPrompts({ prompts, onSelect }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {prompts.map((p) => (
        <button
          key={p.id}
          onClick={() => onSelect(p.label)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50/50 transition-colors shadow-sm"
        >
          <span className="text-base">{p.icon}</span>
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}
