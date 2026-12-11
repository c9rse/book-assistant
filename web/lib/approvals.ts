export const NEEDS_APPROVAL = ["delete_book"] as const;

export function requiresApproval(toolName: string): boolean {
  return (NEEDS_APPROVAL as readonly string[]).includes(toolName);
}
