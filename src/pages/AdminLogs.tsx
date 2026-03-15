import { WireBox, WireButton, WirePageCode } from "@/components/wireframe";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/timevault-logo.png";

const AdminLogs = () => {
  const navigate = useNavigate();
  const logs = [
    { time: "03:45:22", stage: "Ingestion", status: "OK", message: "Loaded 1,247,893 records from Service + Courts Martial data sources" },
    { time: "03:45:45", stage: "Validation", status: "OK", message: "Schema validation passed" },
    { time: "03:46:12", stage: "Transform", status: "WARN", message: "12 records skipped (null unit_id)" },
    { time: "03:47:01", stage: "Quality", status: "ERROR", message: "Confidence threshold check failed on offence category mapping" },
    { time: "03:47:15", stage: "Quality", status: "OK", message: "Retry successful after adjustment" },
    { time: "03:48:33", stage: "Load", status: "OK", message: "Committed to database" },
    { time: "03:49:54", stage: "Index", status: "OK", message: "Search indices updated" },
  ];

    return (
        <div className="min-h-screen bg-background p-6">
            <WirePageCode code="P-20" />
            <header className="nav-bar rounded-sm px-5 py-3 flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <span className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => navigate("/admin-dashboard")}>
                      <img src={logo} alt="TimeVault logo" className="w-7 h-7" />
                      <span className="font-serif font-bold text-sm text-gold tracking-widest">TIMEVAULT</span>
                    </span>
                    <span className="text-xs text-gold px-2 py-0.5 border border-gold/40 rounded-sm font-body">ADMIN</span>
                    <span className="text-xs text-parchment/60 font-mono">RUN-2024-0115-0345</span>
                </div>
            </header>

            <div className="flex items-center gap-3 mb-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer font-body">
                    <input type="checkbox" className="w-4 h-4 border border-border rounded-sm accent-olive" />
                    <span>Show errors only</span>
                </label>
            </div>

            <WireBox dashed={false} className="p-0 overflow-hidden">
                <div className="grid grid-cols-12 gap-2 p-3 bg-olive/10 text-xs font-body font-semibold uppercase tracking-wide text-olive border-b border-border">
                    <div className="col-span-2">Time</div>
                    <div className="col-span-2">Stage</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-6">Message</div>
                </div>
                {logs.map((log, index) => (
                    <div
                        key={index}
                        className={`grid grid-cols-12 gap-2 p-3 text-xs font-body border-b border-border/50 last:border-b-0 ${
                          index % 2 === 0 ? 'bg-card' : 'bg-parchment-dark/30'
                        }`}
                    >
                        <div className="col-span-2 font-mono">{log.time}</div>
                        <div className="col-span-2">{log.stage}</div>
                        <div className={`col-span-2 font-semibold ${
                            log.status === 'ERROR' ? 'text-rust' :
                            log.status === 'WARN' ? 'text-gold' :
                            'text-olive'
                        }`}>
                            {log.status}
                        </div>
                        <div className="col-span-6 text-muted-foreground">{log.message}</div>
                    </div>
                ))}
            </WireBox>

            <p className="text-xs text-muted-foreground mt-4 text-center font-body">
                Showing 7 of 7 log entries
            </p>

            <div className="flex justify-center pt-2">
              <WireButton onClick={() => navigate("/admin-dashboard")}>Back to Admin Dashboard</WireButton>
            </div>
        </div>
    );
};

export default AdminLogs;
