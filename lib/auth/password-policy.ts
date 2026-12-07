/** Shared policy for admin + trader password changes (forced or voluntary). */

export type PasswordPolicyError =
  | "MISMATCH"
  | "WEAK"
  | "SAME_AS_CURRENT"
  | "SAME_AS_EMAIL"
  | "CURRENT_WRONG";

/** Strong enough for handed/temp passwords: length + letter + digit. */
export function isStrongPassword(password: string): boolean {
  if (password.length < 10) return false;
  if (!/[A-Za-z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}

export function checkNewPassword(
  newPassword: string,
  confirmPassword: string,
  currentPassword: string,
  email: string
): PasswordPolicyError | null {
  if (newPassword !== confirmPassword) return "MISMATCH";
  if (!isStrongPassword(newPassword)) return "WEAK";
  if (newPassword === currentPassword) return "SAME_AS_CURRENT";
  if (newPassword.toLowerCase() === email.trim().toLowerCase()) {
    return "SAME_AS_EMAIL";
  }
  return null;
}
