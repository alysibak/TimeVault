import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import {
  Layers,
  GitBranch,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const goals = [
    {
        id: "clustering",
        icon: Layers,
        label: "Cluster Similar Groups",
        desc: "Find groups that share similar disciplinary patterns.",
        technical: "K-Means Clustering",
        explanation:
            "This groups units, ranks, or other categories that have similar offence, demographic, and service-related profiles.",
    },
    {
        id: "hierarchical",
        icon: GitBranch,
        label: "Show Group Relationships",
        desc: "See how groups relate to each other in a hierarchy.",
        technical: "Hierarchical Clustering",
        explanation:
            "This builds a tree structure showing which groups are most similar and which are more distinct.",
    },
    {
        id: "outlier",
        icon: AlertTriangle,
        label: "Detect Outlier Groups",
        desc: "Identify groups that stand out from the rest.",
        technical: "Anomaly Detection",
        explanation:
            "This highlights units, ranks, or occupations with unusually different disciplinary patterns.",
    },
];

const dimensions = [
  { id: "unit", label: "Unit" },
  { id: "rank", label: "Rank" },
  { id: "enlistment_year", label: "Enlistment Year" },
  { id: "year_of_birth", label: "Year of Birth" },
  { id: "place_of_birth", label: "Place of Birth" },
  { id: "occupation", label: "Occupation" },
  { id: "marital_status", label: "Marital Status" },
];
const featureOpts = [
  { id: "offence_type", label: "Offence type distribution", recommended: true },
  { id: "offence_freq", label: "Offence frequency", recommended: true },
  { id: "rank_comp", label: "Rank composition", recommended: true },
  { id: "marital_comp", label: "Marital status composition", recommended: false },
  { id: "occupation_comp", label: "Occupation composition", recommended: false },
  { id: "birthplace_comp", label: "Birthplace composition", recommended: false },
  { id: "enlistment_comp", label: "Enlistment year composition", recommended: false },
];


const Advanced = () => {
    const navigate = useNavigate();
  const [goal, setSelectedGoal] = useState<string | null>(null);
    const [comparison, setSelectedComparison] = useState<string | null>(null);
  const [features, setFeatures] = useState<Record<string, boolean>>(
      Object.fromEntries(featureOpts.map((f) => [f.id, f.recommended]))
  );
    const toggleFeature = (id: string) => setFeatures((prev) => ({ ...prev, [id]: !prev[id] }));

  const featLabels = featureOpts.filter((f) => features[f.id]).map((f) => f.label);
    const featIds = featureOpts.filter((f) => features[f.id]).map((f) => f.id);
  const canRun = goal && comparison && featLabels.length > 0;
    const goalObj = goals.find((g) => g.id === goal);
  const compLabel = dimensions.find((c) => c.id === comparison)?.label;
    const handleRun = () => {
      if (!canRun) return;
      navigate(`/advanced-results?method=${goal}&dimension=${comparison}&features=${featIds.join(",")}`);
    };

    const summary = canRun
      ? `The system will group records by ${compLabel}, build multi-feature profiles using ${featLabels.slice(0, 3).join(", ").toLowerCase()}${featLabels.length > 3 ? `, and ${featLabels.length - 3} more` : ""}, and run ${goalObj?.technical}.`
      : "Complete steps 1–3 above to run the analysis.";

  return (
      <PageLayout
        code="P-07"
        title="Machine Learning Analysis"
        subtitle="Use machine learning to find patterns, relationships, and unusual groups in WWI courts martial data."
      >
        <p className="text-xs text-muted-foreground font-body text-center -mt-3 mb-2">
          This tool compares groups such as units, ranks, occupations, or birthplaces using multiple disciplinary and demographic characteristics.
        </p>

        <WireBox dashed={false} label="STEP 1: WHAT WOULD YOU LIKE TO FIND?">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {goals.map((goal) => (
                <div
                  key={goal.id}
                  className={cn(
                      "panel cursor-pointer transition-all relative group",
                      goal === goal.id
                        ? "border-olive bg-olive/5 shadow-md"
                        : "hover:border-olive/40 hover:shadow-sm"
                  )}
                  onClick={() => { setSelectedGoal(goal.id); }}
                >
                  <goal.icon
                      className={cn(
                        "w-6 h-6 mb-2",
                        goal === goal.id ? "text-olive" : "text-muted-foreground"
                      )}
                  />
                  <p className="font-serif font-semibold text-sm mb-0.5">{goal.label}</p>
                  <p className="text-xs text-muted-foreground font-body mb-2">{goal.desc}</p>
                  <p className="text-[10px] text-muted-foreground/60 font-mono mb-2">
                    Method: {goal.technical}
                  </p>
                  <p className="text-xs text-muted-foreground/80 font-body italic leading-relaxed">
                    {goal.explanation}
                  </p>
                </div>
            ))}
          </div>
        </WireBox>

        <WireBox dashed={false} label="STEP 2: WHICH GROUPS SHOULD THE SYSTEM COMPARE?">
            <p className="text-xs text-muted-foreground mb-3 font-body">
              The selected category becomes the main grouping variable for the analysis.
            </p>
            <div className="flex flex-wrap gap-2">
              {dimensions.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className={cn(
                        "px-4 py-2 text-sm font-body font-medium border rounded-md transition-all",
                        comparison === type.id
                          ? "border-olive bg-olive/10 text-olive shadow-sm"
                          : "border-border bg-card text-foreground hover:border-olive/40 hover:bg-olive/5"
                    )}
                    onClick={() => { setSelectedComparison(type.id); }}
                  >
                    {type.label}
                  </button>
              ))}
            </div>
            {comparison && (
              <p className="text-xs text-muted-foreground mt-3 font-body italic">
                → The system will compare {compLabel?.toLowerCase()}s against each other.
              </p>
            )}
        </WireBox>

        <WireBox dashed={false} label="STEP 3: WHAT CHARACTERISTICS SHOULD BUILD THE PATTERN PROFILE?">
          <p className="text-xs text-muted-foreground mb-1 font-body">
              The system will combine the selected characteristics into a single profile for each group.
          </p>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[10px] font-body font-semibold bg-gold/20 text-gold-dark border border-gold/30 px-1.5 py-0.5 rounded-sm">
                ⭐ RECOMMENDED STARTER PROFILE
            </span>
            <span className="text-[10px] text-muted-foreground font-body">
                Offence type distribution · Offence frequency · Rank composition
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {featureOpts.map((f) => (
              <div
                  key={f.id}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 border cursor-pointer transition-all text-sm rounded-sm font-body",
                    features[f.id]
                        ? "border-olive bg-olive/5"
                        : "border-border hover:border-olive/30"
                  )}
                  onClick={() => { toggleFeature(f.id); }}
              >
                <div
                    className={cn(
                      "w-4 h-4 border rounded-sm flex items-center justify-center flex-shrink-0 transition-colors",
                      features[f.id] ? "border-olive bg-olive" : "border-border"
                    )}
                >
                    {features[f.id] && <span className="text-parchment text-[9px]">✓</span>}
                </div>
                <span>{f.label}</span>
                {f.recommended && (
                    <span className="text-[9px] text-gold-dark font-mono ml-auto">recommended</span>
                )}
              </div>
            ))}
          </div>
        </WireBox>

        <div className="flex flex-col items-center gap-3 py-4">
          <WireButton
              filled
              accent
              className={cn("px-10 py-3.5 text-base", !canRun && "opacity-50 cursor-not-allowed")}
              onClick={handleRun}
          >
            Run Pattern Analysis
          </WireButton>
          <p className="text-xs text-muted-foreground font-body text-center max-w-xl leading-relaxed">
            {summary}
          </p>
        </div>
      </PageLayout>
  );
};

export default Advanced;
