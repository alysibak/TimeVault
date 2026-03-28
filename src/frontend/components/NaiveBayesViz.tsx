import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from "recharts";
import patternData from "@/data/pattern_analysis.json";

type FeatureKey = "rank" | "unit_type" | "enlistment_year";

interface DistEntry {
  value: string;
  probability: number;
}

interface FeatureBlock {
  significant: boolean;
  full_distribution: DistEntry[];
}

interface OffenceClass {
  prior: number;
  count: number;
  features: Record<FeatureKey, FeatureBlock>;
}

const classes = patternData.classes as Record<string, OffenceClass>;
const totalRecords = (patternData as { total_records: number }).total_records;

const FEATURE_LABELS: Record<FeatureKey, string> = {
  rank: "Rank",
  unit_type: "Unit Type",
  enlistment_year: "Enlistment Year",
};

export const OFFENCE_COLORS: Record<string, string> = {
  "Absence/Desertion": "#2563a8",
  "Combat/Enemy":      "#e8773a",
  "Custody Offences":  "#5cb85c",
  "Drunkenness":       "#f2918b",
  "Fraud/Theft/Property": "#7a4b3a",
  "Insubordination":   "#c050a0",
  "Misconduct":        "#b0b0b0",
  "Neglect/Orders":    "#c8c23c",
  "Other":             "#5bc0de",
};

const tooltipStyle = {
  fontSize: 11,
  borderRadius: 4,
  borderColor: "hsl(var(--border))",
  backgroundColor: "hsl(var(--background))",
  color: "hsl(var(--foreground))",
};

const tickStyle = { fontSize: 10, fill: "hsl(var(--muted-foreground))" };

function computeBaseline(feature: FeatureKey, value: string): number {
  let baseline = 0;
  for (const cls of Object.values(classes)) {
    const entry = cls.features[feature].full_distribution.find(e => e.value === value);
    baseline += (entry?.probability ?? 0) * cls.prior;
  }
  return baseline;
}

// ---------------------------------------------------------------------------
// 1. OffenceDistributionChart
// ---------------------------------------------------------------------------

