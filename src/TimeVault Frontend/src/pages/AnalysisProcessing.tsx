import { useNavigate, useSearchParams } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireButton } from "@/components/wireframe";
import { Loader2 } from "lucide-react";

const steps = [
    "Gathering Canadian unit data…",
    "Comparing offence patterns across units…",
    "Identifying groups of similar units…",
];

const AnalysisProcessing = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const method = searchParams.get("method") || "clustering";

  return (
    <PageLayout code="P-08" centered showBackToMenu={false} showHeader={false} showFooter={false}>
        <div className="panel w-full max-w-md text-center py-12 px-8 shadow-lg">
          <Loader2 className="w-10 h-10 text-olive animate-spin mx-auto mb-4" />
          <h2 className="text-lg font-serif font-bold mb-2">Finding Patterns…</h2>
          <p className="text-sm text-muted-foreground font-body mb-4">This usually takes a few seconds</p>

          <div className="w-full h-3 border border-border bg-background rounded-sm mb-4 overflow-hidden">
              <div className="h-full bg-olive/50 w-2/3 rounded-sm" />
          </div>
          <div className="text-left space-y-1.5 mb-6">
            {steps.map((step, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground font-body">
                  <span className={i < 2 ? "text-olive" : ""}>
                      {i < 2 ? "✓" : "○"}
                  </span>
                  {step}
                </div>
            ))}
          </div>

          <WireButton onClick={() => navigate("/advanced")}>Cancel</WireButton>
          <div className="mt-4">
              <button className="text-xs text-olive hover:text-olive-light font-body transition-colors" onClick={() => navigate(`/analysis-results?method=${method}`)}>
               [Demo: Skip to results]
              </button>
          </div>
        </div>
    </PageLayout>
  );
};

export default AnalysisProcessing;
