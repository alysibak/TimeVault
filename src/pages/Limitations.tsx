import { AlertTriangle } from "lucide-react";
import { PageLayout } from "@/components/PageLayout";
import { WireBox } from "@/components/wireframe";

const sections = [
  {
      label: "DATA LIMITATIONS",
      items: [
        { title: "Reporting Gaps", desc: "Not all Canadian incidents were recorded; underreporting varies by offence, CEF unit, and period." },
        { title: "Temporal Coverage", desc: "Inconsistent collection methods or missing periods in Canadian historical records." },
        { title: "Geographic Boundaries", desc: "Canadian unit deployment areas changed over time, affecting area-based comparisons." },
      ],
  },
  {
    label: "METHODOLOGICAL LIMITATIONS",
    items: [
        { title: "Pattern Detection", desc: "ML patterns in Canadian data may be correlations, not causal relationships." },
        { title: "Sample Size", desc: "Small Canadian units or rare offences may lack sufficient data for reliable analysis." },
    ],
  },
];


export default function Limitations() {
    return (
      <PageLayout code="P-13" title="Known Limitations" subtitle="Important constraints on Canadian data completeness, coverage gaps, and analytical methods to consider when interpreting results" maxWidth="max-w-2xl">
        {sections.map((s) => (
            <WireBox key={s.label} dashed={false} label={s.label}>
              <ul className="space-y-3 text-sm mt-1">
                  {s.items.map((item) => (
                    <li key={item.title} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rust mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-serif font-medium">{item.title}</p>
                          <p className="text-muted-foreground text-xs font-body">{item.desc}</p>
                        </div>
                    </li>
                  ))}
              </ul>
            </WireBox>
        ))}
      </PageLayout>
    );
}
