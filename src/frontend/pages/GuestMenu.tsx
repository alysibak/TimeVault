import { useNavigate } from "react-router-dom";
import { PageLayout } from "@/components/PageLayout";
import { BarChart3, GitCompare, Search, Database, BookOpen } from "lucide-react";


const GuestMenu = () => {
  const navigate = useNavigate();

  const modules = [
    { icon: BarChart3, title: "Offence Trends", desc: "Browse courts martial offence frequencies, distributions,  and demographic breakdowns. Filter by rank, unit type, enlistment year, birthplace, and other soldier characteristics.", path: "/overview", color: "from-olive to-olive-light", badgeColor: "bg-olive/10 text-olive" },
     { icon: GitCompare, title: "Compare", desc: "Build side-by-side comparisons of courts martial patterns between different soldier groups. Compare by unit type, rank, enlistment period, or other demographics to identify differences.", path: "/compare", color: "from-navy to-slate-blue", badgeColor: "bg-navy/10 text-navy" },
      { icon: Search, title: "ML Analysis", desc: "Apply decision tree, logistic regression, and naive bayes classification to discover which soldier features predict court martial outcomes.  Select features and view results as tree diagrams, coefficient charts, or confusion matrices.", path: "/advanced", color: "from-teal to-sage", badgeColor: "bg-teal/10 text-teal" },
   { icon: Database, title: "Dataset Info", desc: "View database schema, table statistics, data quality metrics, and known limitations.  Understand the scope and structure of the underlying CEF records.", path: "/metadata", color: "from-slate-blue to-navy", badgeColor: "bg-navy/10 text-navy" },
        { icon: BookOpen, title: "User Manual", desc: "Step-by-step guide to each module, offence code definitions, occupation categories, and how to interpret analysis results.", path: "/user-manual", color: "from-sage to-olive", badgeColor: "bg-sage/10 text-sage" },
  ];

  return (
    <PageLayout
        code="P-02"
        title="Menu"
        subtitle="Aggregate Canadian CEF disciplinary data (1914-1918)"
        maxWidth="max-w-3xl"
        backButtonLabel="Back to Sign In"
        backButtonPath="/"
    >
      <p className="text-sm text-muted-foreground font-body mb-5 leading-relaxed">
        Select a module below to begin exploring the data.  Each module offers different analytical tools for examining patterns in WWI Canadian courts martial records.
         </p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((m) => (
            <div
                key={m.path}
                className="panel cursor-pointer hover:shadow-lg transition-all group relative overflow-hidden"
                onClick={() => navigate(m.path)}
            >
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${m.color}`} />
              <div className="flex items-center gap-2.5 mb-2 pt-1">
                  <div className={`w-9 h-9 rounded-md ${m.badgeColor} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <m.icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="font-serif font-semibold text-sm">{m.title}</h3>
              </div>

              <p className="text-xs text-muted-foreground font-body leading-relaxed">{m.desc}</p>
            </div>
          ))}
      </div>
    </PageLayout>
  );
};

export default GuestMenu;
