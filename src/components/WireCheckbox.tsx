import { cn } from "@/lib/utils";

export function WireCheckbox({ label, checked = false, onChange }: { label: string; checked?: boolean; onChange?: () => void }) {
    return (
      <div className="flex items-center gap-2 cursor-pointer" onClick={onChange}>
          <div className={cn("w-4 h-4 border rounded-sm flex items-center justify-center transition-colors", checked ? "bg-olive border-olive" : "border-border hover:border-olive/40")}>
            {checked && <span className="text-parchment text-xs">✓</span>}
          </div>
          <span className="text-sm font-body">{label}</span>
      </div>
    );
}
