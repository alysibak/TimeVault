import { useState, useEffect, useRef } from "react";
import { Bookmark } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SaveToDashboardProps {
    reportName: string;
    reportType: string;
    parameters?: Record<string, unknown>;
}
export const SaveToDashboard = ({ reportName, reportType, parameters }: SaveToDashboardProps) => {
    const { toast } = useToast();
    const [saved, setSaved] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => {
      return () => { if (timerRef.current) clearTimeout(timerRef.current); };
    }, []);

    const save = () => {
      setSaved(true);
      const existing = JSON.parse(sessionStorage.getItem("dashboard_reports") || "[]");
        const newReport = {
            id: String(Date.now()),
            name: reportName,
            type: reportType,
            status: "completed",
            is_saved: true,
            created_at: new Date().toISOString(),
        };
      existing.push(newReport);
      sessionStorage.setItem("dashboard_reports", JSON.stringify(existing));
        toast({
          title: "Saved!",
          description: "Report added to your dashboard.",
        });
      timerRef.current = setTimeout(() => setSaved(false), 2500);
    };

    return (
      <button
        onClick={save}
        disabled={saved}
        className="flex items-center gap-1.5 text-xs font-body font-medium px-4 py-2 rounded-md border border-olive/40 bg-olive/10 hover:bg-olive/20 text-olive hover:text-olive transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        title="Save to Dashboard"
      >
          <Bookmark className={`w-4 h-4 ${saved ? "fill-olive" : ""}`} />
          {saved ? "Saved!" : "Save to Dashboard"}
      </button>
    );
};
