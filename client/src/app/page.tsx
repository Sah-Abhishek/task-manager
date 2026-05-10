"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  ArrowUpRight,
  CircleDot,
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import type { DashboardData, Task, TaskPriority, TaskStatus } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/Avatar";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: TaskStatus }) {
  if (status === "DONE") return <Badge variant="success">Done</Badge>;
  if (status === "IN_PROGRESS") return <Badge variant="info">In progress</Badge>;
  return <Badge variant="muted">To do</Badge>;
}

function PriorityDot({ priority }: { priority: TaskPriority }) {
  const cls =
    priority === "HIGH"
      ? "text-destructive"
      : priority === "MEDIUM"
        ? "text-warning"
        : "text-muted-foreground";
  return <CircleDot className={cn("h-3 w-3", cls)} aria-label={priority} />;
}

type StatTone = "neutral" | "info" | "success" | "warning" | "destructive" | "brand";

const STAT_TONE: Record<StatTone, string> = {
  neutral: "from-foreground/5 to-foreground/0",
  info: "from-info/10 to-info/0",
  success: "from-success/10 to-success/0",
  warning: "from-warning/15 to-warning/0",
  destructive: "from-destructive/10 to-destructive/0",
  brand: "from-brand/10 to-brand/0",
};

const STAT_ICON_BG: Record<StatTone, string> = {
  neutral: "bg-foreground/10 text-foreground",
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/15 text-destructive",
  brand: "bg-brand/15 text-brand",
};

function Stat({
  icon: Icon,
  label,
  value,
  tone = "neutral",
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone?: StatTone;
  hint?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-border bg-card p-4 shadow-soft")}>
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br",
          STAT_TONE[tone],
        )}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
          <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
          {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
        </div>
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", STAT_ICON_BG[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

function Donut({
  todo,
  inProgress,
  done,
  size = 132,
  thickness = 14,
}: {
  todo: number;
  inProgress: number;
  done: number;
  size?: number;
  thickness?: number;
}) {
  const total = Math.max(todo + inProgress + done, 1);
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  const segments = [
    { value: done, color: "hsl(var(--success))" },
    { value: inProgress, color: "hsl(var(--info))" },
    { value: todo, color: "hsl(var(--muted-foreground) / 0.35)" },
  ];
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="hsl(var(--border))"
          strokeWidth={thickness}
          fill="none"
          opacity={0.4}
        />
        {segments.map((s, i) => {
          const len = (s.value / total) * circ;
          const dash = `${len} ${circ - len}`;
          const dashoffset = -offset;
          offset += len;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={s.color}
              strokeWidth={thickness}
              fill="none"
              strokeDasharray={dash}
              strokeDashoffset={dashoffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-semibold tabular-nums">{done + inProgress + todo}</div>
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Tasks</div>
      </div>
    </div>
  );
}

function TaskRow({ task, highlight }: { task: Task; highlight?: "overdue" | "default" }) {
  const overdue = highlight === "overdue";
  return (
    <Link
      href={`/projects/${task.projectId}`}
      className={cn(
        "group flex items-center gap-3 rounded-md border border-transparent px-3 py-2.5 text-sm transition-colors hover:border-border hover:bg-accent/60",
        overdue && "border-destructive/20 bg-destructive/[0.04]",
      )}
    >
      <PriorityDot priority={task.priority} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{task.title}</div>
        <div className="truncate text-xs text-muted-foreground">{task.project?.name}</div>
      </div>
      {task.assignee && (
        <Avatar name={task.assignee.name} email={task.assignee.email} size={22} />
      )}
      {task.dueDate && (
        <div className={cn("text-xs tabular-nums", overdue ? "text-destructive font-medium" : "text-muted-foreground")}>
          {new Date(task.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
        </div>
      )}
      <StatusBadge status={task.status} />
      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/0 transition-opacity group-hover:text-muted-foreground group-hover:opacity-100" />
    </Link>
  );
}

function DashboardInner() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<DashboardData>("/api/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const { stats } = data;
  const totalTasks = stats.todo + stats.inProgress + stats.done;
  const pctDone = totalTasks > 0 ? Math.round((stats.done / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat icon={FolderKanban} label="Projects" value={stats.projects} tone="brand" />
        <Stat icon={ListTodo} label="To do" value={stats.todo} tone="neutral" />
        <Stat icon={Clock} label="In progress" value={stats.inProgress} tone="info" />
        <Stat icon={CheckCircle2} label="Done" value={stats.done} tone="success" hint={`${pctDone}% complete`} />
        <Stat
          icon={AlertTriangle}
          label="Overdue"
          value={stats.overdueCount}
          tone={stats.overdueCount > 0 ? "destructive" : "neutral"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>My open tasks</CardTitle>
              <p className="text-sm text-muted-foreground">Assigned to you across all projects.</p>
            </div>
            <Badge variant="outline">{data.myTasks.length}</Badge>
          </CardHeader>
          <CardContent className="space-y-1">
            {data.myTasks.length === 0 && (
              <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Nothing assigned to you. Take a deep breath. ☕
              </div>
            )}
            {data.myTasks.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status breakdown</CardTitle>
            <p className="text-sm text-muted-foreground">Across projects you're in.</p>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-5 pb-6">
            <Donut todo={stats.todo} inProgress={stats.inProgress} done={stats.done} />
            <div className="w-full space-y-2">
              {[
                { label: "Done", val: stats.done, color: "bg-success" },
                { label: "In progress", val: stats.inProgress, color: "bg-info" },
                { label: "To do", val: stats.todo, color: "bg-muted-foreground/40" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2 w-2 rounded-full", row.color)} />
                    <span className="text-muted-foreground">{row.label}</span>
                  </div>
                  <span className="tabular-nums font-medium">{row.val}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Overdue</CardTitle>
            <p className="text-sm text-muted-foreground">Tasks past their due date that aren't done yet.</p>
          </div>
          {data.overdue.length > 0 && (
            <Badge variant="destructive">{data.overdue.length}</Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-1">
          {data.overdue.length === 0 ? (
            <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nothing overdue. Smooth sailing.
            </div>
          ) : (
            data.overdue.map((t) => <TaskRow key={t.id} task={t} highlight="overdue" />)
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <p className="text-sm text-muted-foreground">Last updated tasks across your projects.</p>
        </CardHeader>
        <CardContent className="space-y-1">
          {data.recent.length === 0 ? (
            <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No activity yet.
            </div>
          ) : (
            data.recent.map((t) => <TaskRow key={t.id} task={t} />)
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <AppShell
        title="Dashboard"
        description="An overview of your team's work."
        breadcrumbs={[{ label: "Dashboard" }]}
      >
        <DashboardInner />
      </AppShell>
    </ProtectedRoute>
  );
}
