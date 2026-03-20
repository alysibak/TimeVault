import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireBox, WireButton } from "@/components/wireframe";
import { WireChartTypeSelector } from "@/components/wireframe/WireChartTypeSelector";
import { MultiSelectDropdown } from "@/components/MultiSelectDropdown";
import { SampleChart } from "@/components/SampleChart";
import type { ChartType } from "@/components/wireframe/WireChartTypeSelector";
import { Maximize2, X, Download, Info, HelpCircle, BookOpen, Lightbulb, History } from "lucide-react";
import { SaveToDashboard } from "@/components/SaveToDashboard";
import { OFFENCES } from "@/data/offences";
import { RANKS } from "@/data/ranks";
import { UNIT_TYPES } from "@/data/unitTypes";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";



const topData = [
    { name: "Desertion", value: 1847 },
    { name: "Drunkenness", value: 1423 },
    { name: "Disobedience", value: 1189 },
    { name: "Absence Without Leave", value: 1065 },
    { name: "Conduct Prejudicial", value: 742 },
    { name: "Insubordination", value: 531 },
    { name: "Theft", value: 398 },
    { name: "Neglect of Duty", value: 312 },
    { name: "Self-Inflicted Wound", value: 187 },
    { name: "Striking Superior", value: 142 },
];

const distData = [
    { name: "Desertion", value: 28 },
    { name: "Drunkenness", value: 22 },
    { name: "Disobedience", value: 19 },
    { name: "AWOL", value: 17 },
    { name: "Other", value: 14 },
];
const trendsData = [
    { year: "1914", Desertion: 120, Drunkenness: 95, Disobedience: 78, AWOL: 65 },
    { year: "1915", Desertion: 310, Drunkenness: 280, Disobedience: 195, AWOL: 170 },
    { year: "1916", Desertion: 520, Drunkenness: 410, Disobedience: 340, AWOL: 295 },
    { year: "1917", Desertion: 580, Drunkenness: 420, Disobedience: 365, AWOL: 340 },
    { year: "1918", Desertion: 317, Drunkenness: 218, Disobedience: 211, AWOL: 195 },
];

const byRank = [
    { group: "Cadet", Desertion: 12, Drunkenness: 8, Disobedience: 6 },
    { group: "Private", Desertion: 1520, Drunkenness: 1180, Disobedience: 980 },
    { group: "Corporal", Desertion: 185, Drunkenness: 140, Disobedience: 120 },
    { group: "Sergeant", Desertion: 92, Drunkenness: 68, Disobedience: 55 },
    { group: "Sergeant-Major", Desertion: 42, Drunkenness: 35, Disobedience: 28 },
    { group: "Lieutenant", Desertion: 35, Drunkenness: 25, Disobedience: 22 },
    { group: "Captain", Desertion: 15, Drunkenness: 10, Disobedience: 12 },
    { group: "Major", Desertion: 8, Drunkenness: 6, Disobedience: 5 },
    { group: "Colonel", Desertion: 3, Drunkenness: 2, Disobedience: 2 },
    { group: "General", Desertion: 1, Drunkenness: 0, Disobedience: 1 },
];

const byUnit = [
    { group: "Infantry Battalions", Desertion: 620, Drunkenness: 485, Disobedience: 410 },
    { group: "Artillery", Desertion: 195, Drunkenness: 180, Disobedience: 125 },
    { group: "Canadian Engineers", Desertion: 105, Drunkenness: 90, Disobedience: 75 },
    { group: "Cavalry & Mounted Rifles", Desertion: 85, Drunkenness: 70, Disobedience: 60 },
    { group: "Medical Corps", Desertion: 65, Drunkenness: 55, Disobedience: 45 },
    { group: "Machine Gun Corps", Desertion: 60, Drunkenness: 50, Disobedience: 42 },
    { group: "Service Corps", Desertion: 55, Drunkenness: 48, Disobedience: 38 },
    { group: "Forestry Corps", Desertion: 40, Drunkenness: 65, Disobedience: 30 },
    { group: "Signals", Desertion: 35, Drunkenness: 28, Disobedience: 22 },
    { group: "Depots & Training", Desertion: 88, Drunkenness: 95, Disobedience: 70 },
    { group: "HQ & Staff", Desertion: 15, Drunkenness: 12, Disobedience: 10 },
    { group: "Vet/Pay/Dental/Postal", Desertion: 10, Drunkenness: 8, Disobedience: 6 },
    { group: "Cycling & Mounted Police", Desertion: 12, Drunkenness: 10, Disobedience: 8 },
    { group: "RFC / RAF", Desertion: 18, Drunkenness: 14, Disobedience: 20 },
];

