import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import html2canvas from "html2canvas"
import { setExportPayload } from "@/lib/exportStore"
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { Maximize2, X, HelpCircle, Loader2, BookOpen } from "lucide-react";
import { SaveToDashboard } from "@/components/SaveToDashboard";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type ChartType = "bar" | "line" | "pie" | "scatter" | "table";

interface DataRow {
  [key: string]: string | number;
  offence: string;
  count: number;
}

// ─── Colours ──────────────────────────────────────────────────────────────────

const COLOURS = [
  "#2d4a7a", "#8b3a2a", "#6b7c3a", "#a07c2a", "#4a6b8a",
  "#7a4a6b", "#3a7a6b", "#8a6b3a", "#4a4a7a", "#7a3a4a",
  "#5a8a5a", "#8a5a2a", "#3a5a8a", "#6a3a7a", "#7a6a3a",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeSubtitle = (mode: string, cat1: string, cat2: string) => {
  if (mode === "double" && cat1 && cat2) return `${cat1} × ${cat2} - side-by-side comparison`;
  if (cat1) return `${cat1} - side-by-side comparison`;
  return "Side-by-side Canadian CEF disciplinary patterns";
};

// ─── Chart type selector ──────────────────────────────────────────────────────

const CHART_TYPES: { type: ChartType; label: string }[] = [
  { type: "bar", label: "Bar" },
  { type: "line", label: "Line" },
  { type: "pie", label: "Pie" },
  { type: "scatter", label: "Scatter" },
  { type: "table", label: "Table" },
];

const CHART_DESCRIPTIONS: Record<ChartType, string> = {
   bar: "Stacked bars show raw offence counts, making it easy to compare totals and see which offences dominate.",
  line: "Lines trace offence counts across categories, highlighting trends and crossover points.",
   pie: "Pie slices show the proportional share of each group, useful for comparing relative composition.",
  scatter: "Scatter plots display total offence counts per category as individual points,  revealing outliers.",
   table: "A tabular view listing every offence count for precise numeric comparison.",
};

const ChartTypeSelector = ({
  value,
  onChange,
}: {
  value: ChartType;
  onChange: (t: ChartType) => void;
}) => (
   <div className="mb-3">
    <div className="flex gap-1 flex-wrap">
      <span className="text-xs font-body font-semibold uppercase tracking-wide text-muted-foreground pt-1 mr-1">
        VIEW AS:
      </span>
      {CHART_TYPES.map(({ type, label }) => (
        <button
          key={type}
          onClick={() => onChange(type)}
          className={`px-3 py-1 text-xs border rounded font-body transition-all ${
            value === type
              ? "border-olive bg-olive/10 text-foreground"
              : "border-border text-muted-foreground hover:border-olive/60 hover:bg-olive/5 hover:shadow-sm"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
     <p className="text-xs font-body text-muted-foreground mt-1.5">{CHART_DESCRIPTIONS[value]}</p>
  </div>
);

// ─── Chart renderer ───────────────────────────────────────────────────────────

const RealChart = ({
  data,
  chartType,
}: {
  data: DataRow[];
  chartType: ChartType;
}) => {
  // Group data: each unique primary key becomes an x-axis entry,
  // each unique offence becomes a stacked bar segment.
  const primaryKey = Object.keys(data[0] || {}).find(
    (k) => k !== "offence" && k !== "count"
  );

  if (!primaryKey || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-muted-foreground font-body">
        No data to display.
      </div>
    );
  }

  // Expand multi-offence rows into individual rows
  // e.g. { offence: "19 - Drunkenness, 11 - Neglect...", count: 4 }
  // becomes two rows each with count 2
  const expandedData = data.flatMap((row) => {
    const offenceList = (row.offence as string).split(",").map((o) => o.trim()).filter(Boolean);
    if (offenceList.length <= 1) return [row];
    return offenceList.map((o) => ({
      ...row,
      offence: o,
      count: Math.round((row.count as number) / offenceList.length),
    }));
  });

  const offences = [...new Set(expandedData.map((d) => d.offence as string))];

  // Build grouped data: [{ [primaryKey]: "Private", "12 - Desertion": 5, ... }]
  const grouped = expandedData.reduce((acc: any[], row) => {
    const existing = acc.find((r) => r[primaryKey] === row[primaryKey]);
    if (existing) {
      existing[row.offence] = (existing[row.offence] || 0) + (row.count as number);
    } else {
      acc.push({ [primaryKey]: row[primaryKey], [row.offence]: row.count });
    }
    return acc;
  }, []);

  if (chartType === "table") {
    // Flatten grouped data into one row per (primaryKey, offence) pair
    const tableRows = grouped.flatMap((row) =>
      offences
        .filter((o) => row[o] !== undefined)
        .map((o) => ({ [primaryKey]: row[primaryKey], offence: o, count: row[o] }))
    );
    return (
      <div className="overflow-auto h-full">
        <table className="w-full text-xs font-body border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left p-2 text-muted-foreground uppercase tracking-wide">
                {primaryKey.replace(/_/g, " ")}
              </th>
              <th className="text-left p-2 text-muted-foreground uppercase tracking-wide">Offence</th>
              <th className="text-right p-2 text-muted-foreground uppercase tracking-wide">Count</th>
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row, i) => (
              <tr key={i} className="border-b border-border/50 hover:bg-olive/8">
                <td className="p-2">{String(row[primaryKey])}</td>
                <td className="p-2">{row.offence}</td>
                <td className="p-2 text-right">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (chartType === "pie") {
    // Aggregate total count per primary key value (e.g. one slice per rank)
    const pieData = grouped.map((row) => ({
      name: String(row[primaryKey]),
      value: offences.reduce((sum, o) => sum + (row[o] || 0), 0),
    }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={pieData} dataKey="value" nameKey="name" outerRadius="70%">
            {pieData.map((_, i) => (
              <Cell key={i} fill={COLOURS[i % COLOURS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(val) => [val, "Count"]} />
          <Legend
            formatter={(value) =>
              value.length > 30 ? value.slice(0, 30) + "…" : value
            }
          />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "scatter") {
    // Aggregate total count per primary key value (e.g. one dot per rank)
    const scatterData = grouped.map((row) => ({
      [primaryKey]: row[primaryKey],
      count: offences.reduce((sum, o) => sum + (row[o] || 0), 0),
    }));
    return (
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart>
          <XAxis dataKey={primaryKey} name={primaryKey.replace(/_/g, " ")} tick={{ fontSize: 11 }} />
          <YAxis dataKey="count" name="Total Offences" tick={{ fontSize: 11 }} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(val) => [val, "Total Offences"]} />
          <Scatter data={scatterData} fill={COLOURS[0]} />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={grouped}>
          <XAxis dataKey={primaryKey} tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend
            formatter={(value) =>
              value.length > 25 ? value.slice(0, 25) + "…" : value
            }
          />
          {offences.map((offence, i) => (
            <Line
              key={offence}
              type="monotone"
              dataKey={offence}
              stroke={COLOURS[i % COLOURS.length]}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  // Default: stacked bar
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={grouped}>
        <XAxis dataKey={primaryKey} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend
          formatter={(value) =>
            value.length > 25 ? value.slice(0, 25) + "…" : value
          }
        />
        {offences.map((offence, i) => (
          <Bar
            key={offence}
            dataKey={offence}
            stackId="a"
            fill={COLOURS[i % COLOURS.length]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
};

// ─── Panel ────────────────────────────────────────────────────────────────────

const Panel = ({
  label,
  data,
  color,
  filterLabel,
  loading,
}: {
  label: string;
  data: DataRow[];
  color: string;
  filterLabel?: string;
  loading: boolean;
}) => {
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [fullscreen, setFullscreen] = useState(false);

  const chartContent = (
    <>
      <div className="flex flex-col items-center mb-3">
        <div className="flex items-center justify-between w-full">
          <div className="flex-1" />
          <span
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br ${color} font-serif font-bold text-parchment text-sm shadow-sm`}
          >
            {label}
          </span>
          <div className="flex-1 flex justify-end">
            <button
              onClick={() => setFullscreen(!fullscreen)}
              className="p-1.5 rounded-sm border border-border text-muted-foreground hover:text-foreground hover:border-olive/60 hover:bg-olive/5 hover:shadow-sm transition-all duration-200"
              title={fullscreen ? "Exit fullscreen" : "Expand"}
            >
              {fullscreen ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {filterLabel && (
          <p className="text-[10px] font-body text-muted-foreground mt-1.5 normal-case tracking-normal max-w-xs text-center">
            {filterLabel}
          </p>
        )}
      </div>

      <ChartTypeSelector value={chartType} onChange={setChartType} />

      <div style={{ height: fullscreen
        ? (chartType === "bar" && data.length > 8 ? `${Math.max(70 * window.innerHeight / 100, data.length * 36)}px` : "70vh")
        : (chartType === "bar" && data.length > 8 ? `${Math.max(256, data.length * 36)}px` : "16rem")
      }}>
        {loading ? (
          <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-body">Loading data...</span>
          </div>
        ) : (
          <RealChart data={data} chartType={chartType} />
        )}
      </div>
    </>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-6">
        <div className="w-full max-w-5xl panel p-6">{chartContent}</div>
      </div>
    );
  }

  return (
    <WireBox dashed={false} className="flex-1 p-5">
      {chartContent}
    </WireBox>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

const CompareResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const mode = searchParams.get("mode") || "single";
  const cat1 = searchParams.get("cat1") || "";
  const cat2 = searchParams.get("cat2") || "";

  const [dataA, setDataA] = useState<DataRow[]>([]);
  const [dataB, setDataB] = useState<DataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getList = (key: string) =>
    searchParams.get(key)?.split(",").filter(Boolean) || [];

  const getSummary = (group: "A" | "B"): string => {
    const parts: string[] = [];
    const cats = mode === "double" ? [cat1, cat2] : [cat1];
    cats.forEach((cat) => {
      switch (cat) {
        case "Unit Type": { const v = getList(`unit${group}`); if (v.length) parts.push(`Unit: ${v.join(", ")}`); break; }
        case "Rank": { const v = getList(`rank${group}`); if (v.length) parts.push(`Rank: ${v.join(", ")}`); break; }
        case "Place of Birth": { const v = getList(`province${group}`); if (v.length) parts.push(`Place of Birth: ${v.join(", ")}`); break; }
        case "Occupation": { const v = getList(`occupation${group}`); if (v.length) parts.push(`Occupation: ${v.join(", ")}`); break; }
        case "Marital Status": { const v = getList(`marriage${group}`); if (v.length) parts.push(`Marital Status: ${v.join(", ")}`); break; }
        case "Enlistment Year": {
          const s = searchParams.get(`timeStart${group}`);
          const e = searchParams.get(`timeEnd${group}`);
          if (s && e) parts.push(`Enlistment Year: ${s}-${e}`);
          break;
        }
        case "Year of Birth": {
          const s = searchParams.get(`ageStart${group}`);
          const e = searchParams.get(`ageEnd${group}`);
          if (s && e) parts.push(`Year of Birth: ${s}-${e}`);
          break;
        }
      }
    });
    const offences = getList(`offence${group}`);
    if (offences.length) parts.push(`Offences: ${offences.join(", ")}`);
    return parts.length > 0 ? parts.join(" · ") : "All";
  };

  const buildGroup = (group: "A" | "B") => {
    const g = group;
    const paramMap: Record<string, string> = {
      "Rank": `rank${g}`,
      "Unit Type": `unit${g}`,
      "Place of Birth": `province${g}`,
      "Occupation": `occupation${g}`,
      "Marital Status": `marriage${g}`,
    };

    const base: any = {
      offences: getList(`offence${g}`),
    };

    const cats = mode === "double" ? [cat1, cat2] : [cat1];

    cats.forEach((cat, index) => {
      if (cat === "Enlistment Year") {
        base.start = parseInt(searchParams.get(`timeStart${g}`) || "0");
        base.end = parseInt(searchParams.get(`timeEnd${g}`) || "0");
      } else if (cat === "Year of Birth") {
        if (base.start !== undefined) {
          // second year category - use start2/end2
          base.start2 = parseInt(searchParams.get(`ageStart${g}`) || "0");
          base.end2 = parseInt(searchParams.get(`ageEnd${g}`) || "0");
        } else {
          base.start = parseInt(searchParams.get(`ageStart${g}`) || "0");
          base.end = parseInt(searchParams.get(`ageEnd${g}`) || "0");
        }
      } else {
        const key = index === 0 ? "cat1Values" : "cat2Values";
        base[key] = getList(paramMap[cat] || "");
      }
    });

    return base;
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            cat1,
            cat2,
            groupA: buildGroup("A"),
            groupB: buildGroup("B"),
          }),
        });

        if (!response.ok) {
          const err = await response.json();
          setError(err.error || "An error occurred.");
          return;
        }

        const result = await response.json();
        setDataA(result.groupA);
        setDataB(result.groupB);
      } catch (e) {
        setError("Failed to connect to the server.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const subtitle = makeSubtitle(mode, cat1, cat2);

  return (
    <PageLayout code="P-06" title="Comparison Results" subtitle={subtitle}>
      <div className="p-4 bg-muted/20 border border-border rounded-md -mt-2">
        <div className="flex items-start gap-2 mb-2">
          <HelpCircle className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
           <span className="text-xs font-body font-semibold uppercase tracking-wide text-gold">
            How to read the results
          </span>
        </div>
         <p className="text-sm font-body text-muted-foreground mb-2">
          Look for differences in offence distributions, frequencies, and proportions between Group A and Group B - larger gaps suggest a meaningful difference in how each group was disciplined.
        </p>
        <ul className="space-y-1 text-sm font-body text-muted-foreground">
           <li className="flex items-start gap-2"><span className="text-gold">•</span> Bars represent offence frequency.</li>
          <li className="flex items-start gap-2"><span className="text-gold">•</span> Colors represent different offence categories.</li>
           <li className="flex items-start gap-2"><span className="text-gold">•</span> Differences between the charts highlight how disciplinary patterns vary between the two groups.</li>
        </ul>
        <div className="flex items-center gap-4 mt-2">
            <Link
              to="/metadata"
            className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
            >
              <BookOpen className="w-3.5 h-3.5" />
            View dataset information
            </Link>
          <Link
              to="/user-manual#um-compare"
            className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
          >
              <BookOpen className="w-3.5 h-3.5" />
            View in User Manual
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 font-body">
          {error}
        </div>
      )}

      <div id="export-capture" className="flex flex-col lg:flex-row gap-4">
        <Panel
          label="A"
          data={dataA}
          color="from-navy to-slate-blue"
          filterLabel={getSummary("A")}
          loading={loading}
        />
        <Panel
          label="B"
          data={dataB}
          color="from-rust to-copper"
          filterLabel={getSummary("B")}
          loading={loading}
        />
      </div>

      <div className="flex flex-wrap gap-3 justify-center items-center">
        <SaveToDashboard
          reportName={cat2 ? "Double Category Analysis" : "Single Category Analysis"}
          reportType="Comparison"
          parameters={{ mode, cat1, cat2 }}
        />
        <WireButton onClick={() => navigate("/compare")}>Adjust Comparison</WireButton>
        <WireButton onClick={async() => {
          const el = document.getElementById("export-capture")
          let imageData: string | undefined
          if(el) {
              try {
                const canvas = await html2canvas(el, {backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false})
                imageData = canvas.toDataURL("image/png")
              } catch (e) {
                console.warn("Chart capture failed:", e)
              }
          }
          setExportPayload({
            title: "Comparison Results",
            subtitle: subtitle,
            insights: ["Side-by-side comparison of courts martial patterns between selected groups."],
            imageData,
          })
          navigate("/export?from=compare")
        }}>Export</WireButton>
      </div>

      <HelpFloatMenu manualSectionId="um-compare" />
    </PageLayout>
  );
};

export default CompareResults;
