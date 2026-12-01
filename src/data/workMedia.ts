import type { WorkItem } from "./works";
import { PROJECT_IMAGES } from "./projectImages";

export function getWorkSlug(item: Pick<WorkItem, "id" | "title">): string {
  const clean = item.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${item.id}-${clean}`;
}

export function getWorkImage(item: WorkItem): string {
  return PROJECT_IMAGES[item.id] ?? PROJECT_IMAGES[1];
}

export function getWorkBrief(item: WorkItem) {
  const stackList = item.stack
    ? item.stack.split(",").map((s) => s.trim()).filter(Boolean)
    : ["Custom Engineering Stack"];

  return {
    overview: item.description,
    architectureNotes: [
      `Engineered under Kinbo's ${item.category.toLowerCase()} practice with deterministic, maintainable module boundaries.`,
      `Built using ${item.stack || "a tailored full-stack architecture"} focused on low latency, clear observability, and production reliability.`,
      "Delivered with clean source ownership, structured documentation, and reproducible deployment workflows."
    ],
    stackList
  };
}
