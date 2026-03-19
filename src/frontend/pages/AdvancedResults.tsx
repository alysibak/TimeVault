import { useSearchParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { ChevronDown, ChevronUp, ArrowLeft, Maximize2, X, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import lrResults from "@/data/logistic_regression_results.json";

const ExpandableViz = ({ label, filterLabel, children }: {
  label: string; filterLabel?: string; children: React.ReactNode
}) => {
  const [expanded, setExpanded] = useState(false);

  if (expanded) {
    return (
      <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm overflow-auto p-8 md:p-12">
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex flex-col">
                <span className="text-lg font-serif font-bold text-foreground">{label}</span>
                {filterLabel && <span className="text-xs font-body text-muted-foreground mt-0.5 normal-case tracking-normal">{filterLabel}</span>}
              </div>
              <button onClick={() => setExpanded(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-body border border-border rounded-md hover:bg-secondary transition-colors">
                <X className="w-4 h-4" /> Close
              </button>
            </div>
            {children}
        </div>
      </div>
    );
  }

  return (
    <WireBox dashed={false} label={label}>
        {filterLabel && <p className="text-[10px] font-body text-muted-foreground -mt-2 mb-3 normal-case tracking-normal">{filterLabel}</p>}
        <div className="relative">
          <button onClick={() => setExpanded(true)}
            className="absolute top-0 right-0 p-1.5 text-muted-foreground hover:text-foreground transition-colors"
            title="Expand fullscreen">
            <Maximize2 className="w-4 h-4" />
          </button>
          {children}
        </div>
    </WireBox>
  );
};

const methodInfo: Record<string, { label: string; subtitle: string; technical: string }> = {
  decision_tree: { label: "Decision Tree", subtitle: "Predicting Court Martial", technical: "Decision Tree Classification" },
  logistic_regression: { label: "Logistic Regression", subtitle: "Ranking Feature Importance", technical: "Logistic Regression" },
  naive_bayes: { label: "Naive Bayes", subtitle: "Predicting Offence Type", technical: "Naive Bayes Classification" },
};

const treeLines = [
  "Rank <= Private?",
  "├── Yes: Court martial rate = 2.8%",
  "│   ├── Enlistment Year <= 1915?",
  "│   │   ├── Yes: Court martial rate = 4.1%",
  "│   │   │   ├── Occupation = Agriculture?",
  "│   │   │   │   ├── Yes: Court martial rate = 5.2%",
  "│   │   │   │   └── No: Court martial rate = 3.4%",
  "│   │   └── No: Court martial rate = 1.9%",
  "│   │       ├── Birthplace = Ontario?",
  "│   │       │   ├── Yes: Court martial rate = 2.3%",
  "│   │       │   └── No: Court martial rate = 1.6%",
  "│   └── Marital Status = Single?",
  "│       ├── Yes: Court martial rate = 3.1%",
  "│       └── No: Court martial rate = 2.2%",
  "└── No: Court martial rate = 0.4%",
  "    ├── Rank = Corporal or Sergeant?",
  "    │   ├── Yes: Court martial rate = 0.7%",
  "    │   └── No: Court martial rate = 0.2%",
  "    └── Occupation = Military & Government?",
  "        ├── Yes: Court martial rate = 0.5%",
  "        └── No: Court martial rate = 0.1%",
];

const treeFindings = [
  "Rank is the strongest predictor of court martial. Privates have a significantly higher court martial rate (2.8%) compared to all other ranks (0.4%).",
  "Among Privates, enlistment year is the next most important factor. Early enlisters (1914-1915) had higher rates than later enlisters.",
  "Occupation plays a role within early-enlisting Privates. Agriculture workers had the highest rate at 5.2%.",
  "Marital status shows that single Privates were more likely to be court-martialled than married ones.",
  "Officers and senior NCOs rarely appear in court martial records regardless of other demographic factors.",
];

const allLrCoefficients = lrResults.coefficients;

const fmtCoeff = (v: number) => (v > 0 ? "+" : "") + v.toFixed(4);

const allAvailableFeatures = [
  "Rank", "Birthplace", "Occupation", "Marital Status", "Enlistment Year", "Birth Year"
];

function coeffBelongsToFeature(coeffName: string, feature: string): boolean {
  if (coeffName === feature) return true;
  return coeffName.startsWith(feature + ": ");
}

function filterCoefficients(coeffs: typeof allLrCoefficients, features: string[]) {
  return coeffs.filter(c => features.some(f => coeffBelongsToFeature(c.feature, f)));
}

function buildRegressionFindings(
  filteredCoeffs: typeof allLrCoefficients,
  displayFeatures: string[],
  excluded: string[]
) {
  const sorted = [...filteredCoeffs].sort((a,b) => Math.abs(b.value) - Math.abs(a.value));
  const findings: string[] = [];
  const {metrics, model_details} = lrResults;

  if (excluded.length > 0) {
    findings.push(`Analysis used ${displayFeatures.length} of ${allAvailableFeatures.length} available features: ${displayFeatures.join(", ")}. Excluded: ${excluded.join(", ")}.`);
  }

  const strongest = sorted[0];
  const second = sorted[1];
  if (sorted.length >= 3) {
    const third = sorted[2];
    findings.push(`The strongest predictor is ${strongest.feature} with a coefficient of ${fmtCoeff(strongest.value)}, followed by ${second.feature} (${fmtCoeff(second.value)}) and ${third.feature} (${fmtCoeff(third.value)}).`);
  } else if (sorted.length === 2) {
    findings.push(`The strongest predictor is ${strongest.feature} (${fmtCoeff(strongest.value)}), followed by ${second.feature} (${fmtCoeff(second.value)}).`);
  } else if (sorted.length === 1) {
    findings.push(`The only feature column is ${strongest.feature} with a coefficient of ${fmtCoeff(strongest.value)}.`);
  }

  const positives = sorted.filter(c => c.value > 0);
  const negatives = sorted.filter(c => c.value < 0);
  if (positives.length > 0) {
    const topPos = positives.slice(0,3);
    findings.push(`${positives.length} feature${positives.length > 1 ? "s" : ""} increase${positives.length === 1 ? "s" : ""} court martial likelihood. Top: ${topPos.map(c => `${c.feature} (${fmtCoeff(c.value)})`).join(", ")}.`);
  }
  if (negatives.length > 0) {
    const topNeg = negatives.slice(0,3);
    findings.push(`${negatives.length} feature${negatives.length > 1 ? "s" : ""} decrease${negatives.length === 1 ? "s" : ""} court martial likelihood. Top: ${topNeg.map(c => `${c.feature} (${fmtCoeff(c.value)})`).join(", ")}.`);
  }

  findings.push(`Model accuracy is ${(metrics.accuracy*100).toFixed(1)}% with precision ${(metrics.precision*100).toFixed(1)}%, recall ${(metrics.recall*100).toFixed(1)}%, and AUC ${metrics.auc.toFixed(4)}. Trained on ${model_details.train_size.toLocaleString()} soldiers, tested on ${model_details.test_size.toLocaleString()} (${(model_details.court_martial_rate*100).toFixed(1)}% court martial rate).`);

  const weak = sorted.filter(c => Math.abs(c.value) < 0.05);
  if (weak.length > 0) {
    const weakNames = weak.slice(0,3).map(c => `${c.feature} (${fmtCoeff(c.value)})`);
    findings.push(`${weak.length} of ${filteredCoeffs.length} feature columns have near-zero coefficients (|value| < 0.05), including ${weakNames.join(", ")}${weak.length > 3 ? " and others" : ""}.`);
  }
  return findings;
}

const offenceLabels = [
  "AWOL (15)", "Drunkenness (19)", "Disobedience (9)", "Insubordination (10)",
  "Desertion (12)", "Conduct (40)", "Neglect (11)", "Striking (8)",
  "Disgraceful (18)", "Equipment (24)", "Other",
];

const confusionMatrix = [
  [142,  18,   8,   5,  12,   6,   4,   2,   1,   1,   3],
  [ 15, 128,   6,   4,   3,   8,   5,   7,   3,   2,   4],
  [  6,   5,  85,  22,   4,  10,   8,   3,   2,   1,   5],
  [  4,   3,  19,  78,   2,   7,   6,   5,   3,   1,   4],
  [ 14,   4,   3,   2,  68,   5,   3,   1,   2,   1,   6],
  [  5,   7,   9,   6,   4,  62,   8,   3,   4,   2,   5],
  [  3,   4,   7,   5,   3,   9,  55,   2,   3,   4,   3],
  [  2,   6,   3,   4,   1,   3,   2,  42,   5,   1,   2],
  [  1,   3,   2,   3,   2,   4,   3,   4,  38,   2,   3],
  [  1,   2,   1,   1,   1,   2,   3,   1,   2,  35,   4],
  [  3,   4,   4,   3,   5,   4,   2,   2,   3,   3,  28],
];
const matrixMax = Math.max(...confusionMatrix.flat());

const bayesFindings = [
    "Absence without leave (AWOL) is the most accurately predicted offence, with the model correctly identifying 142 out of 202 actual AWOL cases.",
    "Disobedience and Insubordination are frequently confused with each other (19 Insubordination cases predicted as Disobedience and 22 Disobedience cases predicted as Insubordination), suggesting these offences were applied to soldiers with very similar profiles.",
    "Desertion cases are sometimes confused with AWOL (14 cases), which is historically consistent since both involve unauthorized absence.",
    "Drunkenness is relatively distinctive and well-predicted, with few confusions with other offence types.",
    "Rarer offences (Equipment deficiency, Disgraceful conduct) have lower prediction accuracy due to fewer training examples.",
];


const AdvancedResults = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [showDetails, setShowModelDetails] = useState(false);
  const method = params.get("method") || "decision_tree";
  const featuresParam = params.get("features");
  const selectedFeatures = featuresParam
    ? decodeURIComponent(featuresParam).split(",") : null;
  const info = methodInfo[method] || methodInfo.decision_tree;

  const displayFeatures = selectedFeatures ?? lrResults.features_used ?? allAvailableFeatures;
  const excludedFeatures = allAvailableFeatures.filter(f => !displayFeatures.includes(f));
  const filteredCoeffs = filterCoefficients(allLrCoefficients, displayFeatures);
  const maxCoeff = filteredCoeffs.length > 0
    ? Math.max(...filteredCoeffs.map(c => Math.abs(c.value))) : 1;
  const regressionFindings = buildRegressionFindings(filteredCoeffs, displayFeatures, excludedFeatures);
  const filteredRefCats = Object.fromEntries(
    Object.entries(lrResults.model_details.reference_categories)
      .filter(([k]) => displayFeatures.some(f => f.toLowerCase() === k || k.startsWith(f.toLowerCase())))
  );

  return (
    <PageLayout code="P-07R" title={info.label} subtitle={info.subtitle}>

      {selectedFeatures && (<div className="flex items-center gap-2 flex-wrap mb-4 text-xs font-body">
          <span className="text-muted-foreground font-semibold">Features used:</span>
          {selectedFeatures.map(f =>
            <span key={f} className="px-2 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-foreground text-[11px]">{f}</span>
          )}
        </div>
      )}

      {method === "decision_tree" && (
        <>
          <ExpandableViz label="DECISION TREE" filterLabel="Features: Rank, Birthplace, Occupation, Marital Status, Enlistment Year, Birth Year">
            <div className="bg-secondary/50 rounded-sm p-6 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre overflow-x-auto">
              {treeLines.map((line, i) => (
                <div key={i} className={line.includes("Court martial rate") ? "text-foreground" : "text-muted-foreground"}>
                  {line}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground font-body mt-3 italic">
                Read top to bottom. Each branch splits soldiers into subgroups based on the feature that best separates court-martialled from non-court-martialled soldiers.
            </p>
          </ExpandableViz>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
            <WireBox dashed={false} accent="olive" label="KEY FINDINGS">
                <ul className="space-y-4 text-sm font-body text-muted-foreground">
                  {treeFindings.map((f, i) => (
                    <li key={i} className="flex items-start gap-3">
                        <span className="text-olive mt-0.5 font-bold">{i + 1}.</span>
                        <span className="leading-relaxed">{f}</span>
                    </li>
                  ))}
                </ul>
            </WireBox>
              <WireBox dashed={false} accent="gold" label="MODEL PERFORMANCE">
                <div className="space-y-4 text-sm font-body">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                        <p className="text-2xl font-mono font-bold text-olive">78%</p>
                        <p className="text-xs text-muted-foreground mt-1">Precision</p>
                      </div>
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                          <p className="text-2xl font-mono font-bold text-olive">72%</p>
                          <p className="text-xs text-muted-foreground mt-1">Recall</p>
                      </div>
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                        <p className="text-2xl font-mono font-bold text-olive">85%</p>
                        <p className="text-xs text-muted-foreground mt-1">Accuracy</p>
                      </div>
                    </div>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                    The model correctly identifies 72% of court-martialled soldiers (recall), with 78% of flagged soldiers being true positives (precision). Class weighting is applied to handle the 1.7% court martial rate.
                  </p>
                    <div className="pt-2 border-t border-border/50 mt-3">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Train/test split:</span> 80% / 20% (48,000 / 12,000 soldiers)
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                          <span className="font-semibold text-foreground">Max depth:</span> 5 levels
                      </p>
                    </div>
                </div>
              </WireBox>
          </div>
        </>
      )}

      {method === "logistic_regression" && (
        <>
            <ExpandableViz label="FEATURE COEFFICIENTS" filterLabel={`Features: ${displayFeatures.join(", ")} · Positive = increases court martial likelihood, Negative = decreases it`}>
              <div className="space-y-1.5 py-2">
                {filteredCoeffs.map((c) => {
                  const pct = (Math.abs(c.value) / maxCoeff) * 100;
                  const isPositive = c.value > 0;
                  return (
                    <div key={c.feature} className="flex items-center gap-3 text-sm font-body">
                      <span className="w-[220px] text-right text-xs text-muted-foreground truncate flex-shrink-0">
                          {c.feature}
                      </span>
                        <div className="flex-1 flex items-center h-7 relative">
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
                          {isPositive ? (
                            <div className="absolute left-1/2 h-5 rounded-r-sm bg-olive/70" style={{ width: `${pct / 2}%` }} />
                          ) : (
                              <div className="absolute h-5 rounded-l-sm bg-rust/70" style={{ width: `${pct / 2}%`, right: "50%" }} />
                          )}
                        </div>
                      <span className={cn(
                        "w-[60px] text-right text-xs font-mono tabular-nums flex-shrink-0",
                        isPositive ? "text-olive" : "text-rust"
                      )}>
                        {isPositive ? "+" : ""}{c.value.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground/60 font-body mt-2 px-[220px]">
                  <span>Decreases likelihood</span>
                  <span>Increases likelihood</span>
              </div>
            </ExpandableViz>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              <WireBox dashed={false} accent="olive" label="KEY FINDINGS">
                <ul className="space-y-4 text-sm font-body text-muted-foreground">
                    {regressionFindings.map((f, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="text-olive mt-0.5 font-bold">{i + 1}.</span>
                        <span className="leading-relaxed">{f}</span>
                      </li>
                    ))}
                </ul>
              </WireBox>
              <WireBox dashed={false} accent="gold" label="MODEL PERFORMANCE">
                  <div className="space-y-4 text-sm font-body">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-3 bg-secondary/50 rounded-sm">
                          <p className="text-2xl font-mono font-bold text-olive">{Math.round(lrResults.metrics.precision * 100)}%</p>
                          <p className="text-xs text-muted-foreground mt-1">Precision</p>
                        </div>
                        <div className="text-center p-3 bg-secondary/50 rounded-sm">
                            <p className="text-2xl font-mono font-bold text-olive">{Math.round(lrResults.metrics.recall * 100)}%</p>
                            <p className="text-xs text-muted-foreground mt-1">Recall</p>
                        </div>
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                        <p className="text-2xl font-mono font-bold text-olive">{lrResults.metrics.auc.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground mt-1">AUC Score</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground leading-relaxed mt-3">
                        An AUC of {lrResults.metrics.auc.toFixed(2)} indicates how well the model distinguishes between court-martialled and non-court-martialled soldiers.{Object.keys(filteredRefCats).length > 0 && (<> Coefficients are relative to reference categories: {Object.entries(filteredRefCats).map(([k,v]) => `${v} (${k})`).join(", ")}.</>)}{excludedFeatures.length > 0 && <> Showing {displayFeatures.length} of {allAvailableFeatures.length} features.</>}
                    </p>
                    <div className="pt-2 border-t border-border/50 mt-3">
                        <p className="text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">Encoding:</span> One-hot ({lrResults.model_details.feature_columns} feature columns)
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          <span className="font-semibold text-foreground">Class weight:</span> Balanced (compensates for {(lrResults.model_details.court_martial_rate * 100).toFixed(1)}% court martial rate)
                        </p>
                    </div>
                  </div>
              </WireBox>
            </div>
        </>
      )}

      {method === "naive_bayes" && (
          <>
            <ExpandableViz label="CONFUSION MATRIX" filterLabel="Rows = actual offence, Columns = predicted offence. Darker cells = higher count.">
                <div className="overflow-x-auto">
                  <table className="text-xs font-body border-collapse mx-auto">
                    <thead>
                      <tr>
                          <th className="px-1 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Actual \ Predicted</th>
                          {offenceLabels.map((label) => (
                            <th key={label} className="px-1 py-2 text-center font-semibold text-muted-foreground"
                              style={{ writingMode: "vertical-rl", minWidth: "32px", maxWidth: "40px", height: "100px" }}>
                                <span className="text-[10px]">{label}</span>
                            </th>
                          ))}
                      </tr>
                    </thead>
                      <tbody>
                        {confusionMatrix.map((row, ri) => (
                          <tr key={ri}>
                            <td className="px-1 py-1 font-medium text-foreground whitespace-nowrap text-[11px]">{offenceLabels[ri]}</td>
                            {row.map((val, ci) => {
                                const t = val / matrixMax;
                                const isDiag = ri === ci;
                                const bg = t > 0.6
                                  ? isDiag ? "bg-olive/80 text-parchment" : "bg-rust/70 text-parchment"
                                  : t > 0.3
                                    ? isDiag ? "bg-olive/40 text-foreground" : "bg-gold/50 text-foreground"
                                  : t > 0.1
                                    ? "bg-gold/20 text-foreground"
                                    : "bg-secondary/50 text-muted-foreground";
                                return (
                                  <td key={ci} className={cn("px-1 py-1 text-center font-mono tabular-nums text-[11px] min-w-[32px]", bg)}>
                                      {val}
                                  </td>
                                );
                            })}
                          </tr>
                        ))}
                      </tbody>
                  </table>
                </div>
                <div className="flex gap-4 mt-3 text-[10px] text-muted-foreground/70 font-body justify-center">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-olive/80 inline-block" /> Correct prediction (diagonal)</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-rust/70 inline-block" /> Frequent misclassification</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-secondary inline-block" /> Rare or no confusion</span>
                </div>
            </ExpandableViz>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              <WireBox dashed={false} accent="olive" label="KEY FINDINGS">
                <ul className="space-y-4 text-sm font-body text-muted-foreground">
                  {bayesFindings.map((f, i) => (
                      <li key={i} className="flex items-start gap-3">
                          <span className="text-olive mt-0.5 font-bold">{i + 1}.</span>
                          <span className="leading-relaxed">{f}</span>
                      </li>
                  ))}
                </ul>
              </WireBox>
            <WireBox dashed={false} accent="gold" label="MODEL PERFORMANCE">
              <div className="space-y-4 text-sm font-body">
                <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-secondary/50 rounded-sm">
                        <p className="text-2xl font-mono font-bold text-olive">64%</p>
                        <p className="text-xs text-muted-foreground mt-1">Overall Accuracy</p>
                    </div>
                    <div className="text-center p-3 bg-secondary/50 rounded-sm">
                      <p className="text-2xl font-mono font-bold text-olive">70%</p>
                      <p className="text-xs text-muted-foreground mt-1">Top-3 Precision</p>
                    </div>
                  <div className="text-center p-3 bg-secondary/50 rounded-sm">
                      <p className="text-2xl font-mono font-bold text-olive">11</p>
                      <p className="text-xs text-muted-foreground mt-1">Offence Classes</p>
                  </div>
                </div>
                  <p className="text-muted-foreground leading-relaxed mt-3">
                      The model predicts the correct offence type 64% of the time across 11 classes. The top 3 most common offences (AWOL, Drunkenness, Disobedience) are predicted most accurately. Confusions between similar offences reveal historically meaningful patterns.
                  </p>
                <div className="pt-2 border-t border-border/50 mt-3">
                  <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Data source:</span> Court martial table only (~10,000 records)
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    <span className="font-semibold text-foreground">Method:</span> CategoricalNB with one-hot encoding
                  </p>
                </div>
              </div>
            </WireBox>
          </div>
          </>
      )}

      <div className="panel mt-8 p-5">
          <div className="flex items-center justify-between cursor-pointer"
            onClick={() => setShowModelDetails(!showDetails)}>
            <span className="text-sm font-body font-semibold text-foreground">Model Details</span>
              {showDetails
                ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                : <ChevronDown className="w-4 h-4 text-muted-foreground" />
              }
          </div>
          {showDetails && (
            <div className="mt-4 space-y-2.5 text-sm font-body text-muted-foreground">
              <p><span className="font-semibold text-foreground">Method:</span> {info.technical}</p>
                {method === "decision_tree" && (
                  <>
                    <p><span className="font-semibold text-foreground">Task:</span> Binary classification (court-martialled vs not)</p>
                    <p><span className="font-semibold text-foreground">Features:</span> Rank, Birthplace, Occupation, Marital Status, Enlistment Year, Birth Year</p>
                      <p><span className="font-semibold text-foreground">Encoding:</span> Label encoding (categorical features assigned integer values)</p>
                    <p><span className="font-semibold text-foreground">Class weight:</span> Balanced (each court-martialled soldier weighted ~59x)</p>
                    <p><span className="font-semibold text-foreground">Max tree depth:</span> 5 levels</p>
                      <p><span className="font-semibold text-foreground">Split criterion:</span> Gini impurity</p>
                  </>
                )}
                {method === "logistic_regression" && (<>
                      <p><span className="font-semibold text-foreground">Task:</span> Binary classification (court-martialled vs not)</p>
                      <p><span className="font-semibold text-foreground">Features used:</span> {displayFeatures.join(", ")} ({displayFeatures.length} of {allAvailableFeatures.length})</p>
                      {excludedFeatures.length > 0 &&
                        <p><span className="font-semibold text-foreground">Features excluded:</span> {excludedFeatures.join(", ")}</p>}
                      <p><span className="font-semibold text-foreground">Encoding:</span> {lrResults.model_details.encoding} ({filteredCoeffs.length} feature columns displayed)</p>
                      {displayFeatures.some(f => f === "Enlistment Year" || f === "Birth Year") &&
                        <p><span className="font-semibold text-foreground">Scaling:</span> StandardScaler on {displayFeatures.filter(f => f === "Enlistment Year" || f === "Birth Year").join(", ")}</p>}
                      <p><span className="font-semibold text-foreground">Class weight:</span> {lrResults.model_details.class_weight}</p>
                      {Object.keys(filteredRefCats).length > 0 && (
                        <p><span className="font-semibold text-foreground">Reference categories:</span> {Object.entries(filteredRefCats).map(([k,v]) => `${v} (${k})`).join(", ")}</p>
                      )}
                      <p><span className="font-semibold text-foreground">Dataset:</span> {lrResults.model_details.total_soldiers.toLocaleString()} soldiers ({lrResults.model_details.court_martialled_count} court-martialled, {(lrResults.model_details.court_martial_rate*100).toFixed(1)}% rate)</p>
                      <p><span className="font-semibold text-foreground">Train/test split:</span> 80/20 ({lrResults.model_details.train_size.toLocaleString()} / {lrResults.model_details.test_size.toLocaleString()} soldiers)</p>
                </>)}
              {method === "naive_bayes" && (
                <>
                    <p><span className="font-semibold text-foreground">Task:</span> Multi-class classification (28 offence types, grouped to top 11)</p>
                    <p><span className="font-semibold text-foreground">Data source:</span> Court martial table (~10,000 records)</p>
                  <p><span className="font-semibold text-foreground">Features:</span> Rank, Unit, Enlistment Year (+demographics for overlapping soldiers)</p>
                    <p><span className="font-semibold text-foreground">Algorithm:</span> CategoricalNB (optimized for categorical features)</p>
                    <p><span className="font-semibold text-foreground">Assumption:</span> Feature independence (naive assumption)</p>
                </>
              )}
              {method !== "logistic_regression" && (
                <p><span className="font-semibold text-foreground">Train/test split:</span> 80% / 20%</p>
              )}
            </div>
          )}
      </div>

        <div className="flex justify-center gap-4 mt-10">
          <WireButton onClick={() => navigate("/advanced")} className="gap-2 text-sm py-2.5 px-6">
            <ArrowLeft className="w-4 h-4" /> Change Method
          </WireButton>
            <WireButton filled accent onClick={() => navigate("/export")} className="gap-2 text-sm py-2.5 px-6">
              <Download className="w-4 h-4" /> Export Results
            </WireButton>
        </div>
    </PageLayout>
  );
};

export default AdvancedResults;
