import { describe, expect, it } from 'vitest'
import { replayPayloadArmsFocusReporting } from './terminal-focus-reports'

describe('replayPayloadArmsFocusReporting', () => {
  it('treats an image that enables focus reporting as armed', () => {
    expect(replayPayloadArmsFocusReporting('\x1b[?1049h\x1b[?1004hframe')).toBe(true)
  })

  it('treats an image that disarmed it as grounded', () => {
    expect(replayPayloadArmsFocusReporting('\x1b[?1004h\x1b[?1004lframe')).toBe(false)
  })

  it('honours the last toggle when a program re-arms', () => {
    expect(replayPayloadArmsFocusReporting('\x1b[?1004l\x1b[?1004hframe')).toBe(true)
  })

  it('ignores payloads that never mention focus reporting', () => {
    expect(replayPayloadArmsFocusReporting('\x1b[?2004h$ echo hi')).toBe(false)
  })
})
