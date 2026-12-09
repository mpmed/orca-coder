import { describe, expect, it } from 'vitest'
import {
  POST_REPLAY_DEAD_TUI_RESET,
  POST_REPLAY_LIVE_SNAPSHOT_RESET,
  POST_REPLAY_MODE_RESET,
  POST_REPLAY_REATTACH_RESET,
  POST_REPLAY_REATTACH_RESET_KEEP_MOUSE,
  preserveLiveFocusReporting
} from './terminal-mode-reset-profiles'

describe('preserveLiveFocusReporting', () => {
  it('keeps a live program’s ?1004 instead of disarming it in the epilogue', () => {
    expect(preserveLiveFocusReporting(POST_REPLAY_REATTACH_RESET_KEEP_MOUSE, true)).not.toContain(
      '\x1b[?1004l'
    )
    expect(preserveLiveFocusReporting(POST_REPLAY_LIVE_SNAPSHOT_RESET, true)).not.toContain(
      '\x1b[?1004l'
    )
  })

  it('leaves grounded resets intact', () => {
    expect(preserveLiveFocusReporting(POST_REPLAY_MODE_RESET, false)).toBe(POST_REPLAY_MODE_RESET)
    expect(preserveLiveFocusReporting(POST_REPLAY_DEAD_TUI_RESET, false)).toBe(
      POST_REPLAY_DEAD_TUI_RESET
    )
    expect(preserveLiveFocusReporting(POST_REPLAY_REATTACH_RESET, false)).toBe(
      POST_REPLAY_REATTACH_RESET
    )
  })

  it('strips only the focus disarm, not the other grounded modes', () => {
    const preserved = preserveLiveFocusReporting(POST_REPLAY_REATTACH_RESET, true)
    expect(preserved).not.toContain('\x1b[?1004l')
    expect(preserved).toContain('\x1b[?9l\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l\x1b[?1016l')
    expect(preserved).toContain('\x1b7')
  })

  it('leaves profiles that never armed focus alone', () => {
    const profile = '\x1b[0 q\x1b[?25h'
    expect(preserveLiveFocusReporting(profile, true)).toBe(profile)
  })
})
