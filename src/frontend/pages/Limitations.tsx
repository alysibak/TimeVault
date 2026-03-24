import { AlertTriangle, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { WireBox } from "@/components/wireframe";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";

const sections = [
  {
      label: "DATA LIMITATIONS",
      items: [
        { title: "Reporting Gaps", desc: "Not all incidents during the 1914-1918 period were formally recorded. Underreporting varies by offence type, CEF unit, and stage of the war, meaning some disciplinary actions may be absent from the dataset entirely." },
         { title: "Temporal Coverage", desc: "Collection methods changed over the course of the war, and some periods - particularly early mobilization and the final months of conflict - have fewer surviving records, which may skew time-based analyses." },
        { title: "Geographic Boundaries", desc: "Canadian unit deployment areas shifted frequently between 1914 and 1918. Area-based comparisons should be interpreted cautiously, as the same unit may have operated across multiple theatres." },
      ],
  },
  {
    label: "METHODOLOGICAL LIMITATIONS",
    items: [
        { title: "Pattern Detection", desc: "Machine learning models are trained on the available historical data and may surface correlations rather than causal relationships. Patterns found do not necessarily reflect all factors that influenced disciplinary outcomes during the war." },
         { title: "Sample Size", desc: "Small Canadian units or rare offence categories may not have enough recorded cases for statistically reliable analysis. Results for these groups should be treated as indicative rather than definitive." },
    ],
  },
];


export default function Limitations() {
    return (
      <PageLayout code="P-13" title="Known Limitations" subtitle="Important constraints on Canadian data completeness, coverage gaps, and analytical methods to consider when interpreting results" maxWidth="max-w-2xl">
        <Link
            to="/user-manual#um-notes"
          className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
        >
            <BookOpen className="w-3.5 h-3.5" />
          View in User Manual
        </Link>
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
        <HelpFloatMenu manualSectionId="um-notes" />
      </PageLayout>
    );
}
