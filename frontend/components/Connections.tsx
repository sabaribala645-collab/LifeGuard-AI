"use client";
import {useTranslate} from "./workspace-language";
import { useEffect, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Position,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { api } from "@/lib/api";
import { Empty, ErrorNote, Loading } from "./workspace-ui";
import { asMessage, fmt } from "./workspace-model";
type Graph = {
  nodes: { id: string; label: string; type: string }[];
  edges: { source: string; target: string; label: string }[];
};
export default function Connections() {
 const tx=useTranslate();
  const [graph, setGraph] = useState<Graph | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    api<Graph>("/graph")
      .then((g) => {
        if (alive) setGraph(g);
      })
      .catch((e) => {
        if (alive) setError(asMessage(e));
      });
    return () => {
      alive = false;
    };
  }, []);
  const types = Array.from(new Set(graph?.nodes.map((n) => n.type)));
  const rows: Record<string, number> = {};
  const nodes = (graph?.nodes || []).map((n) => {
    const row = rows[n.type] || 0;
    rows[n.type] = row + 1;
    return {
      id: n.id,
      data: { label: n.label },
      position: { x: types.indexOf(n.type) * 240, y: row * 85 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      style: {
        borderColor: "#86b8aa",
        borderRadius: 9,
        background: "#f6fbf8",
        color: "#163e36",
        fontSize: 12,
        width: 166,
      },
    };
  });
  return (
    <div className="lg-stack">
      <header className="lg-page-head">
        <div>
          <h1>{tx("Connections")}</h1>
          <p>
            Explore the relationships between assets, activities and
            responsibilities.
          </p>
        </div>
      </header>
      <section className="lg-card">
        {error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : !graph ? (
          <Loading />
        ) : nodes.length ? (
          <>
            <div className="lg-card-head">
              <h2>{tx("Dependency graph")}</h2>
              <small>
                {nodes.length} {tx("records ·")} {graph.edges.length} {tx("connections")}
              </small>
            </div>
            <div style={{ height: 510 }}>
              <ReactFlow
                nodes={nodes}
                edges={graph.edges.map((e, i) => ({
                  ...e,
                  id: String(i),
                  markerEnd: { type: MarkerType.ArrowClosed },
                }))}
                nodesDraggable={false}
                nodesConnectable={false}
                fitView
                minZoom={0.05}
              >
                <Background />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>
            <details className="lg-details">
              <summary>{tx("Connections list")}</summary>
              {graph.edges.map((e, i) => (
                <p key={i}>
                  {graph.nodes.find((n) => n.id === e.source)?.label} ·{" "}
                  {tx(fmt(e.label))} ·{" "}
                  {graph.nodes.find((n) => n.id === e.target)?.label}
                </p>
              ))}
            </details>
          </>
        ) : (
          <Empty title="No connected records" />
        )}
      </section>
    </div>
  );
}
