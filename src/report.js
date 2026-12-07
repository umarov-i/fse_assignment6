import { formatAge, hoursSince } from "./format.js";
import { HIGH_PRIORITY_AGE_HOURS, MEDIUM_PRIORITY_AGE_HOURS, PRIORITY, PRIORITY_RANK, STATUS_LABELS, STATUS_RANK } from "./policy.js";
import { isOverdueFor } from "./week.js";

function isHighPriority(impact, age) {
  return impact === "high" || age >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(impact, age) {
  return impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS;
}

function statusLabel(status) {
  return STATUS_LABELS[status] ?? STATUS_LABELS.open;
}

function priorityFor(impact, age) {
  if (isHighPriority(impact, age)) {
    return PRIORITY.HIGH;
  }
  if (isMediumPriority(impact, age)) {
    return PRIORITY.MEDIUM;
  }
  return PRIORITY.LOW;
}

function toEntry(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }

  const priority = priorityFor(item.impact, age);
  return {
    id: item.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    age,
    status: item.status,
    title: item.title,
    overdue: isOverdueFor(item.createdAt, nowText, item.status),
  };
}

function countEntries(entries) {
  const byStatus = Object.fromEntries(
    Object.keys(STATUS_LABELS).map((status) => [status, 0]),
  );
  let overdue = 0;

  for (const entry of entries) {
    if (Object.hasOwn(byStatus, entry.status)) {
      byStatus[entry.status] += 1;
    }
    if (entry.overdue) {
      overdue += 1;
    }
  }

  return { total: entries.length, byStatus, overdue };
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function formatRow(entry) {
  return [
    entry.id,
    entry.priority,
    statusLabel(entry.status),
    formatAge(entry.age),
    entry.title,
  ].join(" | ");
}

function formatReport(counts, entries) {
  const statusLines = Object.entries(counts.byStatus).map(
    ([status, count]) => `${STATUS_LABELS[status]}: ${count}`,
  );

  return [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    ...statusLines,
    `Overdue: ${counts.overdue}`,
    "--",
    ...entries.map(formatRow),
  ]
    .join("\n")
    .trimEnd();
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const entries = requests.map((item) => toEntry(item, nowText));
  const counts = countEntries(entries);
  const sorted = [...entries].sort(compareEntries);

  return formatReport(counts, sorted);
}