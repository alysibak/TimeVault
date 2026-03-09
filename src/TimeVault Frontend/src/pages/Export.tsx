import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { useNavigate } from "react-router-dom";
import { FileText, Table, Download } from "lucide-react";

function Export() {
    const navigate = useNavigate();
    return (
      <PageLayout code="P-10" title="Export Data" subtitle="Download your filtered Canadian analysis results as CSV or PDF for external use" maxWidth="max-w-2xl">
        <WireBox dashed={false} label="EXPORT FORMAT" accent="olive">
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Table, label: "CSV Format", desc: "Spreadsheet-compatible. Best for Excel, R, or Python.", gradient: "from-olive to-teal" },
                { icon: FileText, label: "PDF Report", desc: "Formatted report with charts. Best for sharing.", gradient: "from-navy to-slate-blue" },
              ].map((opt) => (
                <div key={opt.label} className="panel text-center relative overflow-hidden hover:shadow-md transition-all">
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
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-olive mt-1.5 flex-shrink-0" /> Filtered Canadian dataset with applied parameters</li>
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-navy mt-1.5 flex-shrink-0" /> Canadian data source citations (Statistics Canada) and methodology notes</li>
              <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 flex-shrink-0" /> Export timestamp and Run ID for reproducibility</li>
          </ul>
        </WireBox>
      </PageLayout>
    );
}

export default Export;
