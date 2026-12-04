export type AdmissionStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "additional_docs_requested"
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "cancelled";

const TRANSITIONS: Record<AdmissionStatus, readonly AdmissionStatus[]> = {
  draft: ["submitted", "withdrawn"],
  submitted: ["under_review", "additional_docs_requested", "withdrawn"],
  under_review: ["additional_docs_requested", "accepted", "rejected"],
  additional_docs_requested: ["submitted", "under_review", "accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: ["withdrawn"],
  withdrawn: [],
  cancelled: [],
};

export function isAdmissionStatus(value: string): value is AdmissionStatus {
  return Object.prototype.hasOwnProperty.call(TRANSITIONS, value);
}

export function canDecideAdmission(role: unknown): boolean {
  return role === "director";
}

export function getAdmissionTransitions(
  status: AdmissionStatus,
  canDecide: boolean,
): AdmissionStatus[] {
  const transitions = TRANSITIONS[status];
  return canDecide
    ? [...transitions]
    : transitions.filter((next) => next !== "accepted" && next !== "rejected");
}

export function canTransitionAdmission(
  current: AdmissionStatus,
  next: AdmissionStatus,
  canDecide: boolean,
): boolean {
  return getAdmissionTransitions(current, canDecide).includes(next);
}
