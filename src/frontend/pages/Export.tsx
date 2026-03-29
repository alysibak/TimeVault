import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton, WirePageCode } from "@/components/wireframe";
import { useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";
import { FileText, Image, Download, BookOpen, Check, ArrowLeft } from "lucide-react";
import { jsPDF } from "jspdf";
import { getExportPayload, type ExportPayload } from "@/lib/exportStore";
import logo from "@/assets/timevault-logo.png";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";

const isMLSource = (source: string) =>
  source === "decision_tree" || source === "logistic_regression" || source === "naive_bayes";

function downloadPNG(imageData: string) {
  const link = document.createElement("a");
  link.href = imageData;
  link.download = "timevault-export.png";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function downloadPDF(data: ExportPayload) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const margin = 20;
  const cw = pw - margin * 2;
  let y = margin;

  const checkPage = (needed: number) => {
      if (y + needed > ph - margin) {
        doc.addPage();
        y = margin;
      }
  };

  // header
  doc.setTextColor(139, 125, 60);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("T I M E V A U L T", margin, y);
  y += 6;
  doc.setDrawColor(212, 201, 138);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pw - margin, y);
  y += 12;

  // title
  doc.setTextColor(26, 26, 26);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  const titleLines = doc.splitTextToSize(data.title, cw);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 8 + 2;

  if (data.subtitle) {
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(data.subtitle, margin, y);
    y += 7;
  }

  doc.setTextColor(150, 150, 150);
  doc.setFontSize(8);
  const ts = new Date();
  doc.text(
    `Generated: ${ts.toLocaleDateString("en-CA")} ${ts.toLocaleTimeString("en-CA", {hour: "2-digit", minute: "2-digit"})}`,
    margin, y
  );
  y += 12;

  // visualization image if we have one
  if (data.imageData) {
    try {
        const imgProps = doc.getImageProperties(data.imageData);
        const imgW = cw;
        const imgH = (imgProps.height / imgProps.width) * imgW;
        const clampedH = Math.min(imgH, ph - margin * 2 - 20);
        checkPage(clampedH + 10);
        doc.addImage(data.imageData, "PNG", margin, y, imgW, clampedH);
        y += clampedH + 10;
    } catch(e) {
      console.warn("Failed to embed image in PDF:", e);
    }
  }

  // key insights
  checkPage(20);
  doc.setTextColor(107, 124, 58);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("KEY INSIGHTS", margin, y);
  y += 8;

  doc.setTextColor(51, 51, 51);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");

  data.insights.forEach((insight, i) => {
    const lines = doc.splitTextToSize(`${i+1}.  ${insight}`, cw - 5);
    checkPage(lines.length * 5 + 4);
    doc.text(lines, margin, y);
    y += lines.length * 5 + 4;
  });

  // model performance (ML pages only)
  if (data.modelPerformance) {
    y += 8;
    checkPage(40);

    doc.setTextColor(139, 125, 60);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("MODEL PERFORMANCE", margin, y);
    y += 10;

    data.modelPerformance.forEach((m) => {
      checkPage(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(51, 51, 51);
      doc.setFontSize(10);
      const labelText = `${m.label}:  `;
      doc.text(labelText, margin, y);
      const lw = doc.getTextWidth(labelText);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(107, 124, 58);
      doc.text(m.value, margin + lw, y);
      y += 7;
    });
  }

  // footer
  y += 12;
  checkPage(10);
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pw - margin, y);
  y += 6;
  doc.setTextColor(180, 180, 180);
  doc.setFontSize(8);
  doc.text("TimeVault - CEF Courts Martial Analysis Platform", margin, y);

  doc.save("timevault-export.pdf");
}


