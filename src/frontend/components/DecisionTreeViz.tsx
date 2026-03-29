import { cn } from "@/lib/utils";
import { useRef, useEffect, createContext, useContext } from "react";

/** Context set by ExpandableViz so children know when fullscreen */
export const ExpandedContext = createContext(false);

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
export interface TreeNode {
  question?: string;
  rate: number;
  samples: number;
  yes?: TreeNode;
  no?: TreeNode;
}

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                     */
/* ------------------------------------------------------------------ */
const LINE = "bg-border dark:bg-muted-foreground/30";

function rateColor(rate: number) {
  if (rate >= 3) return "text-rust font-bold";
  if (rate >= 1.5) return "text-gold font-bold";
  return "text-olive font-semibold";
}

function leafStyle(rate: number) {
  if (rate >= 3) return "border-rust/40 bg-rust/10 dark:bg-rust/15";
  if (rate >= 1.5) return "border-gold/40 bg-gold/10 dark:bg-gold/15";
  return "border-border bg-card";
}

/* ------------------------------------------------------------------ */
/*  Auto-fit wrapper - scales tree to fit container without scrolling  */
/* ------------------------------------------------------------------ */
function FitContainer({ children }: { children: React.ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    function recalc() {
      // Reset transform so we measure the tree's natural size
      inner!.style.transform = "none";

      const containerW = outer!.clientWidth;
      const naturalW = inner!.scrollWidth;
      const naturalH = inner!.scrollHeight;
      if (naturalW <= 0 || containerW <= 0) return;

      // Use available viewport height (minus header/controls)
      const availableH = window.innerHeight - 120;
      const scaleByW = containerW / naturalW;
      const scaleByH = availableH > 0 ? availableH / naturalH : 1;
      // Fit both dimensions; floor at 0.45 so text stays readable
      const s = Math.max(Math.min(scaleByW, scaleByH, 1), 0.45);
      inner!.style.transform = `scale(${s})`;
      inner!.style.transformOrigin = "top left";

      // CSS transform doesn't change layout size, so collapse the
      // outer container to the *scaled* height to avoid a big gap
      outer!.style.height = `${Math.ceil(naturalH * s) + 16}px`;
    }

    const timer = setTimeout(recalc, 80);
    const ro = new ResizeObserver(recalc);
    ro.observe(outer);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [children]);

  return (
    <div ref={outerRef} className="w-full overflow-hidden py-4">
      <div ref={innerRef} className="inline-flex">
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  VERTICAL TREE  (top -> bottom, inspired by example 2)              */
/* ------------------------------------------------------------------ */
function VNode({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const isLeaf = !node.question;

  return (
    <div className="flex flex-col items-center">
      {/* ── node box ── */}
      <div
        className={cn(
          "rounded-xl px-4 py-3 text-center shadow-md border transition-colors",
          "min-w-[130px] max-w-[200px]",
          depth === 0
            ? "bg-gold/90 dark:bg-gold/80 border-gold text-foreground"
            : isLeaf
              ? cn("text-foreground", leafStyle(node.rate))
              : "bg-olive text-parchment border-olive dark:bg-olive/90",
        )}
      >
        {node.question ? (
          <p className="text-[11px] font-semibold leading-snug">
            {node.question}
          </p>
        ) : (
          <>
            <p className={cn("text-sm font-mono", rateColor(node.rate))}>
              {node.rate}%
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
              {node.samples.toLocaleString()} soldiers
            </p>
          </>
        )}
      </div>

      {/* ── children ── */}
      {!isLeaf && node.yes && node.no && (
        <>
          {/* vertical stem from parent */}
          <div className={cn("w-px h-5", LINE)} />

          <div className="flex">
            {/* --- YES branch (left) --- */}
            <div className="flex flex-col items-center relative px-3 pt-0">
              {/* horizontal bar: right half */}
              <div
                className={cn("absolute top-0 left-1/2 right-0 h-px", LINE)}
              />
              {/* vertical drop + label */}
              <div className="flex flex-col items-center">
                <div className={cn("w-px h-3", LINE)} />
                <div className="w-7 h-7 rounded-full bg-card border-2 border-olive dark:border-olive-light flex items-center justify-center shadow-sm z-10">
                  <span className="text-[9px] font-bold text-olive dark:text-olive-light">
                    Yes
                  </span>
                </div>
                <div className={cn("w-px h-3", LINE)} />
              </div>
              <VNode node={node.yes} depth={depth + 1} />
            </div>

            {/* --- NO branch (right) --- */}
            <div className="flex flex-col items-center relative px-3 pt-0">
              {/* horizontal bar: left half */}
              <div
                className={cn("absolute top-0 left-0 right-1/2 h-px", LINE)}
              />
              {/* vertical drop + label */}
              <div className="flex flex-col items-center">
                <div className={cn("w-px h-3", LINE)} />
                <div className="w-7 h-7 rounded-full bg-card border-2 border-rust flex items-center justify-center shadow-sm z-10">
                  <span className="text-[9px] font-bold text-rust">No</span>
                </div>
                <div className={cn("w-px h-3", LINE)} />
              </div>
              <VNode node={node.no} depth={depth + 1} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function VerticalTree({ root }: { root: TreeNode }) {
  return (
    <div className="overflow-auto py-6 px-2">
      <div className="inline-flex justify-center min-w-full">
        <VNode node={root} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  HORIZONTAL TREE  (left -> right, inspired by horizontal example)   */
/* ------------------------------------------------------------------ */
function HNode({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const isLeaf = !node.question;

  /* depth-based accent for decision circles */
  const ringColors = [
    "border-gold bg-gold/10 dark:bg-gold/15",
    "border-olive bg-olive/10 dark:bg-olive/15",
    "border-teal bg-teal/10 dark:bg-teal/15",
    "border-copper bg-copper/10 dark:bg-copper/15",
    "border-sage bg-sage/10 dark:bg-sage/15",
    "border-slate-blue bg-slate-blue/10 dark:bg-slate-blue/15",
  ];
  const ring = ringColors[depth % ringColors.length];

  return (
    <div className="flex items-center">
      {/* ── node ── */}
      {isLeaf ? (
        /* leaf: rounded rectangle */
        <div
          className={cn(
            "rounded-lg border px-4 py-2.5 shadow-sm text-center min-w-[120px] max-w-[180px] flex-shrink-0",
            leafStyle(node.rate),
          )}
        >
          <p className={cn("text-sm font-mono", rateColor(node.rate))}>
            {node.rate}%
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
            {node.samples.toLocaleString()} soldiers
          </p>
        </div>
      ) : (
        /* decision: circle */
        <div
          className={cn(
            "rounded-full border-2 flex items-center justify-center text-center shadow-md flex-shrink-0",
            depth === 0 ? "w-[7.5rem] h-[7.5rem]" : "w-24 h-24",
            ring,
          )}
        >
          <div className="px-2">
            <p className="text-[10px] font-semibold leading-tight text-foreground">
              {node.question}
            </p>
            <p
              className={cn(
                "text-[10px] font-mono mt-0.5",
                rateColor(node.rate),
              )}
            >
              {node.rate}%
            </p>
          </div>
        </div>
      )}

      {/* ── children ── */}
      {!isLeaf && node.yes && node.no && (
        <>
          {/* horizontal stem from parent circle edge */}
          <div className={cn("h-px w-5 flex-shrink-0", LINE)} />

          {/* vertical bracket + branches - border-l acts as the T-bar */}
          <div className="flex flex-col border-l-2 border-border dark:border-muted-foreground/30">
            {/* YES branch (top) */}
            <div className="flex items-center">
              <div className={cn("h-px w-3 flex-shrink-0", LINE)} />
              <div className="w-7 h-7 my-2 rounded-full bg-card border-2 border-olive dark:border-olive-light flex items-center justify-center shadow-sm flex-shrink-0">
                <span className="text-[9px] font-bold text-olive dark:text-olive-light">
                  Y
                </span>
              </div>
              <div className={cn("h-px w-3 flex-shrink-0", LINE)} />
              <HNode node={node.yes} depth={depth + 1} />
            </div>

            {/* NO branch (bottom) */}
            <div className="flex items-center">
              <div className={cn("h-px w-3 flex-shrink-0", LINE)} />
              <div className="w-7 h-7 my-2 rounded-full bg-card border-2 border-rust flex items-center justify-center shadow-sm flex-shrink-0">
                <span className="text-[9px] font-bold text-rust">N</span>
              </div>
              <div className={cn("h-px w-3 flex-shrink-0", LINE)} />
              <HNode node={node.no} depth={depth + 1} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function HorizontalTree({ root }: { root: TreeNode }) {
  return (
    <div className="overflow-auto py-6 px-2">
      <div className="inline-flex min-w-full">
        <HNode node={root} />
      </div>
    </div>
  );
}
