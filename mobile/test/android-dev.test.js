import assert from 'node:assert/strict'
import { join } from 'node:path'
import test from 'node:test'
import { parseEmulators, sdkCandidates, sdkFromProperties } from '../scripts/android-dev.mjs'

test('reads a Gradle SDK directory with escaped Windows separators', () => {
  assert.equal(sdkFromProperties(String.raw`sdk.dir=C\:\\Users\\Ana Maria\\AppData\\Local\\Android\\Sdk`),
    String.raw`C:\Users\Ana Maria\AppData\Local\Android\Sdk`)
  assert.equal(sdkFromProperties('other=value'), undefined)
})

test('includes the real profile SDK when LOCALAPPDATA points to a sandbox', () => {
  const paths = sdkCandidates('custom', { ANDROID_HOME: 'configured', LOCALAPPDATA: 'sandbox', USERPROFILE: 'profile' },
    'sdk.dir=gradle', 'actual', 'fallback')
  assert.deepEqual(paths.slice(0, 6), ['custom', 'configured', 'gradle', join('sandbox', 'Android', 'Sdk'),
    join('profile', 'AppData', 'Local', 'Android', 'Sdk'), join('actual', 'AppData', 'Local', 'Android', 'Sdk')])
})

test('parses running and offline emulators and ignores physical devices', () => {
  assert.deepEqual(parseEmulators('List of devices attached\r\nemulator-5554\tdevice\r\nemulator-5556\toffline\r\nphone001\tdevice\r\n'),
    [{ serial: 'emulator-5554', status: 'device' }, { serial: 'emulator-5556', status: 'offline' }])
})
