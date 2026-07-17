"use client";

import React, { useMemo } from "react";
import Link from "next/link";

export interface TreeNodeData {
  id: string;
  first_name: string;
  full_name: string | null;
  title: string | null;
  person_type: "ROOT" | "PERSON";
  parent_id: string | null;
  gender: "male" | "female" | null;
  profile_photo: string | null;
}

interface Node extends TreeNodeData {
  children: Node[];
}

function buildForest(rows: TreeNodeData[]): Node[] {
  const map = new Map<string, Node>();
  rows.forEach((r) => map.set(r.id, { ...r, children: [] }));
  const roots: Node[] = [];
  map.forEach((node) => {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const byName = (a: Node, b: Node) => a.first_name.localeCompare(b.first_name);
  const sortRec = (n: Node) => {
    n.children.sort(byName);
    n.children.forEach(sortRec);
  };
  roots.sort(byName);
  roots.forEach(sortRec);
  return roots;
}

const LINE = "bg-gray-300 dark:bg-gray-700";

function ringColor(node: Node): string {
  if (node.person_type === "ROOT") return "border-success-500";
  if (node.gender === "female") return "border-pink-500";
  if (node.gender === "male") return "border-brand-500";
  return "border-gray-400 dark:border-gray-600";
}

function NodeCard({ node }: { node: Node }) {
  const name = node.full_name ?? node.first_name;
  const ring = ringColor(node);
  return (
    <Link
      href={`/persons/${node.id}`}
      title={name}
      className="group flex w-36 flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-brand-50 dark:hover:bg-white/[0.06]"
    >
      {node.profile_photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={node.profile_photo}
          alt={node.first_name}
          className={`h-16 w-16 rounded-full border-[3px] object-cover shadow-[0_0_0_3px_#fff] transition group-hover:scale-105 dark:shadow-[0_0_0_3px_#111827] ${ring}`}
        />
      ) : (
        <span
          className={`flex h-16 w-16 items-center justify-center rounded-full border-[3px] bg-gray-200 text-xl font-bold text-gray-600 shadow-[0_0_0_3px_#fff] transition group-hover:scale-105 dark:bg-gray-700 dark:text-gray-200 dark:shadow-[0_0_0_3px_#111827] ${ring}`}
        >
          {node.first_name[0]?.toUpperCase()}
        </span>
      )}
      <span className="text-center text-[13px] font-semibold leading-tight text-gray-800 group-hover:text-brand-600 dark:text-white/90">
        {name}
      </span>
      {node.title && (
        <span className="text-center text-[11px] leading-tight text-gray-500 dark:text-gray-400">
          {node.title}
        </span>
      )}
    </Link>
  );
}

function Subtree({ node }: { node: Node }) {
  const kids = node.children;
  const hasKids = kids.length > 0;

  return (
    <div className="inline-flex flex-col items-center">
      <NodeCard node={node} />

      {hasKids && (
        <div className="flex flex-col items-center">
          {/* vertical drop from parent */}
          <div className={`h-5 w-px ${LINE}`} />

          {/* children row */}
          <div className="flex">
            {kids.map((child, i) => {
              const isFirst = i === 0;
              const isLast = i === kids.length - 1;
              const only = kids.length === 1;
              return (
                <div
                  key={child.id}
                  className="relative flex flex-col items-center px-3 pt-5"
                >
                  {/* horizontal bus segment */}
                  {!only && (
                    <span
                      className={`absolute top-0 h-px ${LINE} ${
                        isFirst
                          ? "left-1/2 right-0"
                          : isLast
                          ? "left-0 right-1/2"
                          : "left-0 right-0"
                      }`}
                    />
                  )}
                  {/* vertical line up to the bus */}
                  <span className={`absolute top-0 h-5 w-px ${LINE}`} />
                  <Subtree node={child} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TreeView({ rows }: { rows: TreeNodeData[] }) {
  const forest = useMemo(() => buildForest(rows), [rows]);

  if (rows.length === 0) {
    return (
      <p className="text-sm text-gray-400">
        No persons yet. Add a ROOT person to start the tree.
      </p>
    );
  }

  return (
    <div className="space-y-12">
      {forest.map((root) => (
        <div key={root.id} className="overflow-x-auto pb-4">
          <div className="flex min-w-max justify-center px-4">
            <Subtree node={root} />
          </div>
        </div>
      ))}
    </div>
  );
}
