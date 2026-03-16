import { cn } from "@/lib/utils";

interface WireButtonProps {
  children: React.ReactNode;
  filled?: boolean;
  accent?: boolean;
  className?: string;
  onClick?: () => void;
}

export function WireButton({ children, filled = false, accent = false, className, onClick }: WireButtonProps) {
    return (
        <button
          type="button"
          className={cn(
              "px-4 py-2 text-sm font-body font-medium border rounded-md transition-all inline-flex items-center justify-center gap-1.5",
              filled
                ? "bg-gradient-to-r from-olive to-olive-light text-parchment border-olive hover:shadow-md hover:brightness-110"
                : "bg-card text-foreground border-border hover:bg-secondary hover:shadow-sm",
              accent && !filled && "border-olive text-olive hover:bg-olive/5",
              filled && accent && "bg-gradient-to-r from-olive to-olive-light border-olive text-parchment hover:shadow-md hover:brightness-110",
              className
          )}
          onClick={onClick}
        >
          {children}
        </button>
    );
}
