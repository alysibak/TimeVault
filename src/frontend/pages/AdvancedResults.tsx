import { useSearchParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { ChevronDown, ChevronUp, ArrowLeft, Maximize2, X, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import lrResults from "@/data/logistic_regression_results.json";
import dtResults from "@/data/decison_tree_results.json";
import nbResults from "@/data/naive_bayes_results.json";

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

const treeLines = dtResults.treeLines

function buildTreeFindings(lines: string[]): string[] {
  const findings: string[] = [];
  const rateRegex = /Court martial rate = ([\d.]+)%/;

  // ── Step 1: Parse lines into nodes with feature names and rates ──────────
  type Node = { depth: number; feature: string | null; rate: number | null; text: string };

  const nodes: Node[] = lines.map(line => {
    const depth = (line.match(/[│]/g) || []).length;
    const rateMatch = rateRegex.exec(line);

    // Feature name: extract from lines like "Rank <= Private?" or "Occupation = Agriculture?"
    const featureMatch = line.match(/([A-Za-z][A-Za-z\s&]+?)\s*(<=|=|>=)\s*[A-Za-z0-9\s]+\?/);
    const feature = featureMatch ? featureMatch[1].trim() : null;

    return { depth, feature, rate: rateMatch ? Number(rateMatch[1]) : null, text: line.trim() };
  });

  // ── Step 2: Split importance — rank features by how early/often they split ──
  const splitNodes = nodes.filter(n => n.feature !== null);
  const featureDepths: Record<string, number[]> = {};

  splitNodes.forEach(n => {
    if (!featureDepths[n.feature!]) featureDepths[n.feature!] = [];
    featureDepths[n.feature!].push(n.depth);
  });

  // The root split (depth 0) is the most important
  const rootFeature = splitNodes.find(n => n.depth === 0)?.feature;
  const featureOrder = Object.entries(featureDepths)
    .sort((a, b) => Math.min(...a[1]) - Math.min(...b[1]));

  if (rootFeature) {
    findings.push(
      `${rootFeature} is the most important split feature — it appears at the root of the tree and produces the single largest separation in court martial rates.`
    );
  }

  if (featureOrder.length > 1) {
    const ranked = featureOrder
      .map(([f, depths]) => `${f} (first at depth ${Math.min(...depths)})`)
      .join(", ");
    findings.push(
      `Split importance by depth of first appearance: ${ranked}. Earlier splits account for more of the variance in court martial outcomes.`
    );
  }

  // ── Step 3: Leaf node purity ─────────────────────────────────────────────
  // In this binary classification tree, purity = how far a leaf rate is from 50%.
  // A leaf at 0.1% or 5.2% is pure; one near 50% is impure.
  const leaves = nodes.filter(n => n.rate !== null);
  const overall = leaves.reduce((s, n) => s + n.rate!, 0) / leaves.length;

  const sorted = [...leaves].sort((a, b) => b.rate! - a.rate!);
  const purestHigh = sorted[0];     // closest to 100% for the positive class
  const purestLow  = sorted[sorted.length - 1]; // closest to 0%
  const impure     = [...leaves].sort((a, b) =>
    Math.abs(a.rate! - 50) - Math.abs(b.rate! - 50)
  )[0]; // closest to 50%

  findings.push(
    `Leaf node purity ranges widely. The purest high-risk leaf reaches ${purestHigh.rate}% and the purest low-risk leaf reaches ${purestLow.rate}%, both strongly dominated by one class. The least pure leaf sits at ${impure.rate}%, where the model is most uncertain.`
  );

  // ── Step 4: Rate spread across leaves ────────────────────────────────────
  const spread = (purestHigh.rate! - purestLow.rate!).toFixed(1);
  findings.push(
    `Across all leaf nodes, court martial rates span ${spread} percentage points (${purestLow.rate}% to ${purestHigh.rate}%), demonstrating that specific feature combinations can shift risk by more than an order of magnitude.`
  );

  // ── Step 5: Low-risk branch insight ──────────────────────────────────────
  const lowLeaves = leaves.filter(n => n.rate! < overall / 2);
  if (lowLeaves.length > 0) {
    const avgLow = (lowLeaves.reduce((s, n) => s + n.rate!, 0) / lowLeaves.length).toFixed(1);
    findings.push(
      `${lowLeaves.length} leaf node${lowLeaves.length > 1 ? "s" : ""} fall below ${(overall / 2).toFixed(1)}% (half the average leaf rate of ${overall.toFixed(1)}%), averaging ${avgLow}%. These branches represent soldier profiles where court martial was exceptionally rare.`
    );
  }

  return findings;
}

// const treeFindings = [
//   "Rank is the strongest predictor of court martial. Privates have a significantly higher court martial rate (2.8%) compared to all other ranks (0.4%).",
//   "Among Privates, enlistment year is the next most important factor. Early enlisters (1914-1915) had higher rates than later enlisters.",
//   "Occupation plays a role within early-enlisting Privates. Agriculture workers had the highest rate at 5.2%.",
//   "Marital status shows that single Privates were more likely to be court-martialled than married ones.",
//   "Officers and senior NCOs rarely appear in court martial records regardless of other demographic factors.",
// ];

const allLrCoefficients = lrResults.coefficients;

const fmtCoeff = (v: number) => (v > 0 ? "+" : "") + v.toFixed(2);
const valLabel = (c: {feature: string; value: number}) => c.feature.split(": ").pop() || c.feature;

const allAvailableFeatures  = [
  "Rank", "Unit Type", "Birthplace", "Occupation",
  "Marital Status", "Enlistment Year", "Birth Year",
];

function coeffBelongsToFeature(coeffName: string, feature: string): boolean {
  if (coeffName === feature)  return true;
  return coeffName.startsWith(feature + ": ");
}

function filterCoefficients(
  coeffs: typeof allLrCoefficients, features: string[]
) {
  return coeffs.filter(c =>
    features.some(f => coeffBelongsToFeature(c.feature, f))
  );
}

function groupByFeature(
  coeffs: typeof allLrCoefficients, features: string[],
) {
  const groups: Record<string, typeof allLrCoefficients>  = {};
  for (const f of features) {
    groups[f] = coeffs.filter(c => coeffBelongsToFeature(c.feature, f))
                      .sort((a, b) => b.value - a.value);
  }
  return groups;
}

function buildRegressionFindings(
  filteredCoeffs: typeof allLrCoefficients,
  displayFeatures: string[],
  excluded: string[]
) {
  const findings: string[] = [];
  const {metrics, model_details} = lrResults;
  const groups = groupByFeature(filteredCoeffs, displayFeatures);
  const sorted = [...filteredCoeffs].sort((a,b) => Math.abs(b.value) - Math.abs(a.value));

  if (excluded.length > 0) {
    findings.push(`Analysis scope: ${displayFeatures.length} of ${allAvailableFeatures.length} features selected (${excluded.join(", ")} excluded). Results reflect only the selected features.`);
  }

  const featureSpread = displayFeatures.map(f => {
    const g = groups[f];
    if (!g || g.length === 0) return null;
    const maxAbs = Math.max(...g.map(c => Math.abs(c.value)));
    return { feature: f, maxAbs, group: g };
  }).filter(Boolean).sort((a, b) => b!.maxAbs - a!.maxAbs);

  if (featureSpread.length > 0) {
    const top = featureSpread[0]!;
    const topHighest = top.group[0];
    const topLowest = top.group[top.group.length - 1];
    if (top.group.length > 1 && topHighest.value > 0 && topLowest.value < 0) {
      findings.push(
        `${top.feature} shows the widest variation in court martial risk. ${valLabel(topHighest)} has the highest coefficient (${fmtCoeff(topHighest.value)}) while ${valLabel(topLowest)} has the lowest (${fmtCoeff(topLowest.value)}), a spread of ${(topHighest.value - topLowest.value).toFixed(2)}.`
      );
    } else if (top.group.length > 1) {
      findings.push(
        `${top.feature} is the most influential feature. ${valLabel(topHighest)} (${fmtCoeff(topHighest.value)}) and ${valLabel(topLowest)} (${fmtCoeff(topLowest.value)}) sit at opposite ends.`
      );
    } else {
      findings.push(`${top.feature} has a single coefficient: ${topHighest.feature} (${fmtCoeff(topHighest.value)}).`);
    }
  }

  if (groups["Unit Type"]  && groups["Unit Type"].length > 1) {
    const ut = groups["Unit Type"];
    const combatTypes = ["Artillery","Cavalry & Mounted","Machine Gun Corps","Engineers & Signals"];
    const supportTypes = ["Forestry Corps","Medical","Service","Reserves & Training","Headquarters","Police"];
    const combat  = ut.filter(c => combatTypes.some(t => c.feature.includes(t)));
    const support = ut.filter(c => supportTypes.some(t => c.feature.includes(t)));
    const combatAvg  = combat.length  > 0 ? combat.reduce((s, c) => s + c.value, 0) / combat.length  : 0;
    const supportAvg = support.length > 0 ? support.reduce((s, c) => s + c.value, 0) / support.length : 0;

    if (combat.length > 0 && support.length > 0) {
      const higher = combatAvg > supportAvg ? "combat" : "support";
      findings.push(
        `Combat unit types (Artillery, Cavalry, Machine Gun, Engineers & Signals) have an average coefficient of ${fmtCoeff(combatAvg)}, while support unit types (Medical, Service, Forestry, Reserves & Training) average ${fmtCoeff(supportAvg)}. ${higher === "combat" ? "Front-line" : "Rear-echelon"} units show higher court martial risk.`
      );
    }
  }

  if (groups["Rank"] && groups["Rank"].length > 1) {
    const ranks = groups["Rank"];
    const pos = ranks.filter(c => c.value > 0);
    const neg = ranks.filter(c => c.value < 0);
    if (pos.length > 0 && neg.length > 0) {
      findings.push(
        `Among ranks, ${pos.map(c => valLabel(c)).join(", ")} are associated with higher court martial risk, while ${neg.map(c => valLabel(c)).slice(0, 3).join(", ")}${neg.length > 3 ? " and others" : ""} are associated with lower risk.`
      );
    }
  }

  if (groups["Birthplace"] && groups["Birthplace"].length > 1) {
    const bp = groups["Birthplace"];
    const topBp = bp[0];
    const bottomBp = bp[bp.length - 1];
    findings.push(
      `Birthplace effects range from ${valLabel(topBp)} (${fmtCoeff(topBp.value)}) to ${valLabel(bottomBp)} (${fmtCoeff(bottomBp.value)}). ${Math.abs(topBp.value - bottomBp.value) < 0.2 ? "Geographic origin has a relatively modest effect compared to other features." : "Where a soldier came from meaningfully influenced their court martial risk."}`
    );
  }

  if (groups["Enlistment Year"] && groups["Enlistment Year"].length > 1) {
    const ey = groups["Enlistment Year"];
    const highest = ey[0];
    const lowest = ey[ey.length - 1];
    findings.push(
      `Enlistment timing mattered: soldiers who enlisted in ${valLabel(highest).replace("Enlistment Year: ", "")} had the highest risk (${fmtCoeff(highest.value)}), while ${valLabel(lowest).replace("Enlistment Year: ", "")} enlisters had the lowest (${fmtCoeff(lowest.value)}).`
    );
  }

  if (groups["Birth Year"] && groups["Birth Year"].length > 1) {
    const by = groups["Birth Year"];
    const oldest = by.find(c => c.feature.includes("1870") || c.feature.includes("1875"));
    const youngest = by.find(c => c.feature.includes("1895") || c.feature.includes("1890"));
    if (oldest && youngest) {
      findings.push(
        `Age played a role: older soldiers (born ${valLabel(oldest)}, coeff ${fmtCoeff(oldest.value)}) vs. younger soldiers (born ${valLabel(youngest)}, coeff ${fmtCoeff(youngest.value)}) show ${oldest.value > youngest.value ? "older" : "younger"} cohorts at higher risk.`
      );
    }
  }

  const negligible = sorted.filter(c => Math.abs(c.value) < 0.05);
  if (negligible.length > 3) {
    const pct = Math.round(negligible.length / filteredCoeffs.length * 100);
    findings.push(`${negligible.length} of ${filteredCoeffs.length} feature values (${pct}%) have near-zero coefficients, meaning they have little independent effect on court martial likelihood after controlling for other features.`);
  }
  return findings;
}

const offenceLabels = nbResults.offenceLabels
const confusionMatrix = nbResults.confusionMatrix
const matrixMax = Math.max(...confusionMatrix.flat());

function buildBayesFindings(matrix: number[][], labels: string[]): string[] {
  const findings: string[] = [];
  const n = matrix.length;

  const rowTotals = matrix.map(row => row.reduce((s, v) => s + v, 0));
  const diag = matrix.map((row, i) => row[i]);
  const accuracy = diag.map((d, i) => rowTotals[i] > 0 ? d / rowTotals[i] : 0);

  const cleanLabel = (l: string) => l.split(" (")[0].trim();

  // ── Finding 1: Most accurately predicted offence ────────────────────────
  const bestIdx = accuracy.reduce((best, acc, i) => acc > accuracy[best] ? i : best, 0);

  findings.push(
    `${cleanLabel(labels[bestIdx])} is the most accurately predicted offence. The model correctly classifies ${diag[bestIdx]} of ${rowTotals[bestIdx]} soldiers (${Math.round(accuracy[bestIdx] * 100)}% accuracy), suggesting a more distinct profile among those charged with this offence.`
  );

  // ── Finding 2: Least accurately predicted offence ───────────────────────
  const worstIdx = accuracy.reduce((worst, acc, i) => acc < accuracy[worst] ? i : worst, 0);

  findings.push(
    `${cleanLabel(labels[worstIdx])} is the least accurately predicted offence, with only ${Math.round(accuracy[worstIdx] * 100)}% accuracy. Soldiers charged under this category are more frequently confused with other offences.`
  );

  // ── Finding 3: Most confused pair (one-directional) ─────────────────────
  let maxConfusion = 0;
  let pair: [number, number] = [0, 1];

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && matrix[i][j] > maxConfusion) {
        maxConfusion = matrix[i][j];
        pair = [i, j];
      }
    }
  }

  findings.push(
    `The most common misclassification occurs when soldiers charged with ${cleanLabel(labels[pair[0]])} are predicted as ${cleanLabel(labels[pair[1]])} (${maxConfusion} cases), indicating similar characteristics between these groups.`
  );

  // ── Finding 4: Strongest mutual confusion ───────────────────────────────
  let maxSym = 0;
  let symPair: [number, number] = [0, 1];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sym = matrix[i][j] + matrix[j][i];
      if (sym > maxSym) {
        maxSym = sym;
        symPair = [i, j];
      }
    }
  }

  findings.push(
    `${cleanLabel(labels[symPair[0]])} and ${cleanLabel(labels[symPair[1]])} show the highest mutual confusion (${maxSym} combined cases), suggesting these offences may arise under similar conditions or be difficult to distinguish in records.`
  );

  // ── Finding 5: Class imbalance (distribution insight) ───────────────────
  const totalSamples = rowTotals.reduce((a, b) => a + b, 0);
  const proportions = rowTotals.map(r => r / totalSamples);

  const maxClass = proportions.reduce((best, p, i) => p > proportions[best] ? i : best, 0);
  const minClass = proportions.reduce((worst, p, i) => p < proportions[worst] ? i : worst, 0);

  findings.push(
    `${cleanLabel(labels[maxClass])} is the most common offence (${Math.round(proportions[maxClass] * 100)}% of soldiers), while ${cleanLabel(labels[minClass])} is the least common. This imbalance may influence the model’s predictions, as more frequent offences are easier to learn.`
  );

  return findings;
}


