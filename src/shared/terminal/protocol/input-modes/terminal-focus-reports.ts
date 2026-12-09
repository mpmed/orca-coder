export const TERMINAL_FOCUS_IN_SEQUENCE = '\x1b[I'

export const TERMINAL_FOCUS_OUT_SEQUENCE = '\x1b[O'

export const FOCUS_REPORTING_ENABLE_SEQUENCE = '\x1b[?1004h'

export const FOCUS_REPORTING_DISABLE_SEQUENCE = '\x1b[?1004l'

/**
 * Judges a replay payload by its last focus-reporting toggle: a program that ends its image
 * armed with ?1004 expects focus reports, so the replay epilogue must not disarm it.
 * Later history only proves state; the last toggle is what the live program holds.
 */
export function replayPayloadArmsFocusReporting(data: string): boolean {
  const enabledAt = data.lastIndexOf(FOCUS_REPORTING_ENABLE_SEQUENCE)
  if (enabledAt === -1) {
    return false
  }
  return data.lastIndexOf(FOCUS_REPORTING_DISABLE_SEQUENCE) < enabledAt
}
