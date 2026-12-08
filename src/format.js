import { MS_PER_HOUR } from "./policy.js";

export function elapsedHours(createdAt, nowText) {
  const created = new Date(createdAt);
  const now = new Date(nowText);

  if (Number.isNaN(created.getTime()) || Number.isNaN(now.getTime())) {
    return Number.NaN;
  }

  return (now.getTime() - created.getTime()) / MS_PER_HOUR;
}

export function hoursSince(createdAt, nowText) {
  return Math.max(0, Math.floor(elapsedHours(createdAt, nowText)));
}

export function formatAge(hours) {
  return `${hours}h`;
}