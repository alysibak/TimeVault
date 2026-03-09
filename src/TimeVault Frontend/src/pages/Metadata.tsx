import { Calendar, MapPin, AlertTriangle, Shield, FileText, Users } from "lucide-react";
import { WireBox } from "@/components/wireframe";
import { PageLayout } from "@/components/PageLayout";
import { SectionNav } from "@/components/SectionNav";

const Metadata = () => {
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
                <p className="text-sm font-body text-muted-foreground">The datasets focus on the period of the First World War (1914–1918). For analysis purposes, the system divides the war into three phases:</p>
              </div>
              <div className="space-y-4">
                {[
                    {
                        phase: "Early War (1914–1915)",
                        lines: [
                            "The early phase of the war saw the rapid mobilization of Canadian forces and the deployment of the first CEF units to Europe.",
                            "Disciplinary records from this period reflect the initial adjustment to wartime conditions.",
                        ],
                    },
                    {
                        phase: "Mid War (1916–1917)",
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
        </PageLayout>
    );
};

export default Metadata;
