import { describe, expect, it } from 'vitest'
import { buildRehydrateSequences } from './terminal-mode-rehydrate-sequences'
import type { TerminalModes } from '../protocol/terminal-modes'

const grounded: TerminalModes = {
  bracketedPaste: false,
  mouseTracking: false,
  applicationCursor: false,
  alternateScreen: false
}

describe('buildRehydrateSequences', () => {
  it('re-arms focus reporting for a live ?1004 program', () => {
    expect(buildRehydrateSequences({ ...grounded, sendFocusMode: true })).toContain('\x1b[?1004h')
  })

  it('does not arm focus reporting when the program left it off', () => {
    expect(buildRehydrateSequences({ ...grounded, sendFocusMode: false })).not.toContain(
      '\x1b[?1004h'
    )
    expect(buildRehydrateSequences(grounded)).not.toContain('\x1b[?1004h')
  })

  it('keeps the focus arm beside the other restored input modes', () => {
    const sequences = buildRehydrateSequences({
      ...grounded,
      bracketedPaste: true,
      sendFocusMode: true
    })
    expect(sequences).toBe('\x1b[?2004h\x1b[?1004h')
  })
})
