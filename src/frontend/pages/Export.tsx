import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton, WirePageCode } from "@/components/wireframe";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { FileText, Table, Download, BookOpen } from "lucide-react";
import logo from "@/assets/timevault-logo.png";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";

function Export() {
    const navigate = useNavigate();
    const location = useLocation();
    const isAdmin = location.pathname === "/admin-export";

    if (isAdmin) {
        return (
            <div className="min-h-screen bg-background p-6">
                <WirePageCode code="P-21" />
                <header className="nav-bar rounded-sm px-5 py-3 flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <span className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => navigate("/admin-dashboard")}>
                            <img src={logo} alt="TimeVault logo" className="w-7 h-7" />
                            <span className="font-serif font-bold text-sm text-gold tracking-widest">TIMEVAULT</span>
                        </span>
                        <span className="text-xs text-gold px-2 py-0.5 border border-gold/40 rounded-sm font-body">ADMIN</span>
                    </div>
                </header>

                <div className="container mx-auto max-w-2xl space-y-6">
                  <div className="text-center space-y-2 pb-2">
                      <h1 className="text-xl font-serif font-bold text-foreground">Export Logs</h1>
                      <p className="text-sm text-muted-foreground font-body">Download pipeline execution logs as CSV or PDF for auditing and review</p>
                      <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent mx-auto" />
                  </div>

                  <WireBox dashed={false} label="EXPORT FORMAT" accent="olive">
                      <div className="grid grid-cols-2 gap-4">
                        {[
                            { icon: Table, label: "CSV Format", desc: "Spreadsheet-compatible. Best for Excel, R, or Python.", gradient: "from-olive to-teal" },
                            { icon: FileText, label: "PDF Report", desc: "Formatted report with charts. Best for sharing.", gradient: "from-navy to-slate-blue" },
                        ].map((opt) => (
                            <div key={opt.label} className="panel text-center relative overflow-hidden hover:shadow-lg hover:-translate-y-1 hover:border-olive/40 transition-all duration-200">
                                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${opt.gradient}`} />
                                <div className={`w-12 h-12 mx-auto mb-3 mt-1 rounded-lg bg-gradient-to-br ${opt.gradient} flex items-center justify-center shadow-sm`}>
                                    <opt.icon className="w-5 h-5 text-parchment" />
                                </div>
                                <p className="font-serif font-medium text-sm">{opt.label}</p>
                                <p className="text-xs text-muted-foreground mt-1 mb-4 font-body">{opt.desc}</p>
                                <WireButton filled accent className="w-full" onClick={() => navigate("/under-development")}>
                                    <Download className="w-3.5 h-3.5" /> Download
                                </WireButton>
                            </div>
                        ))}
                      </div>
                  </WireBox>

                  <WireBox dashed={false} label="INCLUDED IN EXPORT" accent="gold">
                    <ul className="text-sm text-muted-foreground space-y-2 font-body">
                        <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-olive mt-1.5 flex-shrink-0" /> Full pipeline execution logs with timestamps, stages, and status codes</li>
                        <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-navy mt-1.5 flex-shrink-0" /> Error and warning details including skipped records and validation failures</li>
                        <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 flex-shrink-0" /> Export timestamp and Run ID for auditing and reproducibility</li>
                    </ul>
                  </WireBox>

                    <div className="flex justify-center pt-2">
                        <WireButton onClick={() => navigate("/admin-dashboard")}>Back to Admin Dashboard</WireButton>
                    </div>
                </div>
            </div>
        );
    }

    return (
      <PageLayout code="P-10" title="Export Data" subtitle="Download your filtered Canadian analysis results as CSV or PDF for external use" maxWidth="max-w-2xl">
        <Link
          to="/user-manual#um-how-to"
            className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
        >
          <BookOpen className="w-3.5 h-3.5" />
            View in User Manual
        </Link>
        <p className="text-sm text-muted-foreground font-body leading-relaxed mb-6">
          Exports contain aggregate analysis results - summary statistics, model outputs, and pattern findings - not individual soldier records.  Data is derived from the machine learning models and filtered queries you have run during this session.
        </p>

        <WireBox dashed={false} label="EXPORT FORMAT" accent="olive">
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Table, label: "CSV Format", desc: "Tabular data with model coefficients, feature importance scores, and summary statistics. Suitable for further analysis in Excel, R, or Python.", gradient: "from-olive to-teal" },
                 { icon: FileText, label: "PDF Report", desc: "Formatted report with visualizations, key findings, and model performance metrics. Suitable for sharing with collaborators or including in research.", gradient: "from-navy to-slate-blue" },
              ].map((opt) => (
                <div key={opt.label} className="panel text-center relative overflow-hidden hover:shadow-lg hover:-translate-y-1 hover:border-olive/40 transition-all duration-200">
                    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${opt.gradient}`} />
                    <div className={`w-12 h-12 mx-auto mb-3 mt-1 rounded-lg bg-gradient-to-br ${opt.gradient} flex items-center justify-center shadow-sm`}>
                      <opt.icon className="w-5 h-5 text-parchment" />
                    </div>
                    <p className="font-serif font-medium text-sm">{opt.label}</p>
                     <p className="text-xs text-muted-foreground mt-1 mb-4 font-body">{opt.desc}</p>
                    <WireButton filled accent className="w-full" onClick={() => navigate("/under-development")}>
                        <Download className="w-3.5 h-3.5" /> Download
                    </WireButton>
                </div>
              ))}
            </div>
        </WireBox>

        <WireBox dashed={false} label="INCLUDED IN EXPORT" accent="gold">
          <ul className="text-sm text-muted-foreground space-y-2 font-body">
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-olive mt-1.5 flex-shrink-0" /> Aggregate analysis results with your selected features and filter parameters</li>
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-navy mt-1.5 flex-shrink-0" /> Data source citations and methodology notes describing the models used</li>
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 flex-shrink-0" /> Export timestamp and Run ID for reproducibility</li>
          </ul>
        </WireBox>
        <HelpFloatMenu manualSectionId="um-how-to" />
      </PageLayout>
    );
}

export default Export;
