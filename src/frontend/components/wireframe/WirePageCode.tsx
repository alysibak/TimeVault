interface WirePageCodeProps {
   code: string;
}

export const WirePageCode = ({ code }: WirePageCodeProps) => (
   <div className="fixed top-2 right-2 z-50 px-2 py-1 bg-card border border-border rounded-sm text-[10px] font-body text-muted-foreground/60">
      {code}
   </div>
);
