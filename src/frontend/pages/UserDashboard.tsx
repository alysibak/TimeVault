
import { useEffect, useState } from "react";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInHours } from "date-fns";
import { Scale, GitCompare, Search, Trash2 } from "lucide-react";

interface Report {
   id: string;
   name: string;
   type: string;
   status: string;
   is_saved: boolean;
   created_at: string;
}
interface SavedQuery {
   id: string;
   name: string;
   query_type: string;
   created_at: string;
}
const getTag = (type: string): { label: string; className: string } => {
    const t = type.toLowerCase();
    if (t.includes("comparison") || t.includes("compare")) return { label: "Comparison", className: "bg-navy/10 text-navy" };
    if (t.includes("pattern") || t.includes("cluster") || t.includes("ml") || t.includes("advanced") || t.includes("pca") || t.includes("outlier")) return { label: "ML Analysis", className: "bg-teal/10 text-teal" };
    return { label: "Offence Trends", className: "bg-olive/10 text-olive" };
};

const getReportRoute = (report: Report): string => {
  const name = report.name.toLowerCase();
  if (name.includes("offence trends")) return "/overview";
    if (name.includes("single category")) return "/compare-results?mode=single&cat1=Unit Type";
    if (name.includes("double category")) return "/compare-results?mode=double&cat1=Unit Type&cat2=Rank";
  if (name.includes("k-means")) return "/advanced-results?method=clustering";
  if (name.includes("hierarchical")) return "/advanced-results?method=hierarchical";
    if (name.includes("anomaly")) return "/advanced-results?method=outlier";
  return "/overview";
};

const demoReports: Report[] = [];

const demoQueries: SavedQuery[] = [];

const shortcuts = [
    { label: "Offence Trends", path: "/overview", icon: Scale, desc: "Explore disciplinary patterns across the CEF over time" },
    { label: "Comparison", path: "/compare", icon: GitCompare, desc: "Compare offence rates between unit types, ranks, or periods" },
    { label: "ML Analysis", path: "/advanced", icon: Search, desc: "Run clustering and pattern-detection models on the dataset" },
];

