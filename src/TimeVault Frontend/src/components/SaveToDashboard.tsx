import { useState } from "react";
import { Bookmark } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface SaveToDashboardProps {
    reportName: string;
    reportType: string;
    parameters?: Record<string, unknown>;
}
export const SaveToDashboard = ({ reportName, reportType, parameters }: SaveToDashboardProps) => {
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const [saved, setSaved] = useState(false);
    if (!isAuthenticated) return null;

    const save = () => {
      setSaved(true);
      toast({
          title: "Saved!",
          description: "Report added to your dashboard (demo mode)",
      });
    };

    return (
      <button
        onClick={save}
        disabled={saved}
        className="flex items-center gap-1.5 text-xs font-body font-medium px-4 py-2 rounded-md border border-olive/40 bg-olive/10 hover:bg-olive/20 text-olive hover:text-olive transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        title="Save to Dashboard"
      >
          <Bookmark className={`w-4 h-4 ${saved ? "fill-olive" : ""}`} />
          {saved ? "Saved to Dashboard" : "Save to Dashboard"}
      </button>
    );
};