const byOccupation = [
    { group: "Agriculture", Desertion: 520, Drunkenness: 380, Disobedience: 310 },
    { group: "Industrial", Desertion: 480, Drunkenness: 410, Disobedience: 340 },
    { group: "Maritime", Desertion: 210, Drunkenness: 185, Disobedience: 145 },
    { group: "Professional", Desertion: 145, Drunkenness: 120, Disobedience: 105 },
    { group: "Service", Desertion: 280, Drunkenness: 230, Disobedience: 190 },
];

const byBirthplace = [
    { group: "Ontario", Desertion: 480, Drunkenness: 390, Disobedience: 320 },
    { group: "Quebec", Desertion: 310, Drunkenness: 250, Disobedience: 210 },
    { group: "Manitoba", Desertion: 195, Drunkenness: 165, Disobedience: 140 },
    { group: "Alberta", Desertion: 180, Drunkenness: 150, Disobedience: 125 },
    { group: "B.C.", Desertion: 170, Drunkenness: 140, Disobedience: 115 },
];

const COLORS = [
    "hsl(var(--olive))",
    "hsl(var(--navy))",
    "hsl(var(--rust))",
    "hsl(var(--gold))",
    "hsl(var(--teal))",
    "hsl(var(--copper))",
];

const LINE_COLORS: Record<string, string> = {
    Desertion: "hsl(var(--rust))",
    Drunkenness: "hsl(var(--olive))",
    Disobedience: "hsl(var(--navy))",
    AWOL: "hsl(var(--gold))",
};
const breakdownMap: Record<string, typeof byRank> = {
    rank: byRank,
    unit: byUnit,
    occupation: byOccupation,
    birthplace: byBirthplace,
};

const bdOptions = [
    { value: "rank", label: "Rank" },
    { value: "unit", label: "Unit Type" },
    { value: "occupation", label: "Occupation" },
    { value: "birthplace", label: "Birthplace" },
];

const SectionBox = ({ title, description, accent, children }: { title: string; description?: string; accent: string; children: React.ReactNode }) => (
  <WireBox dashed={false} accent={accent as any}>
    <div className="flex flex-col gap-1 mb-4">
      <span className="text-xs font-body font-semibold uppercase tracking-widest text-olive">{title}</span>
      {description && <p className="text-sm font-body text-muted-foreground">{description}</p>}
    </div>
    {children}
  </WireBox>
);



const InsightBox = ({ items }: { items: string[] }) => (
  <div className="mt-4 p-4 bg-muted/30 border border-border rounded-md">
    <div className="flex items-center gap-2 mb-2.5">
      <Lightbulb className="w-4 h-4 text-gold" />
      <span className="text-xs font-body font-semibold uppercase tracking-wide text-gold">What this means</span>
    </div>
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="text-sm font-body text-muted-foreground flex items-start gap-2">
          <span className="text-gold mt-1.5 flex-shrink-0">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

const FilterTip = ({ text, children }: { text: string; children: React.ReactNode }) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-[220px] text-xs font-body">
        <p>{text}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const Overlay = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col overflow-auto" onClick={onClose}>
    <div className="flex items-center justify-between px-6 py-4 border-b border-border" onClick={(e) => e.stopPropagation()}>
      <span className="text-sm font-body font-semibold uppercase tracking-widest text-olive">{title}</span>
      <button onClick={onClose} className="p-2 rounded-sm hover:bg-muted transition-colors">
        <X className="w-5 h-5 text-muted-foreground" />
      </button>
    </div>
    <div className="flex-1 p-6 max-w-6xl mx-auto w-full" onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  </div>
);