const UserDashboard = () => {
    const navigate = useNavigate();
    const { user, loading: authLoading, signOut } = useAuth();
    const { toast } = useToast();

    const [reports, setReports] = useState<Report[]>([]);
    const [queries, setSavedQueries] = useState<SavedQuery[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!authLoading) {
            const stored = JSON.parse(sessionStorage.getItem("dashboard_reports") || "[]");
            setReports(stored.length > 0 ? stored : demoReports);
            setSavedQueries(demoQueries);
            setLoading(false);
        }
    }, [authLoading]);

    const doSignOut = async () => {
        await signOut();
        toast({ title: "Signed out" });
        navigate("/");
    };

    const removeReport = (id: string) => {
        setReports(prev => prev.map(r => r.id === id ? { ...r, is_saved: false } : r));
        toast({ title: "Removed", description: "Report removed from saved items" });
    };
    const removeQuery = (id: string) => {
        setSavedQueries(prev => prev.filter(q => q.id !== id));
        toast({ title: "Removed", description: "Query removed from dashboard" });
    };

    if (authLoading) return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground font-body">Loading...</p></div>;

    const isNew = (dateStr: string) => differenceInHours(new Date(), new Date(dateStr)) < 24;

    const pinned = reports.filter(r => r.is_saved).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return (
        <PageLayout code="P-17" title="Your Dashboard" subtitle="View your saved reports, recent activity, and quick-access analysis tools." showFooter={false} showBackToMenu={false}>

          <p className="text-sm text-muted-foreground font-body text-center">
            Your dashboard gives you quick access to analysis tools, saved reports, and previous queries so you can pick up where you left off.
          </p>

          <div className="flex justify-center">
            <WireButton filled accent onClick={() => navigate("/guest-menu")} className="gap-2 text-sm py-2.5 px-6">
                Explore Menu
            </WireButton>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {[["Reports", reports.length], ["Saved", pinned.length], ["Queries", queries.length]].map(([label, val]) => (
              <div key={label as string} className="stat-card">
                <p className="text-2xl font-serif font-bold text-olive">{val}</p>
                <p className="text-xs text-muted-foreground font-body">{label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {shortcuts.map((item) => (
              <div
                key={item.path}
                className="panel text-center cursor-pointer hover:border-olive hover:shadow-sm transition-all group"
                onClick={() => navigate(item.path)}
              >
                <div className="w-8 h-8 mx-auto mb-2 rounded-sm bg-olive/10 flex items-center justify-center group-hover:bg-olive/20 transition-colors">
                  <item.icon className="w-4 h-4 text-olive" />
                </div>
                <p className="text-xs font-body font-medium">{item.label}</p>
                <p className="text-[10px] text-muted-foreground font-body mt-1">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-6">
            <WireBox label="RECENT ACTIVITY" dashed={false}>
              {loading ? <p className="text-muted-foreground text-center py-4 font-body">Loading...</p> : reports.length === 0 ? <p className="text-muted-foreground text-center py-4 font-body">No activity yet</p> : (
                <div className="space-y-3">
                  {reports.slice(0, 5).map((r) => {
                    const tag = getTag(r.type);
                    return (
                      <div key={r.id} className="p-3 border border-border rounded-sm hover:border-olive/30 transition-colors cursor-pointer" onClick={() => navigate(getReportRoute(r))}>
                        <div className="flex justify-between items-start mb-1.5">
                          <p className="text-sm font-body font-medium">{r.name}</p>
                            <div className="flex items-center gap-1.5">
                              <span className={`text-[10px] font-body px-1.5 py-0.5 rounded-sm ${tag.className}`}>
                                {tag.label}
                              </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-body px-1.5 py-0.5 rounded-sm ${r.status === "completed" ? "bg-olive/10 text-olive" : "bg-muted text-muted-foreground"}`}>{r.status}</span>
                          <span className="text-xs text-muted-foreground font-body">•</span>
                          <span className="text-xs text-muted-foreground font-body">{format(new Date(r.created_at), "MMM d, yyyy")}</span>
                          {r.is_saved && <span className="text-xs text-gold font-body">★ Saved</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </WireBox>
                <WireBox label="SAVED ITEMS" dashed={false}>
                  {loading ? <p className="text-muted-foreground text-center py-4 font-body">Loading...</p> : pinned.length === 0 && queries.length === 0 ? <p className="text-muted-foreground text-center py-4 font-body">No saved items yet</p> : (
                    <div className="space-y-3">
                      {pinned.slice(0, 3).map((r) => {
                        const tag = getTag(r.type);
                        return (
                          <div key={r.id} className="p-3 border border-gold/30 rounded-sm bg-gold/5 cursor-pointer hover:border-gold/50 transition-colors" onClick={() => navigate(getReportRoute(r))}>
                            <div className="flex justify-between items-start mb-1.5">
                               <p className="text-sm font-body font-medium flex items-center gap-2">
                                 {r.name}
                                 {isNew(r.created_at) && <span className="text-[9px] font-body font-bold px-1.5 py-0.5 rounded-sm bg-destructive/15 text-destructive animate-pulse">NEW</span>}
                               </p>
                                 <div className="flex items-center gap-1.5">
                                   <span className={`text-[10px] font-body px-1.5 py-0.5 rounded-sm ${tag.className}`}>{tag.label}</span>
                                  <button onClick={(e) => { e.stopPropagation(); removeReport(r.id); }} className="p-1 rounded-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Remove">
                                      <Trash2 className="w-3 h-3" />
                                  </button>
                                 </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground font-body">Saved {format(new Date(r.created_at), "MMM d, yyyy")}</span>
                            </div>
                          </div>
                        );
                      })}
                      {queries.slice(0, 3).map((q) => {
                          const tag = getTag(q.query_type);
                          return (
                          <div key={q.id} className="p-3 border border-gold/30 rounded-sm bg-gold/5">
                            <div className="flex justify-between items-start mb-1.5">
                               <p className="text-sm font-body font-medium flex items-center gap-2">
                                   {q.name}
                                   {isNew(q.created_at) && <span className="text-[9px] font-body font-bold px-1.5 py-0.5 rounded-sm bg-destructive/15 text-destructive animate-pulse">NEW</span>}
                               </p>
                               <div className="flex items-center gap-1.5">
                                   <span className={`text-[10px] font-body px-1.5 py-0.5 rounded-sm ${tag.className}`}>{tag.label}</span>
                                    <button onClick={() => removeQuery(q.id)} className="p-1 rounded-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Remove">
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                               </div>
                            </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground font-body">Saved {format(new Date(q.created_at), "MMM d, yyyy")}</span>
                              </div>
                          </div>
                          );
                      })}
                    </div>
                  )}
                </WireBox>
          </div>

            <div className="flex justify-center">
              <WireButton onClick={() => navigate("/")}>Back to Sign In</WireButton>
            </div>
        </PageLayout>
    );
};

export default UserDashboard;
