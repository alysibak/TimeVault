import { useSearchParams, useNavigate, Link } from "react-router-dom";
import React, { useState, useEffect } from "react";
import html2canvas from "html2canvas"
import { setExportPayload } from "@/lib/exportStore"
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { ChevronDown, ChevronUp, ArrowLeft, Maximize2, X, Download, BookOpen, AlignVerticalSpaceAround, AlignHorizontalSpaceAround, Code } from "lucide-react";
import { cn } from "@/lib/utils";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";
import lrResults from "@/data/logistic_regression_results.json";
import dtResults from "@/data/decision_tree_results.json";
import { VerticalTree, HorizontalTree, ExpandedContext, type TreeNode } from "@/components/DecisionTreeViz";

const ExpandableViz = ({ label, filterLabel, children }: {
  label: string; filterLabel?: string; children: React.ReactNode
}) => {
  const [expanded, setExpanded] = useState(false);

  if (expanded) {
    return (
      <ExpandedContext.Provider value={true}>
      <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm overflow-auto p-8 md:p-12">
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex flex-col">
                <span className="text-lg font-serif font-bold text-foreground">{label}</span>
                {filterLabel && <span className="text-xs font-body text-muted-foreground mt-0.5 normal-case tracking-normal">{filterLabel}</span>}
              </div>
              <button onClick={() => setExpanded(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-body border border-border rounded-md hover:bg-secondary hover:border-olive/40 hover:shadow-sm transition-all duration-200">
                <X className="w-4 h-4" /> Close
              </button>
            </div>
            {children}
        </div>
      </div>
      </ExpandedContext.Provider>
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

// ── Types ─────────────────────────────────────────────────────────────────────

type DtTreeNode = {
  rate: number;
  samples: number;
  label?: string;
  ratio?: number;
  question?: string;
  yes?: DtTreeNode;
  no?: DtTreeNode;
};

type DtResults = {
  tree_structure: DtTreeNode;
  baseline_rate: number;
  findings: string[];
  metrics: { precision: number; recall: number; accuracy: number };
  model_info: { features: string[]; train_size: number; test_size: number; max_depth: number; min_samples_leaf: number };
};

// ── buildTreeFindings ─────────────────────────────────────────────────────────
// Traverses the structured tree_structure JSON from dtResults rather than
// parsing the raw text tree_lines. Uses recursive helpers to collect nodes,
// leaves, and feature depths.

function buildTreeFindings(dt: DtResults): string[] {
  const findings: string[] = [];
  const root = dt.tree_structure;
  const baseline = dt.baseline_rate;

  // Collect ALL nodes via DFS
  function collectNodes(node: DtTreeNode): DtTreeNode[] {
    const acc: DtTreeNode[] = [node];
    if (node.yes) acc.push(...collectNodes(node.yes));
    if (node.no)  acc.push(...collectNodes(node.no));
    return acc;
  }

  // Collect leaf nodes only (no children)
  function collectLeaves(node: DtTreeNode): DtTreeNode[] {
    if (!node.yes && !node.no) return [node];
    const acc: DtTreeNode[] = [];
    if (node.yes) acc.push(...collectLeaves(node.yes));
    if (node.no)  acc.push(...collectLeaves(node.no));
    return acc;
  }

  // Walk the tree collecting split features with their depth of first appearance
  function collectFeatures(node: DtTreeNode, depth = 0): { feature: string; depth: number }[] {
    if (!node.question) return [];
    const feature = node.question.replace(/\s*(<=|=|>=)\s*.+\??$/, "").trim();
    return [
      { feature, depth },
      ...(node.yes ? collectFeatures(node.yes, depth + 1) : []),
      ...(node.no  ? collectFeatures(node.no,  depth + 1) : []),
    ];
  }

  const leaves = collectLeaves(root);
  const featureOccurrences = collectFeatures(root);

  // ── Finding 1: Root split — most important feature ────────────────────────
  if (root.question) {
    const feature = root.question.replace(/\s*(<=|=|>=)\s*.+\??$/, "").trim();
    if (root.yes && root.no) {
      const high = Math.max(root.yes.rate, root.no.rate);
      const low  = Math.min(root.yes.rate, root.no.rate);
      const ratio = low > 0 ? (high / low).toFixed(1) : "∞";
      findings.push(
        `${feature} is the strongest predictor — as the root split it produces the largest single separation in court martial rates (${high}% vs ${low}%, a ${ratio}× difference).`
      );
    }
  }

  // ── Finding 2: Leaf rate range and spread ────────────────────────────────
  const leafRates = leaves.map(l => l.rate).sort((a, b) => a - b);
  if (leafRates.length >= 2) {
    const minRate = leafRates[0];
    const maxRate = leafRates[leafRates.length - 1];
    const spread  = (maxRate - minRate).toFixed(1);
    const ratio   = minRate > 0 ? (maxRate / minRate).toFixed(0) : null;
    const ratioClause = ratio
      ? ` — approximately ${ratio}× higher at the extreme than the lowest-risk group`
      : "";
    findings.push(
      `Court martial rates across the ${leaves.length} leaf segments span ${spread} percentage points ` +
      `(${minRate}% to ${maxRate}%)${ratioClause}, showing that specific feature combinations produce dramatically different outcomes.`
    );
  }

  // ── Finding 3: Highest- and lowest-risk leaves using ratio labels ─────────
  const labelledLeaves = leaves.filter(l => l.ratio !== undefined);
  if (labelledLeaves.length > 0) {
    const sorted = [...labelledLeaves].sort((a, b) => b.ratio! - a.ratio!);
    const highest = sorted[0];
    const lowest  = sorted[sorted.length - 1];

    if (highest.ratio !== undefined && highest.ratio > 1) {
      findings.push(
        `The highest-risk profile is ${highest.ratio.toFixed(1)}× more likely to result in a court martial than the average soldier ` +
        `(${highest.rate}% vs ${baseline}% baseline), based on ${highest.samples.toLocaleString()} soldiers matching that profile.`
      );
    }
    if (lowest.ratio !== undefined && lowest.ratio < 1) {
      findings.push(
        `The lowest-risk profile is ${(1 / lowest.ratio).toFixed(1)}× less likely than average to face a court martial ` +
        `(${lowest.rate}% vs ${baseline}% baseline), across ${lowest.samples.toLocaleString()} soldiers.`
      );
    }
  }

  // ── Finding 4: Feature depth ranking ─────────────────────────────────────
  const firstDepth: Record<string, number> = {};
  const featureCount: Record<string, number> = {};
  featureOccurrences.forEach(({ feature, depth }) => {
    if (firstDepth[feature] === undefined || depth < firstDepth[feature]) {
      firstDepth[feature] = depth;
    }
    featureCount[feature] = (featureCount[feature] ?? 0) + 1;
  });

  const rankedFeatures = Object.entries(firstDepth)
    .sort(([, a], [, b]) => a - b)
    .map(([f]) => `${f} (used ${featureCount[f]} time${featureCount[f] > 1 ? "s" : ""})`);

  if (rankedFeatures.length > 0) {
    findings.push(
      `Features in order of first split depth: ${rankedFeatures.join(", ")}. ` +
      `Features appearing earlier in the tree account for more variance in court martial outcomes.`
    );
  }

  // ── Finding 5: Sample coverage — largest vs smallest leaf ─────────────────
  const leafBySamples = [...leaves].sort((a, b) => b.samples - a.samples);
  const largest  = leafBySamples[0];
  const smallest = leafBySamples[leafBySamples.length - 1];
  const totalSamples = root.samples;

  if (largest && smallest) {
    const largestPct  = ((largest.samples  / totalSamples) * 100).toFixed(1);
    const smallestPct = ((smallest.samples / totalSamples) * 100).toFixed(1);
    findings.push(
      `The largest leaf group covers ${largest.samples.toLocaleString()} soldiers (${largestPct}% of the dataset) ` +
      `with a court martial rate of ${largest.rate}%, while the smallest covers only ` +
      `${smallest.samples.toLocaleString()} (${smallestPct}%) at ${smallest.rate}% — ` +
      `highlighting that rare high-risk profiles are also small in population.`
    );
  }

  // ── Finding 6: Low-risk leaf count (below baseline) ──────────────────────
  const lowLeaves = leaves.filter(l => l.rate < baseline);
  if (lowLeaves.length > 0) {
    const avgLow = (lowLeaves.reduce((s, l) => s + l.rate, 0) / lowLeaves.length).toFixed(2);
    findings.push(
      `${lowLeaves.length} of ${leaves.length} leaf segments fall below the ${baseline}% baseline, ` +
      `averaging ${avgLow}%. These branches represent soldier profiles where court martial proceedings were exceptionally rare.`
    );
  }

  return findings;
}

type TreeNodeData = {
    label: string;
    rate?: string;
  children?: TreeNodeData[];
};

const treeStructure: TreeNodeData = {
    label: "Rank ≤ Private?",
    children: [
      { label: "Yes", rate: "2.8%", children: [
        { label: "Enlistment Year ≤ 1915?", children: [
            { label: "Yes", rate: "4.1%", children: [
              { label: "Occupation = Agriculture?", children: [
                  { label: "Yes", rate: "5.2%" },
                  { label: "No", rate: "3.4%" },
              ]},
          ]},
          { label: "No", rate: "1.9%", children: [
            { label: "Birthplace = Ontario?", children: [
              { label: "Yes", rate: "2.3%" },
                { label: "No", rate: "1.6%" },
            ]},
          ]},
        ]},
        { label: "Marital Status = Single?", children: [
            { label: "Yes", rate: "3.1%" },
            { label: "No", rate: "2.2%" },
        ]},
      ]},
      { label: "No", rate: "0.4%", children: [
          { label: "Rank = Corporal or Sergeant?", children: [
            { label: "Yes", rate: "0.7%" },
              { label: "No", rate: "0.2%" },
          ]},
          { label: "Occupation = Military & Government?", children: [
              { label: "Yes", rate: "0.5%" },
            { label: "No", rate: "0.1%" },
        ]},
      ]},
    ],
};

const HTreeNode = ({node}: {node: TreeNodeData}) => {
    const isQ = node.label.includes("?");
    const kids = node.children;
    return (
      <div className="flex items-center">
        <div className={cn(
            "px-2.5 py-1.5 rounded border text-[11px] font-body whitespace-nowrap shrink-0 shadow-sm",
            isQ ? "bg-olive/10 border-olive/30 font-medium"
              : "bg-parchment border-border/60 text-muted-foreground"
        )}>
          {node.label}
          {node.rate && <span className="ml-1.5 text-olive font-mono text-[10px] font-semibold">{node.rate}</span>}
        </div>
        {kids && kids.length > 0 && (<>
          <div className="w-5 h-px bg-muted-foreground/30 shrink-0" />
          <div className="flex flex-col">
            {kids.map((child, i) => {
                const isFirst = i === 0;
                const isLast = i === kids.length - 1;
                return (
                  <div key={i} className="flex items-stretch">
                    <div className="relative w-4 shrink-0">
                      {!isFirst && <div className="absolute top-0 left-0 w-px h-1/2 bg-muted-foreground/30" />}
                      {!isLast && <div className="absolute bottom-0 left-0 w-px h-1/2 bg-muted-foreground/30" />}
                      <div className="absolute top-1/2 left-0 w-full h-px bg-muted-foreground/30" />
                    </div>
                    <div className="py-1.5">
                        <HTreeNode node={child} />
                    </div>
                  </div>
                );
            })}
          </div>
        </>)}
      </div>
    );
};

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
  const [liveDtResults, setLiveDtResults] = useState<typeof dtResults>(dtResults);
  const [coeffLabelSide, setCoeffLabelSide] = useState<"left"|"right">("left");
  const [coeffSort, setCoeffSort] = useState<"magnitude"|"positive"|"negative">("magnitude");
  const [matrixTransposed, setMatrixTransposed] = useState(false);
  const [treeView, setTreeView] = useState<"vertical"|"horizontal"|"text">("vertical");

  const method = params.get("method") || "decision_tree";
  const featuresParam = params.get("features");
  const selectedFeatures = featuresParam ? decodeURIComponent(featuresParam).split(",") : null;
  const info = methodInfo[method] || methodInfo.decision_tree;

  // Fetch the freshly overwritten JSON from public/data/ each time results are shown
  useEffect(() => {
    if (method !== "decision_tree") return;
    fetch(`/data/decision_tree_results.json?t=${Date.now()}`)
      .then(r => r.json())
      .then(data => setLiveDtResults(data))
      .catch(() => {}); // silently keep the bundled fallback
  }, [method]);

  const displayTreeLines = liveDtResults.tree_lines ?? [];
  const displayTreeStructure = (liveDtResults.tree_structure ?? null) as TreeNode | null;
  const displayMetrics = liveDtResults.metrics ?? {precision: 78, recall: 72, accuracy: 85};
  const displayModelInfo = liveDtResults.model_info ??
    {train_size: 48000, test_size: 12000, max_depth: 5, min_samples_leaf: 50, features: []};
  const encodingGuide = (liveDtResults.encoding_guide ?? null) as Record<string, Record<string, number>> | null;
  const baselineRate = (liveDtResults as Record<string, unknown>).baseline_rate as number | undefined;

  const displayFeatures  = selectedFeatures ?? lrResults.features_used ?? allAvailableFeatures;
  const excludedFeatures = allAvailableFeatures.filter(f => !displayFeatures.includes(f));
  const filteredCoeffs   = filterCoefficients(allLrCoefficients, displayFeatures);
  const sortedCoeffs = [...filteredCoeffs].sort((a,b) => {
      if (coeffSort === "positive") return b.value - a.value;
      if (coeffSort === "negative") return a.value - b.value;
      return Math.abs(b.value) - Math.abs(a.value);
  });
  const maxCoeff = filteredCoeffs.length > 0
      ? Math.max(...filteredCoeffs.map(c => Math.abs(c.value)))  : 1;

  // Build findings from structured JSON tree
  const treeFindings = buildTreeFindings(liveDtResults as unknown as DtResults);
  const displayFindings = treeFindings;

  const regressionFindings = buildRegressionFindings(
    filteredCoeffs, displayFeatures, excludedFeatures
  );
  // const bayesFindings = buildBayesFindings(confusionMatrix,offenceLabels);
  const filteredRefCats = Object.fromEntries(
    Object.entries(lrResults.model_details.reference_categories)
      .filter(([k]) => displayFeatures.some(f => f.toLowerCase() === k || k.startsWith(f.toLowerCase())))
  );

  return (
    <PageLayout code="P-07R" title={info.label} subtitle={info.subtitle} maxWidth="max-w-7xl">

      {selectedFeatures && (<div className="flex items-center gap-2 flex-wrap mb-2 text-xs font-body">
          <span className="text-muted-foreground font-semibold">Features used:</span>
          {selectedFeatures.map(f =>
            <span key={f} className="px-2 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-foreground text-[11px]">{f}</span>
          )}
        </div>
      )}
      <div className="flex items-center gap-4 mb-4">
          <Link
            to="/metadata"
          className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
          View dataset information
          </Link>
        <Link
            to="/user-manual#um-ml"
          className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
        >
            <BookOpen className="w-3.5 h-3.5" />
          View in User Manual
        </Link>
      </div>

      {method === "decision_tree" && (
        <>
        <div id="export-capture">
          <ExpandableViz label="DECISION TREE" filterLabel={`Features: ${(selectedFeatures ?? displayFeatures).join(", ")}`}>

            {/* ── Intro + baseline ── */}
            <div className="mb-5 space-y-3">
              <p className="text-sm font-body text-muted-foreground leading-relaxed">
                This tree shows how the model splits soldiers into subgroups based on their characteristics.
                Each question divides the group further. The final nodes show the <span className="font-semibold text-foreground">court martial rate</span> for
                that subgroup, compared to the overall average.
              </p>

              {/* ── Baseline + colour legend ── */}
              <div className="px-4 py-3 rounded-md bg-secondary/60 border border-border/50 space-y-2.5">
                {baselineRate != null && (
                  <p className="text-sm font-body text-muted-foreground leading-relaxed">
                    Out of all{" "}
                    {displayModelInfo.train_size + displayModelInfo.test_size > 0
                      ? <span className="font-semibold text-foreground">{(displayModelInfo.train_size + displayModelInfo.test_size).toLocaleString()}</span>
                      : ""}{" "}
                    soldiers in the dataset, <span className="font-mono font-bold text-foreground">{baselineRate}%</span> were court-martialled.
                    This is the <span className="font-semibold text-foreground">average</span> that each leaf node is compared against.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-body">
                  <span className="text-muted-foreground font-semibold">Likelihood of being court-martialled compared to the {baselineRate != null ? `${baselineRate}%` : ""} average:</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-rust/20 border border-rust/40" />
                    <span className="text-muted-foreground">2×+ more likely</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-gold/20 border border-gold/40" />
                    <span className="text-muted-foreground">1.3–2× more likely</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-card border border-border" />
                    <span className="text-muted-foreground">Similar to average</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-olive/20 border border-olive/40" />
                    <span className="text-muted-foreground">1.4–3× less likely</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-teal/20 border border-teal/40" />
                    <span className="text-muted-foreground">3×+ less likely</span>
                  </span>
                </div>
              </div>
            </div>

            {/* ── View toggle buttons ── */}
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-body mr-1">Display:</span>
                {([
                  { id: "vertical" as const, icon: AlignVerticalSpaceAround, tip: "Vertical" },
                  { id: "horizontal" as const, icon: AlignHorizontalSpaceAround, tip: "Horizontal" },
                  { id: "text" as const, icon: Code, tip: "Text" },
                ]).map(({ id, icon: Icon, tip }) => (
                  <button
                    key={id}
                    onClick={() => setTreeView(id)}
                    title={tip}
                    className={cn(
                      "p-1.5 rounded-md border text-xs font-body transition-colors flex items-center gap-1",
                      treeView === id
                        ? "bg-olive text-parchment border-olive shadow-sm"
                        : "bg-card border-border text-muted-foreground hover:bg-secondary"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tip}</span>
                  </button>
                ))}
              </div>
              {treeView !== "text" && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-olive/10 border border-olive/25">
                  <span className="inline-block w-4 h-4 rounded-full bg-olive/30 border-2 border-olive/50 flex-shrink-0" />
                  <span className="text-sm font-body text-foreground/80">
                    <span className="font-semibold">Interactive:</span> Click any coloured circle to expand or collapse its branches
                  </span>
                </div>
              )}
            </div>

            {displayTreeStructure && treeView === "vertical" && <VerticalTree root={displayTreeStructure} />}
            {displayTreeStructure && treeView === "horizontal" && <HorizontalTree root={displayTreeStructure} />}

            {(treeView === "text" || !displayTreeStructure) && (
              <div className="bg-secondary/50 rounded-sm p-6 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre overflow-x-auto">
                {displayTreeLines.map((line, i) =>
                  <div key={i} className={line.includes("court_martial") || line.includes("Court martial") ? "text-foreground" : "text-muted-foreground"}>{line}</div>
                )}
              </div>
            )}

            <p className="text-xs text-muted-foreground font-body mt-3 italic leading-relaxed">{
              treeView === "text"
                ? "Read top to bottom. Each branch splits soldiers into subgroups based on the feature that best separates court-martialled from non-court-martialled soldiers."
                : "Each question node splits soldiers into two groups based on one characteristic. \"Yes\" follows the left/top branch, \"No\" follows the right/bottom branch. Leaf nodes show the court martial rate and how it compares to the overall average."
            }</p>
          </ExpandableViz>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
            <WireBox dashed={false} accent="olive" label="KEY FINDINGS">
                <ul className="space-y-4 text-sm font-body text-muted-foreground">
                  {displayFindings.map((f, i) => (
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
                        <p className="text-2xl font-mono font-bold text-olive">{displayMetrics.precision}%</p>
                        <p className="text-xs text-muted-foreground mt-1">Precision</p>
                      </div>
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                          <p className="text-2xl font-mono font-bold text-olive">{displayMetrics.recall}%</p>
                          <p className="text-xs text-muted-foreground mt-1">Recall</p>
                      </div>
                      <div className="text-center p-3 bg-secondary/50 rounded-sm">
                        <p className="text-2xl font-mono font-bold text-olive">{displayMetrics.accuracy}%</p>
                        <p className="text-xs text-muted-foreground mt-1">Accuracy</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground leading-relaxed mt-3">
                      <span className="font-semibold text-foreground">Precision</span> measures how many soldiers the model flags as court-martialled who actually were. <span className="font-semibold text-foreground">Recall</span> measures how many actual court-martialled soldiers the model catches. <span className="font-semibold text-foreground">Accuracy</span> is the overall correct classification rate across both groups. Class weighting is applied to handle the highly imbalanced court martial rate.
                    </p>
                    <div className="pt-2 border-t border-border/50 mt-3">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Train/test split:</span> 80% / 20% ({displayModelInfo.train_size.toLocaleString()} / {displayModelInfo.test_size.toLocaleString()} soldiers)
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                          <span className="font-semibold text-foreground">Max depth:</span> {displayModelInfo.max_depth} levels
                      </p>
                    </div>
                </div>
              </WireBox>
          </div>

          {encodingGuide && Object.keys(encodingGuide).length > 0 && <div className="mt-8">
            <WireBox dashed={false} accent="teal" label="HOW TO READ THE TREE">
              <div className="space-y-4 text-sm font-body">
                <p className="text-muted-foreground leading-relaxed">
                  Each split in the tree asks <span className="font-semibold text-foreground">&ldquo;Is feature &le; value?&rdquo;</span> Categorical features like Rank or Birthplace are converted to numbers in alphabetical order.
                  The <span className="text-olive font-semibold">Yes</span> branch includes all categories with a code <strong>at or below</strong> the threshold; the <span className="text-rust font-semibold">No</span> branch includes everything above it.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground">Numerical features</span> like Enlistment Year and Birth Year are already numbers, so their splits are straightforward.
                  For example, <span className="font-semibold text-foreground">&ldquo;Enlistment Year &le; 1916&rdquo;</span> means soldiers who enlisted in 1916 or earlier go to the <span className="text-olive font-semibold">Yes</span> branch, and those who enlisted after 1916 go to the <span className="text-rust font-semibold">No</span> branch.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(encodingGuide).map(([feature, mapping]) =>
                    <div key={feature} className="bg-secondary/40 rounded-md p-3">
                      <p className="font-semibold text-foreground mb-2">{feature}</p>
                      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                        <span className="text-muted-foreground font-mono font-bold">Code</span>
                        <span className="text-muted-foreground font-bold">Value</span>
                        {Object.entries(mapping).sort(([,a],[,b]) => a - b).map(([label, code]) =>
                          <React.Fragment key={label}>
                            <span className="font-mono text-teal">{code}</span>
                            <span className="text-foreground">{label}</span>
                          </React.Fragment>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground italic">Example: &ldquo;Rank &le; 0&rdquo; means the Yes branch contains only the category coded 0. Check the tables above to see which category that is. For a full explanation, see the User Manual.</p>
              </div>
            </WireBox>
          </div>}

          <WireBox dashed={false} label="HOW THIS ANALYSIS WORKS">
              <div className="space-y-3 text-xs font-body text-muted-foreground leading-relaxed">
                <p>
                  A decision tree is a supervised classification algorithm. The model examines every selected feature and every possible split point, choosing the one that best separates court-martialled from non-court-martialled soldiers. This "best split" is measured using <span className="font-semibold text-foreground">Gini impurity</span>, a metric that quantifies how mixed a group is. A pure group (all court-martialled or all not) has a Gini of 0; a perfectly mixed group has a Gini of 0.5.
                </p>
                <p>
                  After the first split, the algorithm repeats the process on each resulting subgroup, building a tree of if-then rules. The tree grows until it reaches a maximum depth (here, {displayModelInfo.max_depth} levels) or a subgroup becomes too small to split further (minimum {displayModelInfo.min_samples_leaf} soldiers per leaf). Features appearing higher in the tree are more important predictors overall.
                </p>
                <p>
                  <span className="font-semibold text-foreground">Reading the tree:</span> The tree is interactive — click any decision node to expand or collapse its branches. Each decision node asks a yes/no question about a single feature (e.g. "Rank ≤ Private?" or "Occupation = Labourer?"). Follow the "Yes" or "No" branch to see how the group is further divided. Categorical features like birthplace and occupation use <span className="font-semibold text-foreground">one-hot encoding</span>, so each split asks whether a soldier belongs to one specific category.
                </p>
                <p>
                  <span className="font-semibold text-foreground">Leaf nodes</span> are the final outcomes. Each one shows the court martial rate for soldiers who match all conditions along that path, along with how that rate compares to the overall baseline{baselineRate != null ? ` of ${baselineRate}%` : ""}. Leaves are colour-coded: <span className="text-rust font-semibold">red</span> for groups with much higher risk than average, <span className="text-gold font-semibold">amber</span> for moderately higher, <span className="text-olive font-semibold">green</span> for lower risk, and <span className="text-teal font-semibold">teal</span> for much lower risk.
                </p>
                <p>
                  Because only about {baselineRate ?? "1.6"}% of soldiers in the dataset were court-martialled, the model applies <span className="font-semibold text-foreground">balanced class weighting</span> during training. Without this, the model would simply predict "not court-martialled" for everyone and still achieve ~98% accuracy, while being useless for identifying actual patterns.
                </p>
                <p>
                    The tree is trained on 80% of the data and tested on the remaining 20% to verify that the patterns it finds generalize to unseen soldiers, rather than simply memorizing the training set.
                </p>
              </div>
            </WireBox>

            <WireBox dashed={false} label="HOW THE MODEL HANDLES DIFFERENT DATA TYPES">
              <div className="space-y-3 text-xs font-body text-muted-foreground leading-relaxed">
                <p>
                  The features in this dataset fall into three categories, and each is handled differently by the model:
                </p>

                <div className="space-y-3 pl-1">
                  <div className="border-l-2 border-olive/30 pl-3">
                    <p className="font-semibold text-foreground text-[11px] mb-1">Numerical features (Enlistment Year, Birth Year)</p>
                    <p>These are already numbers, so the model can use them directly. Splits appear as threshold questions like <span className="font-mono text-foreground">"Enlistment Year ≤ 1916?"</span> — soldiers who enlisted in 1916 or earlier go one way, later enlisters go the other.</p>
                  </div>

                  <div className="border-l-2 border-gold/30 pl-3">
                    <p className="font-semibold text-foreground text-[11px] mb-1">Ordinal feature (Rank)</p>
                    <p>Rank has a natural military hierarchy. The model preserves this order by converting each rank to a number based on its position, so that splits like <span className="font-mono text-foreground">"Rank ≤ Private?"</span> meaningfully separate lower ranks from higher ones. The hierarchy used is:</p>
                    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 mt-2">
                      {["Private", "Corporal", "Sergeant", "Lieutenant", "Captain", "Major", "Colonel", "General"].map((rank, i) => (
                        <span key={rank} className="inline-flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded bg-gold/10 border border-gold/25 text-foreground font-mono text-[10px]">{i}</span>
                          <span className="text-foreground text-[11px]">{rank}</span>
                          {i < 7 && <span className="text-muted-foreground/40 mx-0.5">→</span>}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2">A split like <span className="font-mono text-foreground">"Rank ≤ Private?"</span> asks: "Is this soldier a Private (0) or lower?" — meaning Privates go to the "Yes" branch and all higher ranks (Corporal through General) go to "No".</p>
                  </div>

                  <div className="border-l-2 border-teal/30 pl-3">
                    <p className="font-semibold text-foreground text-[11px] mb-1">Nominal features (Place of Birth, Occupation, Marital Status)</p>
                    <p>These categories have no inherent order — "England" is not greater than "Scotland", and "Labourer" is not above "Farmer". Assigning arbitrary numbers (England = 1, Scotland = 2) would mislead the model into thinking Scotland {">"} England, creating false patterns.</p>
                    <p className="mt-1.5">
                      Instead, the model uses <span className="font-semibold text-foreground">one-hot encoding</span>: each category becomes its own yes/no column. For example, "Place of Birth" with values like England, Scotland, and Ireland becomes three separate columns: <span className="font-mono text-foreground">Place_of_Birth_England</span>, <span className="font-mono text-foreground">Place_of_Birth_Scotland</span>, and <span className="font-mono text-foreground">Place_of_Birth_Ireland</span>. Each soldier gets a 1 in the column matching their birthplace and 0s everywhere else.
                    </p>
                    <p className="mt-1.5">
                      This is why tree splits on these features appear as simple equality questions like <span className="font-mono text-foreground">"Place of Birth = England?"</span> rather than <span className="font-mono text-foreground">"Place of Birth ≤ England?"</span> — because the model is really asking "is this soldier's England column equal to 1?"
                    </p>
                  </div>
                </div>
              </div>
            </WireBox>
        </>
      )}

      {method === "logistic_regression" && (
        <>
          <div id="export-capture">
            <ExpandableViz label="FEATURE COEFFICIENTS" filterLabel={`Features: ${displayFeatures.join(", ")} · Positive = increases court martial likelihood, Negative = decreases it`}>
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Labels:</span>
                  <button onClick={() => setCoeffLabelSide("left")} className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffLabelSide === "left" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                    )}>Left</button>
                  <button onClick={() => setCoeffLabelSide("right")} className={cn(
                    "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                    coeffLabelSide === "right" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                  )}>Right</button>
                  <span className="w-px h-4 bg-border/50 mx-1" />
                  <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Sort:</span>
                <button onClick={() => setCoeffSort("magnitude")} className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                  coeffSort === "magnitude" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                )}>Magnitude</button>
                  <button onClick={() => setCoeffSort("positive")} className={cn(
                      "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffSort === "positive" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                    )}>Positive → Negative</button>
                  <button onClick={() => setCoeffSort("negative")}
                    className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffSort === "negative" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                  )}>Negative → Positive</button>
              </div>
              <div className="space-y-1.5 py-2">
                {sortedCoeffs.map((c) => {
                    const pct = (Math.abs(c.value) / maxCoeff) * 100;
                    const isPositive = c.value > 0;
                  const labelSpan = (<span className={cn(
                    "min-w-[260px] text-xs text-muted-foreground flex-shrink-0",
                    coeffLabelSide === "left" ? "text-right" : "text-left"
                    )}>{c.feature}</span>
                  );
                    const valueSpan = (
                      <span className={cn("w-[60px] text-xs font-mono tabular-nums flex-shrink-0",
                        coeffLabelSide === "left" ? "text-right" : "text-left",
                          isPositive ? "text-olive" : "text-rust"
                      )}>
                        {isPositive ? "+" : ""}{c.value.toFixed(2)}
                      </span>
                    );
                  return (
                    <div key={c.feature} className="flex items-center gap-3 text-sm font-body">
                      {coeffLabelSide === "left" ? labelSpan : valueSpan}
                        <div className="flex-1 flex items-center h-7 relative">
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
                          {isPositive ? (
                            <div className="absolute left-1/2 h-5 rounded-r-sm bg-olive/70" style={{ width: `${pct / 2}%` }} />
                          ) : (
                              <div className="absolute h-5 rounded-l-sm bg-rust/70" style={{ width: `${pct / 2}%`, right: "50%" }} />
                          )}
                        </div>
                      {coeffLabelSide === "left" ? valueSpan : labelSpan}
                    </div>
                  );
                })}
              </div>
              <div className={cn("flex justify-between text-[10px] text-muted-foreground/60 font-body mt-2",
                  coeffLabelSide === "left" ? "px-[260px]" : "px-[60px]"
                )}>
                  <span>Decreases likelihood</span>
                  <span>Increases likelihood</span>
              </div>
            </ExpandableViz>
            </div>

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
                        <span className="font-semibold text-foreground">Precision</span> is the fraction of soldiers flagged as court-martialled who actually were. <span className="font-semibold text-foreground">Recall</span> is the fraction of actual court-martialled soldiers the model successfully identifies. <span className="font-semibold text-foreground">AUC</span> (Area Under the ROC Curve) measures discrimination ability across all possible classification thresholds. {lrResults.metrics.auc.toFixed(2)} means the model ranks a randomly chosen court-martialled soldier higher than a non-court-martialled one {Math.round(lrResults.metrics.auc * 100)}% of the time.{Object.keys(filteredRefCats).length > 0 && (<> Coefficients are relative to reference categories: {Object.entries(filteredRefCats).map(([k,v]) => `${v} (${k})`).join(", ")}.</>)}{excludedFeatures.length > 0 && <> Showing {displayFeatures.length} of {allAvailableFeatures.length} features.</>}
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

            <WireBox dashed={false} label="HOW THIS ANALYSIS WORKS"
              >
                <div className="space-y-3 text-xs font-body text-muted-foreground leading-relaxed">
                  <p>
                    Logistic regression models the probability that a soldier was court-martialled as a function of their demographic features. Unlike a decision tree that produces rules, logistic regression fits a single mathematical equation. Specifically, it learns a <span className="font-semibold text-foreground">coefficient (weight)</span> for each feature value that represents the change in log-odds of court martial.
                  </p>
                  <p>
                    Before training, each categorical feature is <span className="font-semibold text-foreground">one-hot encoded</span>: for instance, the "Rank" feature becomes separate binary columns for Private, Corporal, Sergeant,  etc. One category per feature is dropped as the <span className="font-semibold text-foreground">reference category</span> to avoid mathematical redundancy. All coefficients are then interpreted relative to this reference. A coefficient of +0.8 on "Rank: Private" means Privates have 0.8 higher log-odds of court martial compared to the dropped reference rank.
                  </p>

                    <p>
                      In practical terms, a coefficient of +1.0 roughly <span className="font-semibold text-foreground">triples</span> the odds of court martial compared to the reference, while -1.0 roughly <span className="font-semibold text-foreground">divides them by three</span>. Values near zero indicate little independent effect. The bar chart above visualizes these coefficients: green bars extending right increase court martial likelihood, red bars extending left decrease it, and longer bars indicate stronger effects.
                </p>
                  <p>
                    The model uses <span className="font-semibold text-foreground">balanced class weighting</span> to handle the low court martial rate (~1.7%). The dataset is split 80/20 into training and test sets. The model learns coefficients from the training set and is evaluated on unseen test data to prevent overfitting.
                  </p>
                    <p>
                      The <span className="font-semibold text-foreground">AUC (Area Under the Curve)</span> score measures how well the model distinguishes between the two groups across all possible thresholds. An AUC of 0.5 means no better than random; 1.0 means perfect separation. Values above 0.7 are generally considered useful for identifying meaningful patterns.
                    </p>
                </div>
              </WireBox>
        </>
      )}

      {method === "naive_bayes" && (
          <>
            <div id="export-capture">
            <ExpandableViz label="CONFUSION MATRIX" filterLabel={matrixTransposed
              ? "Rows = predicted offence, Columns = actual offence. Darker cells = higher count."
              : "Rows = actual offence, Columns = predicted offence. Darker cells = higher count."}>
                <div className="flex items-center gap-2 mb-4">
                    <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Axes:</span>
                    <button onClick={() => setMatrixTransposed(false)} className={cn(
                        "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                        !matrixTransposed ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                      )}>Actual × Predicted</button>
                    <button onClick={() => setMatrixTransposed(true)}
                      className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                        matrixTransposed ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground hover:bg-olive/5 hover:border-olive/30"
                    )}>Predicted × Actual</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="text-xs font-body border-collapse mx-auto">
                    <thead>
                      <tr>
                          <th />
                          <th />
                          <th colSpan={offenceLabels.length} className="text-center text-[10px] font-body font-semibold text-olive/70 tracking-widest uppercase pb-1">
                              ← {matrixTransposed ? "Actual" : "Predicted"} →
                          </th>
                      </tr>
                      <tr>
                          <th />
                          <th className="px-1 py-2 text-left font-semibold text-muted-foreground min-w-[100px]" />
                          {offenceLabels.map((label) => (
                            <th key={label} className="px-1 py-2 text-center font-semibold text-muted-foreground"
                              style={{ writingMode: "vertical-rl", minWidth: "32px", maxWidth: "40px", height: "100px" }}>
                                <span className="text-[10px]">{label}</span>
                            </th>
                          ))}
                      </tr>
                    </thead>
                      <tbody>
                        {confusionMatrix.map((_, ri) => (
                          <tr key={ri}>
                            {ri === 0 && (<td rowSpan={confusionMatrix.length} className="pr-2 align-middle">
                                <span className="text-[10px] font-body font-semibold text-olive/70 tracking-widest uppercase"
                                    style={{writingMode: "vertical-rl", transform: "rotate(180deg)"}}>
                                    ← {matrixTransposed ? "Predicted" : "Actual"} →
                                </span>
                            </td>)}
                            <td className="px-1 py-1 font-medium text-foreground whitespace-nowrap text-[11px]">{offenceLabels[ri]}</td>
                            {confusionMatrix[0].map((_, ci) => {
                                const val = matrixTransposed ? confusionMatrix[ci][ri] : confusionMatrix[ri][ci];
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
            </div>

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
                    <span className="font-semibold text-foreground">Overall Accuracy</span> is the percentage of soldiers whose offence type was correctly predicted across all 11 categories. <span className="font-semibold text-foreground">Top-3 Precision</span> measures accuracy for the three most common offences (AWOL, Drunkenness, Disobedience), which have the most training examples. Rarer offences are harder to predict because the model has fewer examples to learn from. Confusions between similar offences (e.g., AWOL and Desertion) are themselves historically meaningful. They indicate which offences were committed by soldiers with similar  backgrounds.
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

          <WireBox dashed={false} label="HOW THIS ANALYSIS WORKS">
              <div className="space-y-3 text-xs font-body text-muted-foreground leading-relaxed">
                <p>
                  Naive Bayes is a probabilistic classifier based on <span className="font-semibold text-foreground">Bayes' theorem</span>. Unlike the other two methods which predict whether a soldier was court-martialled, this model predicts <span className="font-semibold text-foreground">which offence</span> a court-martialled soldier was charged with, based on their demographic  profile.
                </p>
                <p>
                  The algorithm works by building probability tables during training. For each offence type, it calculates the probability of each feature value. For example, the probability that a soldier charged with AWOL was a Private, or the probability that a soldier charged with Drunkenness was born in Ontario. When classifying a new soldier, it multiplies these probabilities together for each offence and picks the one with the highest combined probability.
                  </p>

                  <p>
                    The "naive" in Naive Bayes refers to the <span className="font-semibold text-foreground">independence assumption</span>: the model treats each feature as if it's statistically independent of every other feature. In reality, features like Rank and Occupation are correlated, but this simplification makes the model fast and surprisingly effective, especially for multi-class problems with limited data.
                </p>
                <p>
                    The <span className="font-semibold text-foreground">confusion matrix</span> is the primary evaluation tool. Each row represents soldiers who actually committed a specific offence; each column shows what the model predicted. Diagonal cells (highlighted in green) are <span className="font-semibold text-foreground">correct predictions</span>. Off-diagonal cells are errors, and these errors are themselves informative. When the model frequently confuses Disobedience with Insubordination, it means soldiers charged with these offences had very similar demographic profiles, suggesting the distinction may have been more about the specific incident than the soldier's background.
                </p>
                  <p>
                  Rarer offences (Equipment deficiency, Disgraceful conduct) have fewer training examples, which inherently limits prediction accuracy. The model is trained on approximately 10,000 courts martial records, split 80/20 for training and testing, with offences grouped into the 11 most common categories.
                  </p>
              </div>
            </WireBox>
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
                <p className="text-xs italic text-muted-foreground leading-relaxed mb-3">
                  Technical details about the model configuration, data encoding, and train/test split used for this analysis. These parameters control how the algorithm processes the raw data and what constraints are placed on the model  during training.
                </p>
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
            <WireButton filled accent className="gap-2 text-sm py-2.5 px-6" onClick={async() => {
              const el = document.getElementById("export-capture")
              let imageData: string | undefined
              if(el) {
                  try {
                    const canvas = await html2canvas(el, {backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false})
                    imageData = canvas.toDataURL("image/png")
                  } catch(e) { console.warn("Chart capture failed:", e) }
              }
              const base = {title: info.label, subtitle: info.subtitle}
              let payload;
              if (method === "decision_tree") {
                payload = {...base, insights: treeFindings, modelPerformance: [{label: "Precision", value: "78%"}, {label: "Recall", value: "72%"}, {label: "Accuracy", value: "85%"}], imageData}
              } else if (method === "logistic_regression") {
                payload = {...base, insights: regressionFindings, modelPerformance: [{label: "Precision", value: `${Math.round(lrResults.metrics.precision * 100)}%`}, {label: "Recall", value: `${Math.round(lrResults.metrics.recall * 100)}%`}, {label: "AUC Score", value: lrResults.metrics.auc.toFixed(2)}], imageData}
              } else {
                payload = {...base, insights: bayesFindings, modelPerformance: [{label: "Overall Accuracy", value: "64%"}, {label: "Top-3 Precision", value: "70%"}, {label: "Offence Classes", value: "11"}], imageData}
              }
              setExportPayload(payload)
              navigate(`/export?from=${method}`)
            }}>
              <Download className="w-4 h-4" /> Export Results
            </WireButton>
        </div>

        <HelpFloatMenu manualSectionId="um-ml" />
    </PageLayout>
  );
};

export default AdvancedResults;