const CourtsMartialAnalysis = () => {
    const navigate = useNavigate();
    const [yearStart, setYearStart] = useState("1914");
    const [yearEnd, setYearEnd] = useState("1918");
  const [ranks, setRanks] = useState<Set<string>>(new Set());
  const [units, setUnits] = useState<Set<string>>(new Set());
    const [offenceTypes, setOffenceTypes] = useState<Set<string>>(new Set());
  const [topChartType, setTopChartType] = useState<ChartType>("bar");
    const [distChartType, setDistChartType] = useState<ChartType>("pie");
  const [trendsChartType, setTrendsChartType] = useState<ChartType>("line");
    const [breakdownChartType, setBreakdownChartType] = useState<ChartType>("bar");
    const [fullscreen, setFullscreen] = useState<string | null>(null);

  const [groupBy, setBreakdownDimension] = useState("rank");

  const [visibleOffences, setVisibleOffences] = useState<Set<string>>(
      new Set(["Desertion", "Drunkenness", "Disobedience", "AWOL"])
  );

  const toggleOffence = (offence: string) => {
      setVisibleOffences((prev) => {
        const next = new Set(prev);
        if (next.has(offence)) next.delete(offence);
        else next.add(offence);
        return next;
      });
  };

  const clearAll = () => {
      setYearStart("1914");
      setYearEnd("1918");
      setRanks(new Set());
      setUnits(new Set());
      setOffenceTypes(new Set());
  };

  const unitOpts = useMemo(() =>
      UNIT_TYPES.map((u) => ({ id: u, label: u })),
      []
  );
  const offenceOpts = useMemo(() =>
    OFFENCES.map((o) => ({ id: o.code, label: `${o.code} – ${o.description}` })),
    []
  );
  const rankOpts = useMemo(() =>
      RANKS.map((r) => ({ id: r, label: r })),
      []
  );

  const toggleIn = <T,>(setter: React.Dispatch<React.SetStateAction<Set<T>>>, val: T) =>
    setter(prev => { const n = new Set(prev); n.has(val) ? n.delete(val) : n.add(val); return n; });
  const addAll = <T,>(setter: React.Dispatch<React.SetStateAction<Set<T>>>, vals: T[]) =>
    setter(prev => { const n = new Set(prev); vals.forEach(v => n.add(v)); return n; });
  const removeAll = <T,>(setter: React.Dispatch<React.SetStateAction<Set<T>>>, vals: T[]) =>
    setter(prev => { const n = new Set(prev); vals.forEach(v => n.delete(v)); return n; });

  const filterText = [
    `${yearStart}–${yearEnd}`,
    ranks.size > 0 && `Rank: ${Array.from(ranks).slice(0, 2).join(", ")}${ranks.size > 2 ? ` +${ranks.size - 2}` : ""}`,
    units.size > 0 && `Unit Type: ${Array.from(units).slice(0, 2).join(", ")}${units.size > 2 ? ` +${units.size - 2}` : ""}`,
    offenceTypes.size > 0 && `Offence: ${Array.from(offenceTypes).slice(0, 2).map(c => OFFENCES.find(o => o.code === c)?.description.slice(0, 20) || c).join(", ")}${offenceTypes.size > 2 ? ` +${offenceTypes.size - 2}` : ""}`,
  ].filter(Boolean).join(" · ");

  const hasFilters = ranks.size > 0 || units.size > 0 || offenceTypes.size > 0 || yearStart !== "1914" || yearEnd !== "1918";

  const rankLabel = ranks.size > 0 ? Array.from(ranks).join(", ") : "All Ranks";
  const unitLabel = units.size > 0 ? Array.from(units).join(", ") : "All Unit Types";
  const offenceLabel = offenceTypes.size > 0
    ? Array.from(offenceTypes).slice(0, 3).map(c => OFFENCES.find(o => o.code === c)?.description || c).join(", ") + (offenceTypes.size > 3 ? ` +${offenceTypes.size - 3} more` : "")
    : "All Offences";
  const yearLabel = `${yearStart}–${yearEnd}`;

  const offenceNameMap: Record<string, string> = {
      "12": "Desertion", "19": "Drunkenness", "9": "Disobedience",
      "15": "Absence Without Leave", "40": "Conduct Prejudicial",
      "10": "Insubordination", "41": "Theft", "11": "Neglect of Duty",
      "8": "Striking Superior",
  };

  const pickedNames = useMemo(() => {
    if (offenceTypes.size === 0) return null;
    return new Set(Array.from(offenceTypes).map(code => offenceNameMap[code]).filter(Boolean));
  }, [offenceTypes]);

  const topFiltered = useMemo(() => {
    if (!pickedNames) return topData;
    return topData.filter(d => pickedNames.has(d.name));
  }, [pickedNames]);

  const distFiltered = useMemo(() => {
    if (!pickedNames) return distData;
    const filtered = distData.filter(d => pickedNames.has(d.name));
    if (filtered.length === 0) return distData;
    const total = filtered.reduce((s, d) => s + d.value, 0);
    return filtered.map(d => ({ ...d, value: Math.round((d.value / total) * 100) }));
  }, [pickedNames]);

  const trendsFiltered = useMemo(() => {
    return trendsData.filter(d => Number(d.year) >= Number(yearStart) && Number(d.year) <= Number(yearEnd));
  }, [yearStart, yearEnd]);

  const bdFiltered = useMemo(() => {
    const data = breakdownMap[groupBy] || byRank;
    if (groupBy === "rank" && ranks.size > 0) {
      return data.filter(d => ranks.has(d.group));
    }
    return data;
  }, [groupBy, ranks]);



  const topTitle = hasFilters
    ? `Most Common Offences — ${offenceTypes.size > 0 ? offenceLabel : "All Offences"} (${yearLabel})`
    : "Most Common Courts Martial Offences";
  const topDesc = hasFilters
    ? `Showing the most frequent offences${ranks.size > 0 ? ` for ${rankLabel}` : ""}${units.size > 0 ? ` in ${unitLabel}` : ""} during ${yearLabel}.`
    : "This chart shows the offences that appeared most frequently in the dataset.";

  const distTitle = hasFilters
    ? `Offence Distribution — ${yearLabel}`
    : "Offence Distribution";
  const distDesc = hasFilters
    ? `Percentage breakdown of offences${ranks.size > 0 ? ` among ${rankLabel}` : ""}${units.size > 0 ? ` in ${unitLabel}` : ""}.`
    : "This chart shows how the different offence types compare as a percentage of all recorded courts martial cases.";

  const trendsTitle = `Offence Trends Over Time (${yearLabel})`;
  const trendsDesc = hasFilters
    ? `Offence frequency over ${yearLabel}${ranks.size > 0 ? ` for ${rankLabel}` : ""}${units.size > 0 ? ` in ${unitLabel}` : ""}.`
    : "This chart shows how the frequency of courts martial offences changed during the course of the war.";

  const bdLabel = bdOptions.find(o => o.value === groupBy)?.label || "Group";
  const bdTitle = hasFilters
    ? `Offences by ${bdLabel} — ${yearLabel}`
    : `Offences by Rank or Unit Type`;
  const bdDesc = hasFilters
    ? `Distribution of offences across ${bdLabel.toLowerCase()}s${offenceTypes.size > 0 ? ` for ${offenceLabel}` : ""} during ${yearLabel}.`
    : "This chart compares how offences are distributed across different groups within the military.";

  const topInsight = useMemo(() => {
      if (topFiltered.length === 0) return ["No offences match the selected filters."];
      const top = topFiltered[0]?.name;
      const items = [`${top} appears most frequently${hasFilters ? " under the selected filters" : " in the records"}.`];
      if (topFiltered.length > 1) items.push(`${topFiltered[1]?.name} is the second most common offence.`);
      if (topFiltered.length > 2) items.push(`${topFiltered.length - 2} other offence types also appear in this selection.`);
      return items;
  }, [topFiltered, hasFilters]);

  const distInsight = useMemo(() => {
    if (distFiltered.length === 0) return ["No data matches the selected filters."];
    const top = distFiltered[0];
    return [
      `${top.name} accounts for ${top.value}% of the${hasFilters ? " filtered" : ""} records.`,
      `${distFiltered.length} offence categories are represented in this view.`,
    ];
  }, [distFiltered, hasFilters]);

  const trendsInsight = useMemo(() => {
    const items: string[] = [];
    if (trendsFiltered.length < 2) {
      items.push("Select a wider year range to observe trends over time.");
    } else {
      items.push(`Data shown for ${yearLabel}${ranks.size > 0 ? ` filtered to ${rankLabel}` : ""}.`);
      items.push("Look for increases or decreases across the selected period.");
    }
    return items;
  }, [trendsFiltered, yearLabel, rankLabel, ranks]);

  const bdInsight = useMemo(() => {
    if (bdFiltered.length === 0) return ["No data matches the selected filters."];
    const topGroup = bdFiltered.reduce((a, b) =>
      (a.Desertion + a.Drunkenness + a.Disobedience) > (b.Desertion + b.Drunkenness + b.Disobedience) ? a : b
    );
    return [
      `${topGroup.group} shows the highest number of recorded offences in this view.`,
      `${bdFiltered.length} ${bdLabel.toLowerCase()} groups are compared${hasFilters ? " under the current filters" : ""}.`,
    ];
  }, [bdFiltered, bdLabel, hasFilters]);

  const bdData = bdFiltered;

  const ExpandBtn = ({ section }: { section: string }) => (
    <button
      onClick={() => setFullscreen(section)}
      className="p-1 rounded-sm hover:bg-olive/10 transition-colors"
      title="Expand to fullscreen"
    >
      <Maximize2 className="w-3.5 h-3.5 text-muted-foreground" />
    </button>
  );

  const drawTop = () => (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={topFiltered} layout="vertical" margin={{ left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={150} />
          <RechartsTooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
          <Bar dataKey="value" radius={[0, 3, 3, 0]}>
            {topFiltered.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
  );


  const drawDist = () => (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <RechartsTooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
        <Pie data={distFiltered} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="70%"
          label={({ name, value }) => `${name} (${value}%)`} labelLine={{ strokeWidth: 1 }}>
          {distFiltered.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );

  const drawTrends = () => (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={trendsFiltered}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="year" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
        <RechartsTooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {Object.keys(LINE_COLORS).filter((k) => visibleOffences.has(k)).map((offence) => (
          <Line
            key={offence}
            type="monotone"
            dataKey={offence}
            stroke={LINE_COLORS[offence]}
            strokeWidth={2}
            dot={{ fill: LINE_COLORS[offence], r: 3 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );

  const drawBreakdown = () => (
      <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bdData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="group" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-15} textAnchor="end" height={50} />
            <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
            <RechartsTooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Desertion" stackId="a" fill="hsl(var(--rust))" />
            <Bar dataKey="Drunkenness" stackId="a" fill="hsl(var(--olive))" />
            <Bar dataKey="Disobedience" stackId="a" fill="hsl(var(--navy))" radius={[3, 3, 0, 0]} />
          </BarChart>
      </ResponsiveContainer>
  );

  return (
    <PageLayout
        code="P-OT"
        title="Offence Trends — WWI Courts Martial Records"
        subtitle="Explore how disciplinary offences were recorded among Canadian soldiers during the First World War (1914–1918)."
    >

      <div className="p-4 bg-muted/30 border border-border rounded-md -mt-2">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-olive flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="text-sm font-body text-foreground">
                This page summarizes patterns in military courts martial records during the First World War.
              </p>
              <p className="text-sm font-body text-muted-foreground">
                The charts below help you understand which offences were most common, how disciplinary activity changed over time, and how offences varied across different groups such as ranks or unit types.
              </p>
              <Link
                to="/metadata"
                className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive/80 transition-colors underline underline-offset-2"
              >
                <BookOpen className="w-3.5 h-3.5" />
                View dataset information
              </Link>
            </div>
          </div>
      </div>

      <WireBox dashed={false} label="EXPLORE THE DATA" accent="gold">
        <p className="text-sm font-body text-muted-foreground mb-4">
          Use the filters below to focus on specific years, ranks, units, or offences.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
          <div className="flex flex-col gap-1.5">
            <FilterTip text="Shows offences recorded during selected years of the war.">
              <label className="text-xs font-body font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 cursor-help">
                Year Range
                <HelpCircle className="w-3 h-3 text-muted-foreground/60" />
              </label>
            </FilterTip>
            <div className="flex items-center gap-1.5">
              <select value={yearStart} onChange={(e) => { setYearStart(e.target.value); if (Number(e.target.value) > Number(yearEnd)) setYearEnd(e.target.value); }}
                className="flex-1 px-2 py-2 text-sm bg-card border border-border rounded-sm text-foreground outline-none focus:border-olive/60">
                {["1914","1915","1916","1917","1918"].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <span className="text-xs text-muted-foreground">to</span>
              <select value={yearEnd} onChange={(e) => { setYearEnd(e.target.value); if (Number(e.target.value) < Number(yearStart)) setYearStart(e.target.value); }}
                className="flex-1 px-2 py-2 text-sm bg-card border border-border rounded-sm text-foreground outline-none focus:border-olive/60">
                {["1914","1915","1916","1917","1918"].filter(y => Number(y) >= Number(yearStart)).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <FilterTip text="Allows comparison of disciplinary patterns across military ranks.">
              <span className="text-xs font-body font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 cursor-help">
                Rank <HelpCircle className="w-3 h-3 text-muted-foreground/60" />
              </span>
            </FilterTip>
            <MultiSelectDropdown label="" placeholder="All Ranks" options={rankOpts} selected={ranks}
              onToggle={(id) => toggleIn(setRanks, id)} onSelectAll={(ids) => addAll(setRanks, ids)}
              onDeselectAll={(ids) => removeAll(setRanks, ids)} onClearAll={() => setRanks(new Set())} />
          </div>

          <div className="flex flex-col gap-1.5">
            <FilterTip text="Focus on a specific unit type.">
              <span className="text-xs font-body font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 cursor-help">
                Unit Type <HelpCircle className="w-3 h-3 text-muted-foreground/60" />
              </span>
            </FilterTip>
            <MultiSelectDropdown label="" placeholder="All Unit Types" options={unitOpts} selected={units}
              onToggle={(id) => toggleIn(setUnits, id)} onSelectAll={(ids) => addAll(setUnits, ids)}
              onDeselectAll={(ids) => removeAll(setUnits, ids)} onClearAll={() => setUnits(new Set())} />
          </div>

          <div className="flex flex-col gap-1.5">
            <FilterTip text="Examine trends for a specific offence category.">
              <span className="text-xs font-body font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1 cursor-help">
                Offence Type <HelpCircle className="w-3 h-3 text-muted-foreground/60" />
              </span>
            </FilterTip>
            <MultiSelectDropdown label="" placeholder="All Offences" options={offenceOpts} selected={offenceTypes}
              onToggle={(id) => toggleIn(setOffenceTypes, id)} onSelectAll={(ids) => addAll(setOffenceTypes, ids)}
              onDeselectAll={(ids) => removeAll(setOffenceTypes, ids)} onClearAll={() => setOffenceTypes(new Set())} />
          </div>

          <div className="flex gap-2 items-end pt-4">
            <WireButton filled accent>Apply</WireButton>
            <WireButton onClick={clearAll}>Reset</WireButton>
          </div>
        </div>
        {filterText && (
          <p className="text-[10px] text-muted-foreground font-body mt-3">Active: {filterText}</p>
        )}
      </WireBox>

      {fullscreen === "top" && (
        <Overlay title={topTitle} onClose={() => setFullscreen(null)}>
          <div className="h-[70vh]">{drawTop()}</div>
          <InsightBox items={topInsight} />
        </Overlay>
      )}
      <SectionBox title={topTitle} description={topDesc} accent="rust">
        <div className="flex items-center justify-between mb-2">
          <WireChartTypeSelector defaultType="bar" onChange={setTopChartType} />
          <ExpandBtn section="top" />
        </div>
        <div className="h-80">
          {topChartType === "bar" ? drawTop() : (
            <SampleChart type={topChartType} data={topFiltered} />
          )}
        </div>
        <InsightBox items={topInsight} />
      </SectionBox>

      {fullscreen === "dist" && (
        <Overlay title={distTitle} onClose={() => setFullscreen(null)}>
          <div className="h-[70vh]">{drawDist()}</div>
          <InsightBox items={distInsight} />
        </Overlay>
      )}
      <SectionBox title={distTitle} description={distDesc} accent="navy">
        <div className="flex items-center justify-between mb-2">
          <WireChartTypeSelector defaultType="pie" onChange={setDistChartType} />
          <ExpandBtn section="dist" />
        </div>
        <div className="h-72">
          {distChartType === "pie" ? drawDist() : (
            <SampleChart type={distChartType} data={distFiltered} />
          )}
        </div>
        <InsightBox items={distInsight} />
      </SectionBox>

      {fullscreen === "trends" && (
        <Overlay title={trendsTitle} onClose={() => setFullscreen(null)}>
          <div className="h-[70vh]">{drawTrends()}</div>
          <InsightBox items={trendsInsight} />
        </Overlay>
      )}
      <SectionBox title={trendsTitle} description={trendsDesc} accent="olive">
        <div className="flex items-center justify-between mb-2">
          <WireChartTypeSelector defaultType="line" onChange={setTrendsChartType} />
          <ExpandBtn section="trends" />
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {Object.keys(LINE_COLORS).map((offence) => (
            <button
              key={offence}
              onClick={() => toggleOffence(offence)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-body rounded-sm border transition-colors ${
                visibleOffences.has(offence)
                  ? "border-olive bg-olive/10 text-foreground font-medium"
                  : "border-border text-muted-foreground hover:border-olive/40"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: LINE_COLORS[offence], opacity: visibleOffences.has(offence) ? 1 : 0.3 }} />
              {offence}
            </button>
          ))}
        </div>
        <div className="h-64">
          {trendsChartType === "line" ? drawTrends() : (
            <SampleChart type={trendsChartType} data={trendsFiltered.map((d) => ({ name: d.year, value: d.Desertion + d.Drunkenness + d.Disobedience + d.AWOL }))} />
          )}
        </div>
        <InsightBox items={trendsInsight} />
      </SectionBox>

      {fullscreen === "breakdown" && (
        <Overlay title={bdTitle} onClose={() => setFullscreen(null)}>
          <div className="h-[70vh]">{drawBreakdown()}</div>
          <InsightBox items={bdInsight} />
        </Overlay>
      )}
      <SectionBox title={bdTitle} description={bdDesc} accent="teal">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <WireChartTypeSelector defaultType="bar" onChange={setBreakdownChartType} />
            <span className="text-xs text-muted-foreground font-body">View by:</span>
          </div>
          <ExpandBtn section="breakdown" />
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {bdOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setBreakdownDimension(opt.value)}
              className={`px-3 py-1.5 text-xs font-body rounded-sm border transition-colors ${
                groupBy === opt.value
                  ? "border-olive bg-olive/10 text-foreground font-semibold"
                  : "border-border text-muted-foreground hover:border-olive/40 hover:bg-olive/5"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="h-64">
          {breakdownChartType === "bar" ? drawBreakdown() : (
            <SampleChart type={breakdownChartType} data={bdData.map((d) => ({ name: d.group, value: d.Desertion + d.Drunkenness + d.Disobedience }))} />
          )}
        </div>
        <InsightBox items={bdInsight} />
      </SectionBox>

      <WireBox dashed={false} label="KEY INSIGHTS FROM THE DATA" accent="gold">
          <div className="space-y-3">
            {[
              "Desertion is the most common offence recorded in the courts martial dataset.",
              "Disciplinary activity appears to increase during the middle years of the war.",
              "Lower-ranked soldiers appear more frequently in disciplinary records.",
              "Certain unit types or occupations may show different offence patterns.",
              "Drunkenness offences remain consistently high throughout the war, suggesting persistent issues with alcohol despite military prohibitions.",
            ].map((insight, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm font-body text-foreground">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-gold/15 text-gold text-xs font-semibold flex items-center justify-center mt-0.5">{i + 1}</span>
                <span>{insight}</span>
              </div>
            ))}
          </div>
      </WireBox>

      <WireBox dashed={false} label="HISTORICAL CONTEXT" accent="navy">
        <div className="flex items-start gap-3">
            <History className="w-5 h-5 text-navy flex-shrink-0 mt-0.5" />
            <div className="space-y-3">
              <p className="text-sm font-body text-foreground">
                Courts martial were military trials used to enforce discipline within the Canadian Expeditionary Force during the First World War.
              </p>
              <p className="text-sm font-body text-muted-foreground">
                Offences could range from minor disciplinary violations such as drunkenness to more serious offences such as desertion.
              </p>
              <p className="text-sm font-body text-muted-foreground">
                The patterns shown here reflect recorded disciplinary proceedings rather than the full experience of soldiers during the war.
              </p>
            </div>
        </div>
      </WireBox>

      <div className="flex justify-center gap-4">
        <WireButton filled accent onClick={() => navigate("/export")} className="gap-2 text-sm py-2.5 px-6">
          <Download className="w-4 h-4" /> Export Results
        </WireButton>
          <SaveToDashboard reportName="Offence Trends Analysis" reportType="Overview" />
      </div>
    </PageLayout>
  );
};

export default CourtsMartialAnalysis;