const AdvancedResults = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [showDetails, setShowModelDetails] = useState(false);
  const method = params.get("method") || "decision_tree";
  const featuresParam = params.get("features");
  const selectedFeatures = featuresParam
    ? decodeURIComponent(featuresParam).split(",") : null;
  const info = methodInfo[method] || methodInfo.decision_tree;

  const displayFeatures  = selectedFeatures ?? lrResults.features_used ?? allAvailableFeatures;
  const excludedFeatures = allAvailableFeatures.filter(f => !displayFeatures.includes(f));
  const filteredCoeffs   = filterCoefficients(allLrCoefficients, displayFeatures);
  const maxCoeff = filteredCoeffs.length > 0
      ? Math.max(...filteredCoeffs.map(c => Math.abs(c.value)))  : 1;
  const treeFindings  = buildTreeFindings(treeLines);
  const regressionFindings = buildRegressionFindings(
    filteredCoeffs, displayFeatures, excludedFeatures
  );
  const bayesFindings = buildBayesFindings(confusionMatrix,offenceLabels);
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
                      <span className="min-w-[260px]  text-right text-xs text-muted-foreground flex-shrink-0">
                          {c.feature}</span>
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
              <div className="flex justify-between text-[10px] text-muted-foreground/60 font-body mt-2 px-[260px]">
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
                  <p><span className="font-semibold text-foreground">Features:</span> Rank, Unit Type, Enlistment Year (+demographics for overlapping soldiers)</p>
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
