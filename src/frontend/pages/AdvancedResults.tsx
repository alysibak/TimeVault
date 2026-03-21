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
  const [treeLayout, setTreeLayout]   = useState<"vertical"|"horizontal">("vertical");
  const [coeffLabelSide, setCoeffLabelSide] = useState<"left"|"right">("left");
  const [coeffSort, setCoeffSort]  = useState<"magnitude"|"positive"|"negative">("magnitude");
  const [matrixTransposed, setMatrixTransposed]  = useState(false);
  const method = params.get("method") || "decision_tree";
  const featuresParam = params.get("features");
  const selectedFeatures = featuresParam
    ? decodeURIComponent(featuresParam).split(",") : null;
  const info = methodInfo[method] || methodInfo.decision_tree;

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
  const regressionFindings = buildRegressionFindings(
    filteredCoeffs, displayFeatures, excludedFeatures
  );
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
          <ExpandableViz label="DECISION TREE" filterLabel={`Features: ${displayFeatures.join(", ")}`}>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Layout:</span>
                <button onClick={() => setTreeLayout("vertical")}
                  className={cn( "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                    treeLayout === "vertical" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                  )}>Vertical</button>
                <button onClick={() => setTreeLayout("horizontal")}
                    className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      treeLayout === "horizontal" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                    )}>Horizontal</button>
            </div>
            {treeLayout === "vertical" ? (
              <div className="bg-secondary/50 rounded-sm p-6 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre overflow-x-auto">
                {treeLines.map((line, i) => (
                  <div key={i} className={line.includes("Court martial rate") ? "text-foreground" : "text-muted-foreground"}>
                    {line}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-secondary/50 rounded-sm p-6 overflow-x-auto">
                <HTreeNode node={treeStructure} />
              </div>
            )}
            <p className="text-xs text-muted-foreground font-body mt-3 italic">
                {treeLayout === "vertical"
                  ? "Read top to bottom. Each branch splits soldiers into subgroups based on the feature that best separates court-martialled from non-court-martialled soldiers."
                  : "Read left to right. Each node branches into subgroups based on the feature that best separates court-martialled from non-court-martialled soldiers."}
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
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Labels:</span>
                  <button onClick={() => setCoeffLabelSide("left")} className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffLabelSide === "left" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                    )}>Left</button>
                  <button onClick={() => setCoeffLabelSide("right")} className={cn(
                    "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                    coeffLabelSide === "right" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                  )}>Right</button>
                  <span className="w-px h-4 bg-border/50 mx-1" />
                  <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Sort:</span>
                <button onClick={() => setCoeffSort("magnitude")} className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                  coeffSort === "magnitude" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                )}>Magnitude</button>
                  <button onClick={() => setCoeffSort("positive")} className={cn(
                      "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffSort === "positive" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                    )}>Positive → Negative</button>
                  <button onClick={() => setCoeffSort("negative")}
                    className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                      coeffSort === "negative" ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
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
            <ExpandableViz label="CONFUSION MATRIX" filterLabel={matrixTransposed
              ? "Rows = predicted offence, Columns = actual offence. Darker cells = higher count."
              : "Rows = actual offence, Columns = predicted offence. Darker cells = higher count."}>
                <div className="flex items-center gap-2 mb-4">
                    <span className="text-[10px] text-muted-foreground/60 font-body mr-1">Axes:</span>
                    <button onClick={() => setMatrixTransposed(false)} className={cn(
                        "text-[11px] px-3 py-1 rounded border font-body transition-colors",
                        !matrixTransposed ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
                      )}>Actual × Predicted</button>
                    <button onClick={() => setMatrixTransposed(true)}
                      className={cn("text-[11px] px-3 py-1 rounded border font-body transition-colors",
                        matrixTransposed ? "bg-olive/15 border-olive/40 text-foreground" : "border-border/50 text-muted-foreground hover:text-foreground"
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