export function OffenceDistributionChart() {
  const data = useMemo(() => {
    return Object.entries(classes)
      .map(([name, c]) => ({
        name,
        prior: +(c.prior * 100).toFixed(1),
        count: c.count,
      }))
      .sort((a, b) => a.prior - b.prior);
  }, []);

  const barColor = "#5b93c5";
  const barColorDark = "#2b6491";

  return (
    <ResponsiveContainer width="100%" height={data.length * 42 + 40}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 90, top: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis
          type="number"
          tick={tickStyle}
          tickFormatter={(v: number) => `${(v / 100).toFixed(2)}`}
          domain={[0, "auto"]}
          label={{ value: "Proportion of All Records", position: "insideBottom", offset: -2, fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={150}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          label={{ value: "Offence Type", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number, _: string, props: { payload: { count: number } }) =>
            [`${v.toFixed(1)}% (n=${props.payload.count.toLocaleString()})`, "Proportion"]
          }
        />
        <Bar
          dataKey="prior"
          radius={[0, 3, 3, 0]}
          label={{
            position: "right",
            fontSize: 10,
            fill: "hsl(var(--foreground))",
            formatter: (_: number, entry: { name: string; prior: number; count: number }) => {
              if (typeof entry === "object" && entry.count !== undefined)
                return `${entry.prior.toFixed(1)}%  (n=${entry.count.toLocaleString()})`;
              return "";
            },
          }}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={d.prior > 10 ? barColorDark : barColor} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ---------------------------------------------------------------------------
// 2. TopPatternLiftsChart
// ---------------------------------------------------------------------------

interface LiftEntry {
  label: string;
  lift: number;
  offence: string;
  feature: string;
  value: string;
  probability: number;
}

function liftGradient(idx: number, total: number): string {
  const t = total <= 1 ? 0 : idx / (total - 1);
  if (t < 0.25) {
    const s = t / 0.25;
    const r = Math.round(34 + s * (130 - 34));
    const g = Math.round(170 + s * (190 - 170));
    const b = Math.round(60 + s * (50 - 60));
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    const r = Math.round(130 + s * (220 - 130));
    const g = Math.round(190 + s * (200 - 190));
    const b = Math.round(50 + s * (60 - 50));
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    const r = Math.round(220 + s * (230 - 220));
    const g = Math.round(200 - s * (200 - 150));
    const b = Math.round(60 + s * (50 - 60));
    return `rgb(${r},${g},${b})`;
  }
  const s = (t - 0.75) / 0.25;
  const r = Math.round(230 - s * (230 - 200));
  const g = Math.round(150 - s * (150 - 80));
  const b = Math.round(50 + s * (60 - 50));
  return `rgb(${r},${g},${b})`;
}

interface TopPatternLiftsChartProps {
  features: FeatureKey[];
}

export function TopPatternLiftsChart({ features }: TopPatternLiftsChartProps) {
  const data = useMemo(() => {
    const all: LiftEntry[] = [];
    for (const [offence, cls] of Object.entries(classes)) {
      for (const feat of features) {
        const block = cls.features[feat];
        for (const entry of block.full_distribution) {
          const baseline = computeBaseline(feat, entry.value);
          if (baseline <= 0) continue;
          const lift = entry.probability / baseline;
          if (lift >= 1.3) {
            const lbl = features.length === 1
              ? `${offence} ← ${entry.value}`
              : `${offence}\n← ${FEATURE_LABELS[feat].toLowerCase()}: ${entry.value}`;
            all.push({
              label: lbl,
              lift: +lift.toFixed(1),
              offence,
              feature: FEATURE_LABELS[feat],
              value: entry.value,
              probability: entry.probability,
            });
          }
        }
      }
    }
    return all.sort((a, b) => b.lift - a.lift).slice(0, 25);
  }, [features]);

  return (
    <ResponsiveContainer width="100%" height={data.length * 32 + 60}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 50, top: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis
          type="number"
          tick={tickStyle}
          domain={[0, "auto"]}
          label={{ value: "Lift vs Baseline (x)", position: "insideBottom", offset: -2, fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={240}
          tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number, _name: string, props: { payload: LiftEntry }) => {
            const p = props.payload;
            return [
              `${v.toFixed(1)}× baseline  (P = ${(p.probability * 100).toFixed(0)}%)`,
              "Lift",
            ];
          }}
        />
        <ReferenceLine
          x={1}
          stroke="hsl(var(--muted-foreground))"
          strokeDasharray="4 4"
          label={{ value: "Baseline (1.0x)", fontSize: 9, fill: "hsl(var(--muted-foreground))", position: "insideBottomRight" }}
        />
        <Bar
          dataKey="lift"
          radius={[0, 3, 3, 0]}
          label={{ position: "right", fontSize: 10, fill: "hsl(var(--foreground))", formatter: (v: number) => `${v.toFixed(1)}x` }}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={liftGradient(i, data.length)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ---------------------------------------------------------------------------
// 3. ConditionalHeatmap
// ---------------------------------------------------------------------------

interface ConditionalHeatmapProps {
  feature: FeatureKey;
}

function ylOrRdColor(t: number): string {
  const clamp = Math.max(0, Math.min(1, t));
  if (clamp < 0.25) {
    const s = clamp / 0.25;
    return `rgb(${255}, ${255 - Math.round(s * 30)}, ${230 - Math.round(s * 100)})`;
  }
  if (clamp < 0.5) {
    const s = (clamp - 0.25) / 0.25;
    return `rgb(${255}, ${225 - Math.round(s * 55)}, ${130 - Math.round(s * 60)})`;
  }
  if (clamp < 0.75) {
    const s = (clamp - 0.5) / 0.25;
    return `rgb(${255 - Math.round(s * 30)}, ${170 - Math.round(s * 80)}, ${70 - Math.round(s * 30)})`;
  }
  const s = (clamp - 0.75) / 0.25;
  return `rgb(${225 - Math.round(s * 80)}, ${90 - Math.round(s * 60)}, ${40 - Math.round(s * 20)})`;
}

export function ConditionalHeatmap({ feature }: ConditionalHeatmapProps) {
  const { offenceNames, featureValues, grid, maxProb } = useMemo(() => {
    const offenceNames = Object.keys(classes);
    const valSet = new Set<string>();
    let maxProb = 0;
    for (const cls of Object.values(classes)) {
      for (const entry of cls.features[feature].full_distribution) {
        valSet.add(entry.value);
        if (entry.probability > maxProb) maxProb = entry.probability;
      }
    }
    const featureValues = Array.from(valSet);

    const grid: Record<string, Record<string, number>> = {};
    for (const [offence, cls] of Object.entries(classes)) {
      grid[offence] = {};
      for (const entry of cls.features[feature].full_distribution) {
        grid[offence][entry.value] = entry.probability;
      }
    }
    return { offenceNames, featureValues, grid, maxProb };
  }, [feature]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-body border-collapse">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-2 px-2 text-muted-foreground font-semibold sticky left-0 bg-background z-10 min-w-[130px]">
              Offence Class
            </th>
            {featureValues.map((v) => (
              <th
                key={v}
                className="text-center py-2 px-1.5 text-muted-foreground font-semibold font-mono whitespace-nowrap"
                style={featureValues.length > 6 ? { writingMode: "vertical-rl", height: "90px", minWidth: "34px" } : { minWidth: "60px" }}
              >
                {v}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {offenceNames.map((offence) => (
            <tr key={offence} className="border-b border-border/40">
              <td className="py-1.5 px-2 text-[11px] font-body whitespace-nowrap sticky left-0 bg-background z-10 font-medium text-foreground">
                {offence}
              </td>
              {featureValues.map((val) => {
                const prob = grid[offence]?.[val] ?? 0;
                const intensity = maxProb > 0 ? prob / maxProb : 0;
                const bg = ylOrRdColor(intensity);
                const textColor = intensity > 0.7 ? "#fff" : "hsl(var(--foreground))";
                return (
                  <td
                    key={val}
                    className="text-center py-1.5 px-1.5 font-mono text-[11px] font-semibold"
                    style={{ backgroundColor: bg, color: textColor }}
                    title={`P(${val} | ${offence}) = ${(prob * 100).toFixed(1)}%`}
                  >
                    {Math.round(prob * 100)}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-end gap-1.5 mt-2 text-[10px] text-muted-foreground font-body">
        <span>Low</span>
        <div className="flex h-3">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="w-2 h-full" style={{ backgroundColor: ylOrRdColor(i / 19) }} />
          ))}
        </div>
        <span>High</span>
        <span className="ml-2 italic">P(value | class)</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. PerCapitaStackedChart
// ---------------------------------------------------------------------------

interface PerCapitaStackedChartProps {
  feature: FeatureKey;
}

export function PerCapitaStackedChart({ feature }: PerCapitaStackedChartProps) {
  const { data, offenceNames } = useMemo(() => {
    const offenceNames = Object.keys(classes);
    const valSet = new Set<string>();
    for (const cls of Object.values(classes)) {
      for (const entry of cls.features[feature].full_distribution) {
        valSet.add(entry.value);
      }
    }
    const featureValues = Array.from(valSet);

    const rows = featureValues.map((val) => {
      const raw: Record<string, number> = {};
      let total = 0;
      for (const [offence, cls] of Object.entries(classes)) {
        const entry = cls.features[feature].full_distribution.find((e) => e.value === val);
        const weighted = (entry?.probability ?? 0) * cls.prior;
        raw[offence] = weighted;
        total += weighted;
      }
      const row: Record<string, number | string> = { name: val };
      for (const offence of offenceNames) {
        row[offence] = total > 0 ? +((raw[offence] / total) * 100).toFixed(2) : 0;
      }
      return row;
    });

    return { data: rows, offenceNames };
  }, [feature]);

  return (
    <div>
      <ResponsiveContainer width="100%" height={data.length * 42 + 70}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20, top: 8, bottom: 20 }} stackOffset="expand" barSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
          <XAxis
            type="number"
            tick={tickStyle}
            tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
            domain={[0, 1]}
            label={{ value: "Proportion of Records", position: "insideBottom", offset: -12, fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number, name: string) => [`${(v * 100).toFixed(1)}%`, name]}
          />
          <Legend
            wrapperStyle={{ fontSize: 10, fontFamily: "var(--font-body)" }}
            iconSize={10}
          />
          {offenceNames.map((offence) => (
            <Bar
              key={offence}
              dataKey={offence}
              stackId="a"
              fill={OFFENCE_COLORS[offence] ?? "hsl(var(--muted))"}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