function Export() {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const isAdmin = location.pathname === "/admin-export";
    const source = searchParams.get("from") || "";

    const exportData = getExportPayload();
    const mlPage = isMLSource(source);
    const hasData = !!exportData;
    const hasImage = !!exportData?.imageData;

    const handleDownloadPNG = () => {
      if (!exportData?.imageData) return;
      downloadPNG(exportData.imageData);
    };

    const handleDownloadPDF = () => {
        if (!exportData) return;
        downloadPDF(exportData);
    };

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
                            { icon: Image, label: "Save as PNG", desc: "Chart image only. Best for presentations and quick sharing.", gradient: "from-olive to-teal" },
                            { icon: FileText, label: "Save as PDF", desc: "Formatted report with charts and logs. Best for auditing.", gradient: "from-navy to-slate-blue" },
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

    const pngIncludes = ["Visualization captured at high resolution"];

    const pdfIncludes = [
      "Visualization embedded in the report",
      "Key insights and pattern findings from the analysis",
    ];
    if (mlPage) {
      pdfIncludes.push("Model performance metrics (precision, recall, accuracy / AUC)");
    }
    pdfIncludes.push("Export timestamp for reproducibility");

    return (
      <PageLayout code="P-10" title="Export Data" subtitle="Download your analysis results as a PNG image or a detailed PDF report" maxWidth="max-w-2xl">
        <div className="flex items-center gap-4 mb-2">
          <Link
            to="/user-manual#um-how-to"
              className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
              View in User Manual
          </Link>
        </div>
        <p className="text-sm text-muted-foreground font-body leading-relaxed mb-6">
          Choose how you'd like to save your results. PNG downloads the visualization as an image. PDF generates a formatted report including the visualization, key insights{mlPage ? ", model performance metrics," : ""} and analysis details.
        </p>

            {!hasData && (
                <WireBox dashed={false} accent="gold" className="mb-4">
                    <p className="text-sm text-muted-foreground font-body">
                        Navigate here from an analysis or results page to export your findings. Use the "Export Results" button on any results page.
                    </p>
                </WireBox>
            )}

        <WireBox dashed={false} label="EXPORT FORMAT" accent="olive">
            <div className="grid grid-cols-2 gap-4">
              <div className="panel text-center relative overflow-hidden hover:shadow-lg hover:-translate-y-1 hover:border-olive/40 transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-olive to-teal" />
                    <div className="w-12 h-12 mx-auto mb-3 mt-1 rounded-lg bg-gradient-to-br from-olive to-teal flex items-center justify-center shadow-sm">
                      <Image className="w-5 h-5 text-parchment" />
                    </div>
                    <p className="font-serif font-medium text-sm">Save as PNG</p>
                     <p className="text-xs text-muted-foreground mt-1 mb-4 font-body">
                        Downloads the visualization as a high-resolution image.
                    </p>
                    <WireButton filled accent className="w-full" onClick={handleDownloadPNG} disabled={!hasImage}>
                        <Download className="w-3.5 h-3.5" /> Download PNG
                    </WireButton>
                </div>

                <div className="panel text-center relative overflow-hidden hover:shadow-lg hover:-translate-y-1 hover:border-olive/40 transition-all duration-200">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-navy to-slate-blue" />
                    <div className="w-12 h-12 mx-auto mb-3 mt-1 rounded-lg bg-gradient-to-br from-navy to-slate-blue flex items-center justify-center shadow-sm">
                        <FileText className="w-5 h-5 text-parchment" />
                    </div>
                    <p className="font-serif font-medium text-sm">Save as PDF</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4 font-body">
                        Formatted report with the visualization, key insights{mlPage ? ", and model performance metrics" : ""}. Best for sharing or research.
                    </p>
                    <WireButton filled accent className="w-full" onClick={handleDownloadPDF} disabled={!hasData}>
                      <Download className="w-3.5 h-3.5" /> Download PDF
                    </WireButton>
                </div>
            </div>
        </WireBox>

          <WireBox dashed={false} label="WHAT'S INCLUDED" accent="gold">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-body font-semibold uppercase tracking-wide text-olive mb-3">PNG Export</p>
                    <ul className="text-sm text-muted-foreground space-y-2 font-body">
                        {pngIncludes.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                                <Check className="w-3.5 h-3.5 text-olive mt-0.5 flex-shrink-0" />
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                <div>
                    <p className="text-xs font-body font-semibold uppercase tracking-wide text-navy mb-3">PDF Export</p>
                    <ul className="text-sm text-muted-foreground space-y-2 font-body">
                      {pdfIncludes.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-navy mt-0.5 flex-shrink-0" />
                            <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                </div>
            </div>
          </WireBox>
          <div className="flex justify-center mt-6">
            <WireButton onClick={() => navigate(-1)} className="gap-2 text-sm py-2 px-4">
              <ArrowLeft className="w-4 h-4" /> Back
            </WireButton>
          </div>
        <HelpFloatMenu manualSectionId="um-how-to" />
      </PageLayout>
    );
}

export default Export;
