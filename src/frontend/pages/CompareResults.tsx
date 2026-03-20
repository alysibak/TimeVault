import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { WireChartTypeSelector, ChartType } from "@/components/wireframe/WireChartTypeSelector";
import { SampleChart, SampleChartData } from "@/components/SampleChart";
import { TrendSummary } from "@/components/TrendSummary";
import { Maximize2, X, HelpCircle } from "lucide-react";
import { SaveToDashboard } from "@/components/SaveToDashboard";

const labels: Record<string, string[]> = {
    "Unit Type": ["Infantry Battalions", "Artillery", "Canadian Engineers", "Medical Corps", "Cavalry", "Machine Gun Corps", "Service Corps", "Forestry Corps", "Signals", "Depots & Training", "HQ & Staff", "Vet/Pay/Dental/Postal", "Cycling & Mounted Police", "RFC / RAF"],
    "Rank": ["Cadet", "Private", "Corporal", "Sergeant", "Sergeant-Major", "Lieutenant", "Captain", "Major", "Colonel", "General"],
    "Enlistment Year": ["1914", "1915", "1916", "1917", "1918"],
    "Year of Birth": ["1880", "1885", "1888", "1890", "1893", "1895", "1898"],
    "Place of Birth": ["Ontario", "Quebec", "England", "Manitoba", "BC", "Nova Scotia", "Alberta"],
    "Occupation": ["Agriculture", "Industrial", "Professional", "Service", "Maritime", "Military"],
    "Marital Status": ["Single", "Married", "Widowed"],
    "Offence": ["AWOL (15)", "Drunkenness (19)", "Desertion (12)", "Insubordination (10)", "Disobedience (9)", "Neglect Orders (11)", "Conduct (40)", "Disgraceful (18)"],
};

const makeData = (category: string, seed: number): SampleChartData[] => {
    const labels = labels[category] || labels["Offence"];
    return labels.map((name, i) => ({
      name,
      value: Math.max(8, Math.round(120 - i * (12 + seed * 3) + Math.sin(i * seed) * 25)),
    }));
};
const makeSubtitle = (mode: string, cat1: string, cat2: string) => {
    if (mode === "double" && cat1 && cat2) return `${cat1} × ${cat2} — side-by-side comparison`;
    if (cat1) return `${cat1} — side-by-side comparison`;
    return "Side-by-side Canadian CEF disciplinary patterns";
};

const getTrend = (category: string, group: string): string => {
    const trends: Record<string, [string, string]> = {
        "Unit Type": [
            "Infantry Battalions show the highest proceedings count, concentrated in AWOL and drunkenness offences.",
            "Support unit types have more evenly distributed offence patterns with lower overall volume.",
        ],
        "Rank": [
            "Privates account for the overwhelming majority of proceedings across all offence types.",
            "NCO ranks show proportionally higher rates of conduct and insubordination charges.",
        ],
        "Enlistment Year": [
            "1915 enlistees show the highest offence rates, particularly AWOL during 1917 operations.",
            "1917 enlistees have fewer total proceedings but higher desertion rates relative to cohort size.",
        ],
        "Year of Birth": [
            "Soldiers born 1890–1895 dominate proceedings, reflecting the largest enlistment cohort.",
            "Younger soldiers (born 1895+) show higher rates of insubordination and absence offences.",
        ],
        "Place of Birth": [
            "Ontario-born soldiers account for the largest share, mirroring provincial enlistment numbers.",
            "England-born soldiers show proportionally higher drunkenness and conduct offences.",
        ],
        "Occupation": [
            "Agricultural workers dominate proceedings, consistent with their large share of enlistment.",
            "Industrial and skilled trades show higher rates of insubordination relative to cohort size.",
        ],
        "Marital Status": [
            "Single soldiers account for ~70% of all proceedings, reflecting enlistment demographics.",
            "Married soldiers show higher rates of desertion and AWOL, possibly linked to family pressures.",
        ],
    };
    const pair = trends[category] || [
        "Higher AWOL rates concentrated in 1917, with infantry units dominating.",
        "More even offence spread, with drunkenness as the leading category.",
    ];
    return group === "A" ? pair[0] : pair[1];
};

