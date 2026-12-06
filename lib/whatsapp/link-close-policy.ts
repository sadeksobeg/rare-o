/**
 * Pure policy for Baileys connection.close during / after linking.
 * Kept free of sockets so unit checks can cover 515 vs ban-risk codes.
 */

export type LinkCloseAction =
  | "restart-once"
  | "hold-pairing-code"
  | "fail-link"
  | "auth-required"
  | "schedule-reconnect";

export type LinkCloseInput = {
  code: number | undefined;
  /** DisconnectReason.restartRequired — normally 515 */
  restartRequired: number;
  /** DisconnectReason.loggedOut — normally 401 */
  loggedOut: number;
  hasCreds: boolean;
  /** Remaining one-shot budget for post-scan restart (0 or 1). */
  restartBudgetRemaining: number;
  awaitingPairingEntry: boolean;
  linkingInProgress: boolean;
  hadSuccessfulOpen: boolean;
};

/**
 * After a successful QR/code scan WhatsApp often closes with 515
 * (restartRequired). One reconnect with the saved creds finishes the link.
 * 401/405/428/440 and other closes during linking must not thrash.
 */
export function decideLinkCloseAction(input: LinkCloseInput): LinkCloseAction {
  const {
    code,
    restartRequired,
    loggedOut,
    hasCreds,
    restartBudgetRemaining,
    awaitingPairingEntry,
    linkingInProgress,
    hadSuccessfulOpen,
  } = input;

  if (code === loggedOut) {
    return "auth-required";
  }

  if (
    code === restartRequired &&
    hasCreds &&
    restartBudgetRemaining > 0
  ) {
    return "restart-once";
  }

  // Pairing *code* still on screen — do not open a new registration socket.
  if (awaitingPairingEntry && code !== restartRequired) {
    return "hold-pairing-code";
  }

  if (linkingInProgress) {
    return "fail-link";
  }

  if (!hadSuccessfulOpen) {
    return "auth-required";
  }

  return "schedule-reconnect";
}
