import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { ChartType } from "@/components/wireframe/WireChartTypeSelector";

const fallback = [
    { name: "A", value: 42 },
    { name: "B", value: 28 },
    { name: "C", value: 65 },
    { name: "D", value: 35 },
    { name: "E", value: 51 },
    { name: "F", value: 19 },
];

const COLORS = [
  "hsl(var(--olive))",
  "hsl(var(--navy))",
  "hsl(var(--rust))",
  "hsl(var(--gold))",
  "hsl(var(--teal))",
  "hsl(var(--copper))",
];
const SampleTable = ({ data }: { data: typeof fallback }) => (
    <table className="w-full text-xs font-body">
      <thead>
        <tr className="border-b border-border">
            <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Category</th>
            <th className="text-right py-1 px-2 text-muted-foreground font-semibold">Count</th>
            <th className="text-right py-1 px-2 text-muted-foreground font-semibold">%</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d) => {
          const total = data.reduce((sum, item) => sum + item.value, 0);
          return (
              <tr key={d.name} className="border-b border-border/50 hover:bg-olive/5 transition-colors">
                <td className="py-1 px-2">{d.name}</td>
                <td className="text-right py-1 px-2">{d.value}</td>
                <td className="text-right py-1 px-2">{((d.value / total) * 100).toFixed(1)}%</td>
              </tr>
          );
        })}
      </tbody>
    </table>
);

export interface SampleChartData {
    name: string;
    value: number;
}
interface SampleChartProps {
  type: ChartType;
  data?: SampleChartData[];
}

export const SampleChart = ({ type, data }: SampleChartProps) => {
    const items = data || fallback;
    if (type === "table") return <SampleTable data={items} />;

    return (
      <ResponsiveContainer width="100%" height="100%">
        {type === "bar" ? (
          <BarChart data={items}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
              <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                {items.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
          </BarChart>
        ) : type === "line" ? (
            <LineChart data={items}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
              <Line type="monotone" dataKey="value" stroke="hsl(var(--olive))" strokeWidth={2} dot={{ fill: "hsl(var(--olive))", r: 3 }} />
            </LineChart>
        ) : type === "pie" ? (
          <PieChart>
            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
            <Pie data={items} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="70%" label={{ fontSize: 10 }}>
                {items.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
            </Pie>
          </PieChart>
        ) : (
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis dataKey="value" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "hsl(var(--border))" }} />
              <Scatter data={items} fill="hsl(var(--navy))">
                  {items.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
              </Scatter>
            </ScatterChart>
        )}
      </ResponsiveContainer>
    );
};
