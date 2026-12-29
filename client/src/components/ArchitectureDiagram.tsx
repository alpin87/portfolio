import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import type {
  Diagram,
  DiagramEdge,
  DiagramNode,
  DiagramOwner,
} from "@/lib/diagrams";
import { keepDots } from "@/lib/data";
import { cn } from "@/lib/utils";

const LABEL = 68;
const LANE = 158;
const CARD = 122;
const GAP = 26;
/** 이보다 좁으면 가로 그림 대신 단계별 목록으로, 넓으면 질문 칸을 오른쪽에 둔다. */
const WIDE = 720;
const SIDE = 1000;

const OWNER_LABEL: Record<DiagramOwner, string> = {
  me: "직접 맡음",
  with: "동료와 함께",
  other: "외부 · 다른 담당",
};
const OWNER_CLASS: Record<DiagramOwner, string> = {
  me: "border-diagram-own bg-diagram-own-soft border-2",
  with: "border-diagram-own border-2 border-dashed bg-card",
  other: "border-border bg-card",
};

function QTags({ q }: { q?: number[] }) {
  if (!q?.length) return null;
  return (
    <span className="flex shrink-0 flex-wrap gap-1">
      {q.map(n => (
        <span
          key={n}
          className="bg-diagram-ask text-diagram-ask-foreground rounded-full px-1.5 font-mono text-[11px] leading-[18px] font-semibold"
        >
          Q{n}
        </span>
      ))}
    </span>
  );
}

function NodeCard({
  node,
  className,
  style,
  lane,
}: {
  node: DiagramNode;
  className?: string;
  style?: CSSProperties;
  lane?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg p-2.5",
        OWNER_CLASS[node.by],
        node.by === "other" && "border",
        className
      )}
      style={style}
    >
      {lane && (
        <span className="text-muted-foreground text-xs">
          {lane}
          <span className={cn(node.by === "other" && "sr-only")}>
            {` · ${OWNER_LABEL[node.by]}`}
          </span>
        </span>
      )}
      <span className="text-[13px] leading-snug font-semibold">
        {node.title}
      </span>
      {node.note && (
        <span className="text-muted-foreground text-xs leading-snug">
          {node.note}
        </span>
      )}
      <span className="mt-auto">
        <QTags q={node.q} />
      </span>
    </div>
  );
}

/** 화살표가 지나는 점. 칸 너비만 알면 모든 자리가 정해진다. */
function pathOf(
  edge: DiagramEdge,
  a: DiagramNode,
  b: DiagramNode,
  col: number,
  laneHeight: number,
  cardHeight: number
) {
  const box = (n: DiagramNode) => {
    const cx = LABEL + col * (n.stage + 0.5);
    const cy = laneHeight * (n.lane + 0.5);
    const w = (col - GAP) / 2;
    return {
      cx,
      cy,
      left: cx - w,
      right: cx + w,
      top: cy - cardHeight / 2,
      bottom: cy + cardHeight / 2,
    };
  };
  const s = box(a);
  const t = box(b);
  const shift = edge.shift ?? 0;
  const down = b.lane > a.lane;

  if (edge.route === "over") {
    const y = s.top - 10;
    return [
      [s.cx + shift, s.top],
      [s.cx + shift, y],
      [t.cx - shift, y],
      [t.cx - shift, t.top],
    ];
  }
  if (a.lane === b.lane) {
    const ahead = b.stage > a.stage;
    return [
      [ahead ? s.right : s.left, s.cy + shift],
      [ahead ? t.left : t.right, t.cy + shift],
    ];
  }
  if (a.stage === b.stage)
    return [
      [s.cx + shift, down ? s.bottom : s.top],
      [t.cx + shift, down ? t.top : t.bottom],
    ];
  if (edge.route === "down-first") {
    return [
      [s.cx, down ? s.bottom : s.top],
      [s.cx, t.cy],
      [b.stage > a.stage ? t.left : t.right, t.cy],
    ];
  }
  return [
    [b.stage > a.stage ? s.right : s.left, s.cy],
    [t.cx + shift, s.cy],
    [t.cx + shift, down ? t.top : t.bottom],
  ];
}

