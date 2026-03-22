import { useNavigate, useSearchParams } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireButton } from "@/components/wireframe";
import { Loader2 } from "lucide-react";

const methodLabels: Record<string, string> = {
  decision_tree: "Decision Tree",
   logistic_regression: "Logistic Regression",
    naive_bayes: "Naive Bayes",
};

const methodSteps: Record<string, string[]> = {
  decision_tree: [
      "Loading CEF enlistment and courts martial records…",
    "Encoding demographic features and labelling outcomes…",
       "Building decision tree splits to separate  groups…",
    ],
    logistic_regression: [
    "Loading CEF enlistment and courts martial records…",
        "Encoding features and splitting into train/test sets…",
      "Fitting logistic regression and computing coefficients…",
   ],
   naive_bayes: [
        "Loading courts martial records and offence labels…",
     "Building probability tables for each feature value…",
      "Classifying offence types and generating confusion matrix…",
    ],
};

const defaultSteps = [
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
          <h2 className="text-lg font-serif font-bold mb-2">
            Running {methodLabels[method] || "Analysis"}…
          </h2>
          <p className="text-sm text-muted-foreground font-body mb-4">
              Loading the dataset, encoding features, splitting into train/test sets,  and training the model.
            </p>

          <div className="w-full h-3 border border-border bg-background rounded-sm mb-4 overflow-hidden">
              <div className="h-full bg-olive/50 w-2/3 rounded-sm" />
          </div>
          <div className="text-left space-y-1.5 mb-6">
            {(methodSteps[method] || defaultSteps).map((step, i) => (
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
