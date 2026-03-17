import { useState } from "react";
import { TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
export const TrendSummary = ({ text }: { text: string }) => {
   const [open, setOpen] = useState(false);

   return (
      <div
        className="insight-bar flex items-start gap-2 mt-3 cursor-pointer hover:bg-gold/10 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <TrendingUp className="w-3.5 h-3.5 text-gold mt-0.5 flex-shrink-0" />
        {open ? (
            <p className="text-xs text-muted-foreground italic flex-1 font-body">{text}</p>
        ) : (
            <span className="text-xs text-muted-foreground italic font-body">Show insight…</span>
        )}
        {open ? <ChevronUp className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5" /> : <ChevronDown className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5" />}
      </div>
   );
};
