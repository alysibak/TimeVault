import { useSearchParams, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { ChevronDown, ChevronUp, ArrowRight, ArrowLeft, Maximize2, X, Download } from "lucide-react";
import { SaveToDashboard } from "@/components/SaveToDashboard";
import { cn } from "@/lib/utils";

const ExpandableViz = ({ label, filterLabel, children }: { label: string; filterLabel?: string; children: React.ReactNode }) => {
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
                        <button
                            onClick={() => setExpanded(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-body border border-border rounded-md hover:bg-secondary transition-colors"
                        >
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
                <button
                    onClick={() => setExpanded(true)}
                    className="absolute top-0 right-0 p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                    title="Expand fullscreen"
                >
                    <Maximize2 className="w-4 h-4" />
                </button>
                {children}
            </div>
        </WireBox>
    );
};

const analysisGoals: Record<string, { label: string; technical: string }> = {
  clustering: { label: "Cluster Similar Groups", technical: "K-Means Clustering" },
  hierarchical: { label: "Show Group Relationships", technical: "Hierarchical Clustering" },
  outlier: { label: "Detect Outlier Groups", technical: "Anomaly Detection" },
};

const dimLabels: Record<string, string> = {
  unit: "Unit", rank: "Rank", enlistment_year: "Enlistment Year",
  year_of_birth: "Year of Birth", place_of_birth: "Place of Birth",
  occupation: "Occupation", marital_status: "Marital Status",
};
const featureLabels: Record<string, string> = {
  offence_type: "Offence Type Distribution",
  offence_freq: "Offence Frequency",
  rank_comp: "Rank Composition",
  marital_comp: "Marital Status Composition",
  occupation_comp: "Occupation Composition",
  birthplace_comp: "Birthplace Composition",
  enlistment_comp: "Enlistment Year Composition",
};

const colHeaders: Record<string, string> = {
  offence_type: "Offence Type",
  offence_freq: "Offence Freq.",
  rank_comp: "Rank %",
  marital_comp: "Married %",
  occupation_comp: "Occupation %",
  birthplace_comp: "Birthplace %",
  enlistment_comp: "Enlistment %",
};

const sampleGroups: Record<string, string[]> = {
  unit: ["1st Battalion", "3rd Battalion", "7th Battalion", "10th Battalion", "14th Battalion"],
  rank: ["Cadet", "Private", "Corporal", "Sergeant", "Sergeant-Major", "Lieutenant", "Captain", "Major", "Colonel", "General"],
  enlistment_year: ["1914", "1915", "1916", "1917", "1918"],
  year_of_birth: ["1880–1885", "1886–1890", "1891–1895", "1896–1900", "1901–1905"],
  place_of_birth: ["Dublin", "Cork", "Belfast", "Galway", "Limerick"],
  occupation: ["Agriculture", "Industrial & Skilled Trades", "Maritime & Fishing", "Military & Government", "Service & Retail"],
  marital_status: ["Single", "Married", "Widowed", "Divorced", "Unknown"],
};

function makeHeatmap(groups: string[], featureIds: string[]) {
    const seeds = [
        [0.85, 0.42, 0.71, 0.88, 0.35, 0.62, 0.48],
        [0.79, 0.38, 0.68, 0.82, 0.31, 0.55, 0.44],
        [0.32, 0.65, 0.29, 0.61, 0.55, 0.73, 0.67],
        [0.28, 0.71, 0.34, 0.58, 0.48, 0.41, 0.59],
        [0.55, 0.22, 0.88, 0.92, 0.19, 0.37, 0.26],
    ];
    const clusterAssignments = [1, 1, 2, 2, 3];
    const allFeatureKeys = ["offence_type", "offence_freq", "rank_comp", "marital_comp", "occupation_comp", "birthplace_comp", "enlistment_comp"];

    return groups.map((group, gi) => {
        const row: Record<string, string | number> = { group, cluster: clusterAssignments[gi] };
        featureIds.forEach((fid) => {
            const fidIdx = allFeatureKeys.indexOf(fid);
            row[fid] = seeds[gi]?.[fidIdx >= 0 ? fidIdx : 0] ?? 0.5;
        });
        return row;
    });
}

function makeTree(groups: string[]) {
    return {
        tree: [
            `┌─ ${groups[0]}`,
            `├─ ${groups[1]}      ── closest pair (87%)`,
            "│",
            `├─ ${groups[2]}`,
            `├─ ${groups[3]}     ── moderate similarity (76%)`,
            "│",
            `└─ ${groups[4]}     ── most distinct`,
        ],
        summary: [
            `${groups[0]} and ${groups[1]} form the closest pair.`,
            `${groups[2]} and ${groups[3]} form a broader cluster with moderate similarity.`,
            `${groups[4]} is the most distinct from all other groups.`,
        ],
        pairs: [
            { a: groups[0], b: groups[1], score: "87%" },
            { a: groups[2], b: groups[3], score: "76%" },
            { a: groups[0], b: groups[4], score: "34%" },
        ],
    };
}

function makeOutliers(groups: string[], featureIds: string[]) {
    const featureNames = featureIds.map((f) => featureLabels[f] || f);
    return {
        outliers: [
            { group: groups[4], severity: "Highly unusual", pct: 92, reasons: [`Unusually high ${featureNames[0]?.toLowerCase() || "offence pattern"}`, `High concentration in ${featureNames[1]?.toLowerCase() || "frequency"}`, `Less common ${featureNames[2]?.toLowerCase() || "composition"}`] },
            { group: groups[2], severity: "Moderately unusual", pct: 61, reasons: [`Above-average ${featureNames[1]?.toLowerCase() || "frequency"}`, `Distinct ${featureNames[featureIds.length > 3 ? 3 : 0]?.toLowerCase() || "pattern"}`] },
            { group: groups[1], severity: "Slightly unusual", pct: 38, reasons: [`Minor variation in ${featureNames[featureIds.length > 2 ? 2 : 0]?.toLowerCase() || "distribution"}`] },
        ],
    };
}

const HeatCell = ({ value }: { value: number }) => {
    const intensity = Math.round(value * 100);
    const bg =
        value > 0.7
            ? "bg-rust/80 text-parchment"
            : value > 0.5
            ? "bg-gold/60 text-foreground"
            : value > 0.3
            ? "bg-gold/30 text-foreground"
            : "bg-secondary text-muted-foreground";
    return (
        <td className={cn("px-4 py-3 text-center text-sm font-mono tabular-nums", bg)}>
            {intensity}%
        </td>
    );
};

const AdvancedResults = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [showDetails, setShowModelDetails] = useState(false);
  const method = params.get("method") || "clustering";
  const dimension = params.get("dimension") || "unit";
  const featureIds = (params.get("features") || "").split(",").filter(Boolean);
  const goal = analysisGoals[method];
  const compLabel = dimLabels[dimension] || dimension;

  const groups = sampleGroups[dimension] || sampleGroups.unit;
  const featNames = featureIds.map((f) => featureLabels[f] || f);
  const filterLabel = `Features: ${featNames.join(", ")}`;
  const heatmapData = useMemo(() => makeHeatmap(groups, featureIds), [groups, featureIds]);
  const hierarchicalData = useMemo(() => makeTree(groups), [groups]);
  const outlierData = useMemo(() => makeOutliers(groups, featureIds), [groups, featureIds]);

  const summaries = [
      { id: 1, summary: `Higher values across ${featNames.slice(0, 2).join(" and ").toLowerCase() || "selected features"}, indicating a distinct disciplinary profile.` },
      { id: 2, summary: `Lower values overall with more balanced ${featNames[featNames.length - 1]?.toLowerCase() || "composition"}, suggesting a broader distribution.` },
      { id: 3, summary: `Concentrated around specific ${compLabel.toLowerCase()} characteristics with high variation in ${featNames[0]?.toLowerCase() || "selected features"}.` },
  ];

  const similarity = { mostSimilar: { a: groups[0], b: groups[1], score: 87 }, mostDifferent: { a: groups[4], b: groups[2], score: 29 } };

  return (
    <PageLayout
      code="P-07R"
      title={`${goal?.label}`}
      subtitle={`Grouped by ${compLabel}`}
    >
      {method === "clustering" && (
        <ExpandableViz label={`CLUSTER HEATMAP — BY ${compLabel.toUpperCase()}`} filterLabel={filterLabel}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body border-collapse">
              <thead>
                <tr className="border-b-2 border-border">
                  <th className="text-left px-4 py-3 font-semibold">{compLabel}</th>
                  <th className="text-center px-4 py-3 font-semibold">Cluster</th>
                  {featureIds.map((fid) => (
                    <th key={fid} className="text-center px-4 py-3 font-semibold">{colHeaders[fid] || fid}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heatmapData.map((row) => (
                <tr key={row.group as string} className="border-b border-border/50">
                  <td className="px-4 py-3 font-medium whitespace-nowrap text-base">{row.group as string}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn(
                      "text-xs font-mono px-2.5 py-1 rounded-sm",
                      row.cluster === 1 ? "bg-olive/20 text-olive" :
                      row.cluster === 2 ? "bg-teal/20 text-teal" :
                      "bg-rust/20 text-rust"
                    )}>
                      Cluster {row.cluster as number}
                    </span>
                  </td>
                  {featureIds.map((fid) => (
                    <HeatCell key={fid} value={row[fid] as number} />
                  ))}
                </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground font-body mt-3 italic">
            Darker cells indicate stronger patterns. Rows are coloured by cluster assignment.
          </p>
        </ExpandableViz>
      )}

      {method === "hierarchical" && (
        <ExpandableViz label={`RELATIONSHIP TREE — BY ${compLabel.toUpperCase()}`} filterLabel={filterLabel}>
          <div className="bg-secondary/50 rounded-sm p-6 font-mono text-sm leading-loose whitespace-pre">
            {hierarchicalData.tree.map((line, i) => (
            <div key={i}>{line}</div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground font-body mt-3 italic">
              {compLabel}s that connect lower in the tree are more similar to each other.
          </p>
        </ExpandableViz>
      )}

      {method === "outlier" && (
        <ExpandableViz label={`OUTLIER SEVERITY — BY ${compLabel.toUpperCase()}`} filterLabel={filterLabel}>
          <div className="space-y-5">
            {outlierData.outliers.map((o) => (
            <div key={o.group} className="panel p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-serif font-semibold text-base">{o.group}</span>
                <span className={cn(
                  "text-xs font-body font-semibold px-3 py-1 rounded-sm",
                  o.pct > 80 ? "bg-rust/20 text-rust" :
                  o.pct > 50 ? "bg-gold/20 text-gold-dark" :
                  "bg-secondary text-muted-foreground"
                )}>
                  {o.severity}
                </span>
              </div>
              <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    o.pct > 80 ? "bg-rust" : o.pct > 50 ? "bg-gold" : "bg-olive"
                  )}
                  style={{ width: `${o.pct}%` }}
                />
              </div>
            </div>
            ))}
          </div>
        </ExpandableViz>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
        {method === "clustering" && (
          <>
            <WireBox dashed={false} accent="olive" label="CLUSTER SUMMARY">
              <div className="space-y-6">
                {summaries.map((c) => (
                  <div key={c.id} className="text-base font-body">
                    <span className={cn(
                      "font-mono font-semibold px-2.5 py-1 rounded-sm mr-2 text-sm",
                      c.id === 1 ? "bg-olive/20 text-olive" :
                      c.id === 2 ? "bg-teal/20 text-teal" :
                      "bg-rust/20 text-rust"
                    )}>
                      Cluster {c.id}
                    </span>
                    <p className="mt-3 text-muted-foreground leading-relaxed">{c.summary}</p>
                  </div>
                ))}
              </div>
            </WireBox>
            <WireBox dashed={false} accent="gold" label={`${compLabel.toUpperCase()} SIMILARITY SCORE`}>
              <div className="space-y-6 text-base font-body">
                <div>
                  <p className="font-semibold text-foreground mb-1.5">Most similar pair</p>
                  <p className="text-muted-foreground leading-relaxed">
                    {similarity.mostSimilar.a} ↔ {similarity.mostSimilar.b}:{" "}
                    <span className="font-mono font-semibold text-olive">{similarity.mostSimilar.score}%</span>
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-foreground mb-1.5">Most different pair</p>
                  <p className="text-muted-foreground leading-relaxed">
                    {similarity.mostDifferent.a} ↔ {similarity.mostDifferent.b}:{" "}
                    <span className="font-mono font-semibold text-rust">{similarity.mostDifferent.score}%</span>
                  </p>
                </div>
              </div>
            </WireBox>
          </>
        )}

        {method === "hierarchical" && (
          <>
            <WireBox dashed={false} accent="olive" label={`${compLabel.toUpperCase()} RELATIONSHIP SUMMARY`}>
              <ul className="space-y-4 text-base font-body text-muted-foreground">
                {hierarchicalData.summary.map((s, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <ArrowRight className="w-5 h-5 text-olive flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ul>
            </WireBox>
            <WireBox dashed={false} accent="gold" label={`${compLabel.toUpperCase()} SIMILARITY TABLE`}>
              <table className="w-full text-base font-body">
                <thead>
                  <tr className="border-b-2 border-border">
                    <th className="text-left py-2.5">{compLabel} Pair</th>
                    <th className="text-right py-2.5">Similarity</th>
                  </tr>
                </thead>
                <tbody>
                  {hierarchicalData.pairs.map((p, i) => (
                    <tr key={i} className="border-b border-border/40">
                      <td className="py-3 text-muted-foreground">{p.a} / {p.b}</td>
                      <td className="py-3 text-right font-mono font-semibold">{p.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </WireBox>
          </>
        )}

        {method === "outlier" && (
          <>
            <WireBox dashed={false} accent="rust" label={`WHY IS THIS ${compLabel.toUpperCase()} AN OUTLIER?`}>
              <div className="space-y-8">
                {outlierData.outliers.map((o) => (
                <div key={o.group} className="font-body">
                  <p className="font-semibold text-foreground text-lg mb-3">{o.group}</p>
                  <ul className="space-y-2.5">
                    {o.reasons.map((r, i) => (
                    <li key={i} className="flex items-start gap-3 text-muted-foreground text-base">
                      <span className="text-rust mt-0.5 text-lg">•</span>
                      <span className="leading-relaxed">{r}</span>
                    </li>
                    ))}
                  </ul>
                </div>
                ))}
              </div>
            </WireBox>
            <div />
          </>
        )}
      </div>

      <div className="panel mt-8 p-5">
        <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setShowModelDetails(!showDetails)}
        >
            <span className="text-sm font-body font-semibold text-foreground">Model Details</span>
            {showDetails ? (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            )}
        </div>
        {showDetails && (
          <div className="mt-4 space-y-2.5 text-sm font-body text-muted-foreground">
              <p><span className="font-semibold text-foreground">Method:</span> {goal?.technical}</p>
              <p><span className="font-semibold text-foreground">Grouping variable:</span> {compLabel}</p>
              <p><span className="font-semibold text-foreground">Features:</span> {featNames.length > 0 ? featNames.join(", ") : "Default profile"}</p>
              <p><span className="font-semibold text-foreground">Groups analyzed:</span> {groups.length}</p>
          </div>
        )}
      </div>

      <div className="flex justify-center gap-4 mt-10">
        <WireButton onClick={() => navigate("/advanced")} className="gap-2 text-sm py-2.5 px-6">
            <ArrowLeft className="w-4 h-4" /> Change ML Configuration
        </WireButton>
          <WireButton filled accent onClick={() => navigate("/export")} className="gap-2 text-sm py-2.5 px-6">
            <Download className="w-4 h-4" /> Export Results
          </WireButton>
        <SaveToDashboard reportName={method === "clustering" ? "K-Means Clustering" : method === "hierarchical" ? "Hierarchical Clustering" : "Anomaly Detection"} reportType="Pattern Analysis" />
      </div>
    </PageLayout>
  );
};

export default AdvancedResults;
