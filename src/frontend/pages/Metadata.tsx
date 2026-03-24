import { Calendar, MapPin, AlertTriangle, Shield, FileText, Users, Database, HardDrive, Activity, BookOpen } from "lucide-react";
import { WireBox, WireButton, WirePageCode } from "@/components/wireframe";
import { PageLayout } from "@/components/PageLayout";
import { SectionNav } from "@/components/SectionNav";
import { useNavigate, useLocation, Link } from "react-router-dom";
import logo from "@/assets/timevault-logo.png";
import { HelpFloatMenu } from "@/components/HelpFloatMenu";

const Metadata = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const isAdmin = location.pathname === "/admin-metadata";

    if (isAdmin) {
      return (
        <div className="min-h-screen bg-background p-6">
            <WirePageCode code="P-22" />
            <header className="nav-bar rounded-sm px-5 py-3 flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                  <span className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => navigate("/admin-dashboard")}>
                    <img src={logo} alt="TimeVault logo" className="w-7 h-7" />
                    <span className="font-serif font-bold text-sm text-gold tracking-widest">TIMEVAULT</span>
                  </span>
                  <span className="text-xs text-gold px-2 py-0.5 border border-gold/40 rounded-sm font-body">ADMIN</span>
              </div>
            </header>

            <div className="container mx-auto max-w-4xl space-y-6">
                <div className="text-center space-y-2 pb-2">
                    <h1 className="text-xl font-serif font-bold text-foreground">System Metadata</h1>
                    <p className="text-sm text-muted-foreground font-body">Database schema, table statistics, pipeline configuration, and data quality metrics</p>
                    <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent mx-auto" />
                </div>

                <p className="text-sm text-muted-foreground font-body leading-relaxed mb-4">
                  This page provides information about the underlying database structure and data quality. The database stores CEF enlistment records (soldier demographics and service details) and WWI courts martial records (disciplinary proceedings), along with supporting reference tables.
                </p>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Total Records", value: "1,247,893", icon: Database },
                    { label: "Tables", value: "8", icon: HardDrive },
                    { label: "Last Ingestion", value: "Jan 15, 2026", icon: Activity },
                  ].map((stat) => (
                      <WireBox key={stat.label} dashed={false} className="p-4 text-center">
                        <stat.icon className="w-5 h-5 text-olive mx-auto mb-2" />
                          <p className="font-mono text-lg font-bold">{stat.value}</p>
                          <p className="text-xs text-muted-foreground font-body">{stat.label}</p>
                      </WireBox>
                  ))}
                </div>

                <WireBox dashed={false} label="DATABASE TABLES" accent="olive">
                    <WireBox dashed={false} className="p-0 overflow-hidden">
                        <div className="grid grid-cols-12 gap-2 p-3 bg-olive/10 text-xs font-body font-semibold uppercase tracking-wide text-olive border-b border-border">
                            <div className="col-span-4">Table Name</div>
                            <div className="col-span-4">Rows</div>
                            <div className="col-span-4">Last Updated</div>
                        </div>
                        {[
                          { name: "soldiers", rows: "620,491", updated: "2026-01-15 03:48" },
                          { name: "courts_martial", rows: "43,217", updated: "2026-01-15 03:48" },
                          { name: "offences", rows: "87", updated: "2026-01-10 14:22" },
                          { name: "units", rows: "1,432", updated: "2026-01-15 03:47" },
                          { name: "ranks", rows: "24", updated: "2026-01-02 09:15" },
                          { name: "locations", rows: "3,891", updated: "2026-01-15 03:47" },
                          { name: "pipeline_runs", rows: "578,751", updated: "2026-01-15 03:49" },
                          { name: "audit_log", rows: "12,034", updated: "2026-01-15 04:00" },
                        ].map((table, index) => (
                            <div key={table.name}
                                className={`grid grid-cols-12 gap-2 p-3 text-xs font-body border-b border-border/50 last:border-b-0 ${
                                  index % 2 === 0 ? 'bg-card' : 'bg-parchment-dark/30'
                                }`}>
                                <div className="col-span-4 font-mono font-semibold">{table.name}</div>
                                <div className="col-span-4 font-mono">{table.rows}</div>
                                <div className="col-span-4 font-mono text-muted-foreground">{table.updated}</div>
                            </div>
                        ))}
                    </WireBox>
                </WireBox>

                <WireBox dashed={false} label="DATA QUALITY" accent="gold">
                    <div className="space-y-2">
                        {[
                          { metric: "Schema Conformance", score: "100%", status: "PASS", color: "text-olive" },
                          { metric: "Null Rate (critical fields)", score: "0.0009%", status: "PASS", color: "text-olive" },
                          { metric: "Referential Integrity", score: "99.98%", status: "PASS", color: "text-olive" },
                          { metric: "Offence Category Mapping", score: "97.2%", status: "WARN", color: "text-gold" },
                          { metric: "Records Skipped", score: "12 of 1,247,905", status: "INFO", color: "text-muted-foreground" },
                        ].map((item) => (
                          <div key={item.metric} className="flex items-center justify-between text-xs font-body py-2 border-b border-border/30 last:border-b-0">
                              <span>{item.metric}</span>
                              <div className="flex items-center gap-3">
                                <span className="font-mono">{item.score}</span>
                                <span className={`font-semibold ${item.color} w-10 text-right`}>{item.status}</span>
                              </div>
                          </div>
                        ))}
                    </div>
                </WireBox>

                <div className="flex justify-center pt-2">
                    <WireButton onClick={() => navigate("/admin-dashboard")}>Back to Admin Dashboard</WireButton>
                </div>
            </div>
        </div>
      );
    }

    return (
        <PageLayout code="P-11" title="Dataset Information" subtitle="Sources, temporal and geographic coverage, known limitations, and ethical considerations" maxWidth="max-w-4xl">
            <SectionNav sections={[
                { id: "di-overview", label: "Overview" },
                { id: "di-sources", label: "Data Sources" },
                { id: "di-temporal", label: "Temporal Coverage" },
                { id: "di-geographic", label: "Geographic Coverage" },
                { id: "di-limitations", label: "Limitations" },
                { id: "di-ethics", label: "Ethical Use" },
            ]} />

            <Link
                to="/user-manual#um-dataset"
              className="inline-flex items-center gap-1.5 text-xs font-body text-olive hover:text-olive-light hover:bg-olive/10 transition-all duration-200 underline underline-offset-2 rounded-sm px-1 -mx-1 py-0.5"
            >
                <BookOpen className="w-3.5 h-3.5" />
              View in User Manual
            </Link>

            <div id="di-overview" className="scroll-mt-4">
            <WireBox dashed={false} label="OVERVIEW">
              <div className="space-y-3 text-sm font-body text-muted-foreground leading-relaxed">
                <p>This page describes the historical datasets used in the TimeVault system. It explains the sources of the data, the time period covered, geographic scope, and known limitations.</p>
                <p>The goal of this system is to help users explore patterns in Canadian Expeditionary Force (CEF) service records and WWI courts martial records using aggregated data.</p>
                <p>All analysis is conducted at the group level, meaning the system focuses on patterns across units, ranks, or other categories rather than individual soldiers.</p>
              </div>
            </WireBox>
            </div>

            <div id="di-sources" className="scroll-mt-4">
            <WireBox dashed={false} label="DATA SOURCES">
              <p className="text-sm font-body text-muted-foreground mb-4">The system combines information from two main historical datasets.</p>

              <div className="space-y-6">
                <div className="border border-border rounded-sm p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-olive mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-serif font-semibold text-sm">CEF Service Metadata</p>
                      <p className="text-xs text-muted-foreground font-body">Canadian Expeditionary Force Personnel Files</p>
                      
                    </div>
                  </div>
                  <div className="text-sm font-body text-muted-foreground space-y-2 leading-relaxed">
                    <p>These records contain information about soldiers who served in the Canadian Expeditionary Force during the First World War.</p>
                    <p>Typical information extracted from these files includes:</p>
                    <ul className="list-disc list-inside space-y-1 pl-2 text-xs">
                      <li>Enlistment year and enlistment location</li>
                      <li>Rank at time of service</li>
                      <li>Place of birth</li>
                      <li>Occupation before enlistment</li>
                      <li>Marital status</li>
                      <li>Unit assignment</li>
                    </ul>
                    <p>These records provide important background information about the soldiers who served during the war.</p>
                    <p>In this system, these attributes are used to study how demographic and service characteristics relate to disciplinary records.</p>
                  </div>
                </div>

                <div className="border border-border rounded-sm p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-olive mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-serif font-semibold text-sm">Courts Martial Records</p>
                      <p className="text-xs text-muted-foreground font-body">WWI Courts Martial Records</p>
                      <p className="text-xs text-muted-foreground font-body italic">Statistics Canada</p>
                    </div>
                  </div>
                  <div className="text-sm font-body text-muted-foreground space-y-2 leading-relaxed">
                    <p>These records document military disciplinary proceedings conducted during the war.</p>
                    <p>Courts martial were used to address violations of military regulations and maintain discipline within the armed forces.</p>
                    <p>Typical information contained in these records includes:</p>
                    <ul className="list-disc list-inside space-y-1 pl-2 text-xs">
                      <li>Offence type</li>
                      <li>Date of disciplinary proceeding</li>
                      <li>Rank of the accused soldier</li>
                      <li>Military unit involved</li>
                      <li>Location of the proceeding</li>
                    </ul>
                    <p>In this system, courts martial records are used to analyze patterns in disciplinary actions during the war.</p>
                  </div>
                </div>
              </div>
            </WireBox>
            </div>

            <div id="di-temporal" className="scroll-mt-4">
            <WireBox dashed={false} label="TEMPORAL COVERAGE">
              <div className="flex items-start gap-3 mb-4">
                <Calendar className="w-5 h-5 text-olive mt-0.5 flex-shrink-0" />
                <p className="text-sm font-body text-muted-foreground">The datasets focus on the period of the First World War (1914-1918). For analysis purposes, the system divides the war into three phases:</p>
              </div>
              <div className="space-y-4">
                {[
                    {
                        phase: "Early War (1914-1915)",
                        lines: [
                            "The early phase of the war saw the rapid mobilization of Canadian forces and the deployment of the first CEF units to Europe.",
                            "Disciplinary records from this period reflect the initial adjustment to wartime conditions.",
                        ],
                    },
                    {
                        phase: "Mid War (1916-1917)",
                        lines: [
                            "This period includes major battles such as the Somme and Vimy Ridge.",
                            "The size of the Canadian Expeditionary Force increased significantly during this phase, which may influence patterns in disciplinary activity.",
                        ],
                    },
                    {
                        phase: "Late War (1918)",
                        lines: [
                            "The final year of the war includes the Allied offensives that eventually led to the end of the conflict.",
                            "Disciplinary patterns during this phase may differ due to changing military conditions and operational pressures.",
                        ],
                    },
                ].map((p) => (
                    <div key={p.phase} className="border-l-2 border-olive/30 pl-4 space-y-1">
                      <p className="font-serif font-semibold text-sm">{p.phase}</p>
                      {p.lines.map((l, i) => (
                        <p key={i} className="text-xs text-muted-foreground font-body leading-relaxed">{l}</p>
                      ))}
                    </div>
                ))}
              </div>
            </WireBox>
            </div>

            <div id="di-geographic" className="scroll-mt-4">
            <WireBox dashed={false} label="GEOGRAPHIC COVERAGE">
              <div className="flex items-start gap-3 mb-4">
                <MapPin className="w-5 h-5 text-olive mt-0.5 flex-shrink-0" />
                <p className="text-sm font-body text-muted-foreground">The records in this system include data from several geographic contexts associated with Canadian military service.</p>
              </div>
              <div className="space-y-4">
                {[
                  {
                    area: "Western Front (Primary Coverage)",
                    desc: "Most courts martial records relate to Canadian units serving on the Western Front in France and Belgium, where the majority of Canadian forces were deployed.",
                  },
                  {
                    area: "Home Front Canada (Partial Coverage)",
                    desc: "Some records relate to disciplinary actions occurring within Canada during training, recruitment, or administrative service. Coverage for these records is partial.",
                  },
                  {
                    area: "Other Theatres (Limited Coverage)",
                    desc: "A smaller number of records may relate to other operational areas where Canadian forces served. However, these records are less common and are not the primary focus of the dataset.",
                  },
                ].map((g) => (
                  <div key={g.area} className="border-l-2 border-olive/30 pl-4 space-y-1">
                    <p className="font-serif font-semibold text-sm">{g.area}</p>
                    <p className="text-xs text-muted-foreground font-body leading-relaxed">{g.desc}</p>
                  </div>
                ))}
              </div>
            </WireBox>
            </div>

            <div id="di-limitations" className="scroll-mt-4">
            <WireBox dashed={false} className="border-rust/30 bg-rust/5" label="KNOWN LIMITATIONS">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-rust mt-0.5 flex-shrink-0" />
                <p className="text-sm font-body text-muted-foreground">Historical archival datasets often contain gaps or inconsistencies. Users should consider the following limitations when interpreting results.</p>
              </div>
              <div className="space-y-4">
                {[
                    {
                        title: "Incomplete Records",
                        desc: "Some Canadian military records may be incomplete due to archival loss, missing documents, or gaps in the surviving records. As a result, the dataset may not represent all disciplinary events that occurred during the war.",
                    },
                    {
                        title: "Variation in Offence Definitions",
                        desc: "Offence categories may vary across different types of historical records. Similar disciplinary actions might be recorded under different offence descriptions depending on the context or administrative practices of the time.",
                    },
                    {
                        title: "Digitisation and Transcription Uncertainty",
                        desc: "Many archival records have been digitized from handwritten documents. This process can introduce transcription uncertainty, particularly when interpreting historical handwriting.",
                    },
                    {
                        title: "Historical Context",
                        desc: "Courts martial records reflect formal disciplinary proceedings, not all forms of misconduct or disciplinary action. Therefore, the dataset represents recorded military discipline, rather than the full range of soldier experiences during the war.",
                    },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rust mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-serif font-medium text-sm">{item.title}</p>
                      <p className="text-xs text-muted-foreground font-body leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </WireBox>
            </div>

            <div id="di-ethics" className="scroll-mt-4">
            <WireBox dashed={false} label="ETHICAL USE OF HISTORICAL DATA" accent="olive">
              <div className="flex items-start gap-3 mb-3">
                <Shield className="w-5 h-5 text-olive mt-0.5 flex-shrink-0" />
                <p className="text-sm font-body text-muted-foreground">This system is designed to support historical research and education. To ensure responsible interpretation:</p>
              </div>
              <ul className="space-y-2 text-xs text-muted-foreground font-body pl-8">
                <li className="flex items-start gap-2">
                  <span className="text-olive font-bold mt-px">•</span>
                  <span>All analysis is conducted using aggregated data</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-olive font-bold mt-px">•</span>
                  <span>Individual soldiers are not identified or evaluated</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-olive font-bold mt-px">•</span>
                  <span>Results should be interpreted within the broader historical context of wartime military discipline</span>
                </li>
              </ul>
            </WireBox>
            </div>
          <HelpFloatMenu manualSectionId="um-dataset" />
        </PageLayout>
    );
};

export default Metadata;
