import { WireBox, WireButton, WirePageCode } from "@/components/wireframe";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/timevault-logo.png";

const AdminDashboard = () => {
    const navigate = useNavigate();
    return (
        <div className="min-h-screen bg-background p-6">
            <WirePageCode code="P-19" />
            <header className="nav-bar rounded-sm px-5 py-3 flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => navigate("/admin-dashboard")}>
                      <img src={logo} alt="TimeVault logo" className="w-7 h-7" />
                      <span className="font-serif font-bold text-sm text-gold tracking-widest">TIMEVAULT</span>
                  </span>
                  <span className="text-xs text-gold px-2 py-0.5 border border-gold/40 rounded-sm font-body">ADMIN</span>
                </div>
            </header>

            <p className="text-sm text-muted-foreground font-body mb-6">
             Monitor data pipeline health, system status, and data freshness to ensure the CEF disciplinary records are up to date  and accessible.
              </p>

            <div className="grid grid-cols-2 gap-6">
                <WireBox dashed={false} className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-serif font-bold text-sm">Pipeline Status</h2>
                        <span className="text-xs px-3 py-1 border border-olive bg-olive/10 text-olive rounded-sm font-body font-semibold">SUCCESS</span>
                    </div>
                    <div className="space-y-2 text-sm font-body">
                        <div className="flex justify-between"><span className="text-muted-foreground">Last Run</span><span className="font-mono">2026-01-15 03:45 UTC</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Records</span><span className="font-mono">1,247,893</span></div>
                    </div>
                    <div className="flex gap-3 mt-4">
                        <WireButton className="flex-1 text-xs" onClick={() => navigate("/admin-metadata")}>Metadata</WireButton>
                        <WireButton className="flex-1 text-xs" onClick={() => navigate("/admin-logs")}>Logs</WireButton>
                    </div>
                </WireBox>

                <WireBox dashed={false} className="p-6">
                    <h2 className="font-serif font-bold text-sm mb-4">System Health</h2>
                    <div className="space-y-2">
                        {[["Database", "Online", "text-olive"], ["API Gateway", "Online", "text-olive"], ["ML Pipeline", "Online", "text-olive"], ["Validator", "Degraded", "text-gold"]].map(([name, status, color]) => (
                            <div key={name as string} className="flex items-center justify-between text-sm font-body">
                                <span>{name}</span>
                                <span className={`text-xs ${color} font-semibold`}>● {status}</span>
                            </div>
                        ))}
                    </div>
                </WireBox>

                <WireBox dashed={false} className="p-6">
                    <h2 className="font-serif font-bold text-sm mb-4">Quick Actions</h2>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="text-center">
                            <WireButton className="text-xs py-3 w-full">Trigger Pipeline</WireButton>
                            <p className="text-[10px] text-muted-foreground font-body mt-1">
                             Re-run the data ingestion pipeline
                            </p>
                        </div>
                        <div className="text-center">
                            <WireButton className="text-xs py-3 w-full" onClick={() => navigate("/admin-export")}>Export Logs</WireButton>
                            <p className="text-[10px] text-muted-foreground font-body mt-1">
                              Download system and pipeline  logs
                             </p>
                        </div>
                        <div className="text-center">
                            <WireButton className="text-xs py-3 w-full">Architecture</WireButton>
                            <p className="text-[10px] text-muted-foreground font-body mt-1">
                               View system architecture diagram
                              </p>
                        </div>
                        <div className="text-center">
                            <WireButton className="text-xs py-3 w-full" onClick={() => navigate("/admin-logs")}>View Logs</WireButton>
                            <p className="text-[10px] text-muted-foreground font-body mt-1">
                             Browse recent pipeline run logs
                               </p>
                        </div>
                    </div>
                </WireBox>
            </div>

            <div className="mt-6 flex justify-center">
                <WireButton onClick={() => navigate("/")}>Back to Sign In</WireButton>
            </div>
        </div>
    );
};

export default AdminDashboard;