export function Canvas({
  diagram,
  width,
  laneHeight = LANE,
  cardHeight = CARD,
}: {
  diagram: Diagram;
  width: number;
  laneHeight?: number;
  cardHeight?: number;
}) {
  const { stages, lanes, nodes, edges } = diagram;
  const col = (width - LABEL) / stages.length;
  const height = laneHeight * lanes.length;
  const find = (id: string) => nodes.find(n => n.id === id)!;
  const marker = `arrow-${diagram.id}`;

  return (
    <div aria-hidden>
      <ol className="flex gap-1.5 pb-2" style={{ paddingLeft: LABEL }}>
        {stages.map((stage, i) => (
          <li
            key={stage}
            className="bg-primary text-primary-foreground flex flex-1 items-center justify-center gap-1.5 rounded-md px-1 py-2 text-[13px] font-medium"
          >
            <span className="font-mono text-xs opacity-70">{i + 1}</span>
            {stage}
          </li>
        ))}
      </ol>
      <div className="relative" style={{ height }}>
        {lanes.map((lane, i) => (
          <div
            key={lane}
            className="bg-muted/50 absolute inset-x-0 flex items-center rounded-lg"
            style={{ top: laneHeight * i + 3, height: laneHeight - 6 }}
          >
            <span
              className="text-muted-foreground px-1 text-center text-xs font-medium"
              style={{ width: LABEL }}
            >
              {lane}
            </span>
          </div>
        ))}
        <svg
          className="text-foreground/60 absolute inset-0"
          width={width}
          height={height}
        >
          <defs>
            <marker
              id={marker}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0L8 4L0 8z" fill="currentColor" />
            </marker>
          </defs>
          {edges.map(edge => (
            <polyline
              key={`${edge.from}-${edge.to}`}
              points={pathOf(
                edge,
                find(edge.from),
                find(edge.to),
                col,
                laneHeight,
                cardHeight
              )
                .map(p => p.join(","))
                .join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray={edge.optional ? "4 3" : undefined}
              markerEnd={`url(#${marker})`}
              markerStart={edge.both ? `url(#${marker})` : undefined}
            />
          ))}
        </svg>
        {nodes.map(node => (
          <NodeCard
            key={node.id}
            node={node}
            className="absolute"
            style={{
              left: LABEL + col * node.stage + GAP / 2,
              top: laneHeight * node.lane + (laneHeight - cardHeight) / 2,
              width: col - GAP,
              height: cardHeight,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** 좁은 화면의 본문이자, 넓은 화면에서는 화면 읽기 프로그램이 읽는 글. */
function StageList({
  diagram,
  className,
}: {
  diagram: Diagram;
  className?: string;
}) {
  const { stages, lanes, nodes, edges } = diagram;
  const title = (id: string) => nodes.find(n => n.id === id)!.title;

  return (
    <ol className={className}>
      {stages.map((stage, i) => (
        <li key={stage}>
          {i > 0 && (
            <ArrowDown
              aria-hidden
              className="text-muted-foreground mx-auto my-2 size-4"
            />
          )}
          <p className="bg-primary text-primary-foreground mb-2 rounded-md px-3 py-2 text-sm font-medium">
            <span className="mr-2 font-mono text-xs opacity-70">{i + 1}</span>
            {stage}
          </p>
          <ul className="space-y-2">
            {nodes
              .filter(n => n.stage === i)
              .map(node => {
                const next = edges.filter(
                  e => e.from === node.id || (e.both && e.to === node.id)
                );
                return (
                  <li key={node.id} className="space-y-1">
                    <NodeCard node={node} lane={lanes[node.lane]} />
                    {next.map(e => (
                      <p
                        key={`${e.from}-${e.to}`}
                        className="text-muted-foreground flex items-start gap-1.5 pl-2.5 text-xs"
                      >
                        <ArrowRight
                          aria-hidden
                          className="mt-0.5 size-3 shrink-0"
                        />
                        <span>
                          <span className="sr-only">다음: </span>
                          {title(e.from === node.id ? e.to : e.from)}
                          {e.optional && " (필요할 때만)"}
                        </span>
                      </p>
                    ))}
                  </li>
                );
              })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export function Shared({ diagram }: { diagram: Diagram }) {
  return (
    <div className="bg-diagram-store-soft border-diagram-store/40 rounded-lg border p-3">
      <p className="text-diagram-store text-xs font-semibold">함께 쓰는 것</p>
      <ul
        className="mt-2 grid gap-2"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        }}
      >
        {diagram.shared.map(item => (
          <li
            key={item.title}
            className="bg-card border-diagram-store/40 flex flex-col gap-1 rounded-md border px-3 py-2"
          >
            <span className="text-[13px] leading-snug font-semibold">
              {item.title}
            </span>
            <span className="text-muted-foreground text-xs leading-snug">
              {item.note}
            </span>
            <span className="mt-auto">
              <QTags q={item.q} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Questions({
  diagram,
  columns,
}: {
  diagram: Diagram;
  columns: boolean;
}) {
  return (
    <div className="bg-diagram-ask-soft border-diagram-ask/40 h-full rounded-lg border p-4">
      <p className="text-diagram-ask-text text-xs font-semibold">
        설계하며 고민한 질문
      </p>
      <dl className={cn("mt-3 grid gap-x-6 gap-y-4", columns && "grid-cols-2")}>
        {diagram.questions.map((item, i) => (
          <div key={item.ask}>
            <dt className="flex items-start gap-2 text-[13px] leading-snug font-semibold">
              <QTags q={[i + 1]} />
              <span>{item.ask}</span>
            </dt>
            <dd className="text-muted-foreground mt-1.5 text-[13px] leading-relaxed">
              {item.answer}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ArchitectureDiagram({
  diagram: source,
}: {
  diagram: Diagram;
}) {
  const diagram = keepDots(source);
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const wide = width >= WIDE;
  const side = width >= SIDE;
  const owners = (["me", "with", "other"] as const).filter(by =>
    diagram.nodes.some(n => n.by === by)
  );

  return (
    <figure ref={ref} className="space-y-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <span className="text-muted-foreground text-sm">{diagram.summary}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          {owners.map(by => (
            <span key={by} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  "h-3.5 w-5 rounded-sm",
                  OWNER_CLASS[by],
                  by === "other" && "border"
                )}
              />
              {OWNER_LABEL[by]}
            </span>
          ))}
          {wide && diagram.edges.some(e => e.optional) && (
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="border-foreground/60 w-5 border-t-2 border-dashed"
              />
              필요할 때만
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <QTags q={[1]} /> 같은 번호의 질문이 걸린 곳
          </span>
        </span>
      </figcaption>

      <div
        className={cn("grid gap-4", side && "grid-cols-[minmax(0,1fr)_264px]")}
      >
        <div className="min-w-0 space-y-3">
          <StageList diagram={diagram} className={wide ? "sr-only" : ""} />
          {wide && (
            <Canvas diagram={diagram} width={side ? width - 264 - 16 : width} />
          )}
          <Shared diagram={diagram} />
        </div>
        <Questions diagram={diagram} columns={wide && !side} />
      </div>
    </figure>
  );
}