const Panel = ({ label, data, trend, color, filterLabel }: { label: string; data: SampleChartData[]; trend: string; color: string; filterLabel?: string }) => {
    const [chartType, setChartType] = useState<ChartType>("bar");
    const [fullscreen, setFullscreen] = useState(false);

    const chartContent = (
        <>
            <div className="flex flex-col items-center mb-3">
                <div className="flex items-center justify-between w-full">
                    <div className="flex-1" />
                    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br ${color} font-serif font-bold text-parchment text-sm shadow-sm`}>{label}</span>
                    <div className="flex-1 flex justify-end">
                        <button
                            onClick={() => setFullscreen(!fullscreen)}
                            className="p-1.5 rounded-sm border border-border text-muted-foreground hover:text-foreground hover:border-olive/40 transition-colors"
                            title={fullscreen ? "Exit fullscreen" : "Expand"}
                        >
                            {fullscreen ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
                {filterLabel && <p className="text-[10px] font-body text-muted-foreground mt-1.5 normal-case tracking-normal max-w-xs text-center">{filterLabel}</p>}
            </div>
            <WireChartTypeSelector defaultType="bar" onChange={setChartType} />
            <div className={fullscreen ? "h-[70vh]" : "h-64"}>
                <SampleChart type={chartType} data={data} />
            </div>
            <TrendSummary text={trend} />
        </>
    );

    if (fullscreen) {
        return (
            <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="w-full max-w-5xl panel p-6">
                    {chartContent}
                </div>
            </div>
        );
    }

    return (
        <WireBox dashed={false} className="flex-1 p-5">
            {chartContent}
        </WireBox>
    );
};


const CompareResults = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const mode = searchParams.get("mode") || "single";
    const cat1 = searchParams.get("cat1") || "";
    const cat2 = searchParams.get("cat2") || "";

    const getList = (key: string) => searchParams.get(key)?.split(",").filter(Boolean) || [];
    const getRange = (startKey: string, endKey: string) => {
        const s = searchParams.get(startKey);
        const e = searchParams.get(endKey);
        return s && e ? `${s}–${e}` : s || e || "";
    };

    const getSummary = (group: "A" | "B"): string => {
        const parts: string[] = [];
        const cats = mode === "double" ? [cat1, cat2] : [cat1];
        cats.forEach(cat => {
          switch (cat) {
            case "Unit Type": { const v = getList(`unit${group}`); if (v.length) parts.push(`Unit Type: ${v.join(", ")}`); break; }
            case "Rank": { const v = getList(`rank${group}`); if (v.length) parts.push(`Rank: ${v.join(", ")}`); break; }
            case "Place of Birth": { const v = getList(`province${group}`); if (v.length) parts.push(`Place of Birth: ${v.join(", ")}`); break; }
            case "Occupation": { const v = getList(`occupation${group}`); if (v.length) parts.push(`Occupation: ${v.join(", ")}`); break; }
            case "Marital Status": { const v = getList(`marriage${group}`); if (v.length) parts.push(`Marital Status: ${v.join(", ")}`); break; }
            case "Enlistment Year": { const r = getRange(`timeStart${group}`, `timeEnd${group}`); if (r) parts.push(`Enlistment Year: ${r}`); break; }
            case "Year of Birth": { const r = getRange(`ageStart${group}`, `ageEnd${group}`); if (r) parts.push(`Year of Birth: ${r}`); break; }
          }
        });
        const offences = getList(`offence${group}`);
        if (offences.length) parts.push(`Offences: ${offences.join(", ")}`);
        return parts.length > 0 ? parts.join(" · ") : "All";
    };

    const getData = (group: "A" | "B"): SampleChartData[] => {
        const seed = group === "A" ? 1 : 2;
        const cats = mode === "double" ? [cat1, cat2] : [cat1];
        for (const cat of cats) {
            let selectedLabels: string[] = [];
            switch (cat) {
              case "Unit Type": selectedLabels = getList(`unit${group}`); break;
              case "Rank": selectedLabels = getList(`rank${group}`); break;
              case "Place of Birth": selectedLabels = getList(`province${group}`); break;
              case "Occupation": selectedLabels = getList(`occupation${group}`); break;
              case "Marital Status": selectedLabels = getList(`marriage${group}`); break;
            }
            if (selectedLabels.length > 0) {
              return selectedLabels.map((name, i) => ({
                name,
                value: Math.max(8, Math.round(120 - i * (12 + seed * 3) + Math.sin(i * seed) * 25)),
              }));
            }
        }
        const primaryCategory = cat1 || "Offence";
        return makeData(primaryCategory, seed);
    };

    const dataA = getData("A");
    const dataB = getData("B");
    const filterLabelA = getSummary("A");
    const filterLabelB = getSummary("B");
    const subtitle = makeSubtitle(mode, cat1, cat2);
    return (
        <PageLayout code="P-06" title="Comparison Results" subtitle={subtitle}>
            <div className="p-4 bg-muted/20 border border-border rounded-md -mt-2">
                <div className="flex items-start gap-2 mb-2">
                  <HelpCircle className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                  <span className="text-xs font-body font-semibold uppercase tracking-wide text-gold">How to read the results</span>
                </div>
                <ul className="space-y-1 text-sm font-body text-muted-foreground">
                  <li className="flex items-start gap-2"><span className="text-gold">•</span> Bars represent offence frequency.</li>
                  <li className="flex items-start gap-2"><span className="text-gold">•</span> Colors represent different offence categories.</li>
                  <li className="flex items-start gap-2"><span className="text-gold">•</span> Differences between the charts highlight how disciplinary patterns vary between the two groups.</li>
                </ul>
            </div>

            <div className="flex flex-col lg:flex-row gap-4">
              <Panel
                label="A"
                data={dataA}
                trend={getTrend(cat1 || "Offence", "A")}
                color="from-navy to-slate-blue"
                filterLabel={filterLabelA}
              />
              <Panel
                label="B"
                data={dataB}
                trend={getTrend(cat1 || "Offence", "B")}
                color="from-rust to-copper"
                filterLabel={filterLabelB}
              />
            </div>

            <WireBox dashed={false} label="KEY DIFFERENCES">
                <ul className="text-sm text-muted-foreground space-y-1.5 font-body">
                  <li>• Group A shows higher overall proceedings volume with concentration in top categories.</li>
                  <li>• Group B has a more distributed pattern across offence types.</li>
                  {mode === "double" && cat2 && (
                    <li>• Cross-tabulation of {cat1} × {cat2} reveals interaction effects in disciplinary patterns.</li>
                  )}
                  <li>• Statistical significance testing recommended for confirming observed differences.</li>
                </ul>
            </WireBox>

            <div className="flex flex-wrap gap-3 justify-center items-center">
              <SaveToDashboard
                reportName={cat2 ? `Double Category Analysis` : `Single Category Analysis`}
                reportType="Comparison"
                parameters={{ mode, cat1, cat2 }}
              />
              <WireButton onClick={() => navigate("/compare")}>Adjust Comparison</WireButton>
              <WireButton onClick={() => navigate("/export")}>Export</WireButton>
            </div>

        </PageLayout>
    );
};

export default CompareResults;
