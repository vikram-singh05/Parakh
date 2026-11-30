export const INSPECTION_ANGLES = ["overall", "macro", "reverse", "border", "label"] as const;

export type InspectionAngle = (typeof INSPECTION_ANGLES)[number];

export const REQUIRED_INSPECTION_ANGLES = ["overall", "macro", "reverse"] as const;

export const ANGLE_LABELS: Record<InspectionAngle, string> = {
  overall: "Overall",
  macro: "Macro",
  reverse: "Reverse",
  border: "Border",
  label: "Label",
};

export const ANGLE_GUIDANCE: Record<InspectionAngle, string> = {
  overall: "The whole piece on a plain surface, with a coin or a rule for proportion.",
  macro: "One close frame of the weave, glaze or surface grain, lit from the side.",
  reverse: "The back of the work, where float threads and finishing show.",
  border: "The edge, selvedge, rim or join, photographed along its length.",
  label: "Any label, stamp, mark or tag that came with the object.",
};

export function isInspectionAngle(value: unknown): value is InspectionAngle {
  return typeof value === "string" && (INSPECTION_ANGLES as readonly string[]).includes(value);
}

export const REQUIRED_ANGLES = REQUIRED_INSPECTION_ANGLES;

export function angleGuidance(angle: InspectionAngle): string {
  return ANGLE_GUIDANCE[angle];
}

export function angleLabel(angle: InspectionAngle): string {
  return ANGLE_LABELS[angle];
}

export function missingRequiredAngles(angles: readonly InspectionAngle[]): InspectionAngle[] {
  const present = new Set(angles);
  return REQUIRED_INSPECTION_ANGLES.filter((angle) => !present.has(angle));
}
