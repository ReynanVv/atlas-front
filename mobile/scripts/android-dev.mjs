import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir, userInfo } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const appId = 'com.atlas.treinos'
const android = join(root, 'android')
const suffix = process.platform === 'win32' ? '.exe' : ''
const expo = join(root, 'node_modules', 'expo', 'bin', 'cli')
const splitLines = (output) => output.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

export function sdkFromProperties(contents) {
  const path = contents.match(/^\s*sdk\.dir\s*[=:]\s*(.+)$/m)?.[1].trim()
  return path?.replace(/\\([\\:= ])/g, '$1')
}

export function sdkCandidates(explicit, env, properties, profile, fallbackHome) {
  const homes = [env.USERPROFILE, profile, fallbackHome, env.HOMEDRIVE && env.HOMEPATH && env.HOMEDRIVE + env.HOMEPATH,
    env.SystemDrive && env.USERNAME && join(env.SystemDrive + '/', 'Users', env.USERNAME)]
  return [...new Set([explicit, env.ANDROID_HOME, env.ANDROID_SDK_ROOT, sdkFromProperties(properties),
    env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Android', 'Sdk'),
    ...homes.filter(Boolean).map((home) => join(home, 'AppData', 'Local', 'Android', 'Sdk')),
    ...homes.filter(Boolean).map((home) => join(home, 'Android', 'Sdk'))].filter(Boolean))]
}

export function parseEmulators(output) {
  return splitLines(output).flatMap((line) => {
    const match = line.match(/^(emulator-\d+)\s+(\S+)/)
    return match ? [{ serial: match[1], status: match[2] }] : []
  })
}

function run(command, args, { optional = false, interactive = false, env = process.env, cwd = root, timeout = 10000 } = {}) {
  try {
    return execFileSync(command, args, {
      cwd, env, encoding: 'utf8', windowsHide: true,
      stdio: interactive ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      ...(interactive ? {} : { timeout }),
    })
  } catch (error) {
    if (optional) return ''
    const detail = error.stderr?.trim() || error.message
    throw new Error(detail)
  }
}

async function waitFor(callback, message, limit = 300000) {
  const end = Date.now() + limit
  do {
    const result = await callback()
    if (result) return result
    await sleep(1500)
  } while (Date.now() < end)
  throw new Error(message)
}

async function chooseAvd(avds) {
  if (avds.length === 1) return avds[0]
  if (!process.stdin.isTTY) throw new Error(`Selecione com --avd. AVDs: ${avds.join(', ')}`)
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  try {
    avds.forEach((name, index) => console.log(`${index + 1}. ${name}`))
    const answer = await prompt.question('Qual AVD você quer usar? ')
    const selection = avds[Number(answer) - 1] || avds.find((name) => name === answer.trim())
    if (!selection) throw new Error('AVD inválido.')
    return selection
  } finally { prompt.close() }
}

async function emulatorFor(adb, emulator, requested) {
  function devices() {
    return parseEmulators(adb(['devices'])).map((device) => ({
      ...device,
      name: device.status === 'device'
        ? splitLines(adb(['-s', device.serial, 'shell', 'getprop', 'ro.kernel.qemu.avd_name'], true))[0]
          || splitLines(adb(['-s', device.serial, 'emu', 'avd', 'name'], true))[0]
        : undefined,
    }))
  }

  const avds = splitLines(run(emulator, ['-list-avds']))
  if (!avds.length) throw new Error('Crie um AVD no Android Studio Device Manager.')
  if (requested && !avds.includes(requested)) {
    throw new Error(`AVD "${requested}" ausente. AVDs: ${avds.join(', ')}`)
  }
  let running = devices()
  if (running.some((device) => !device.name)) {
    running = await waitFor(() => {
      const found = devices()
      return found.every((device) => device.name) && found
    }, 'Um emulador está offline. Aguarde a inicialização ou feche-o no Device Manager.')
  }
  const name = requested || await chooseAvd(running.length ? running.map((device) => device.name) : avds)
  let serial = running.find((device) => device.name === name)?.serial
  if (!serial) {
    console.log(`Iniciando ${name}…`)
    const child = spawn(emulator, ['-avd', name], { detached: true, stdio: 'ignore', windowsHide: true })
    let failure
    child.on('error', (error) => { failure = error })
    child.on('exit', (code) => { if (code) failure = new Error(`Emulador saiu com código ${code}.`) })
    child.unref()
    serial = await waitFor(() => {
      if (failure) throw failure
      return devices().find((device) => device.name === name)?.serial
    }, `O AVD ${name} não apareceu no adb.`)
  }
  console.log(`Aguardando Android em ${name} (${serial})…`)
  await waitFor(() => adb(['-s', serial, 'shell', 'getprop', 'sys.boot_completed'], true).trim() === '1'
    && adb(['-s', serial, 'shell', 'pm', 'path', 'android'], true).includes('package:'),
  `O Android de ${name} não terminou a inicialização.`)
  return { name, serial }
}

const ignoredNative = new Set(['.gradle', '.cxx', '.kotlin', '.idea', 'build', 'local.properties'])
function digestNative(env) {
  const hash = createHash('sha256')
  function add(path) {
    if (!existsSync(join(root, path))) return
    for (const entry of readdirSync(join(root, path), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ignoredNative.has(entry.name)) continue
      const relative = join(path, entry.name)
      if (entry.isDirectory()) add(relative)
      else if (entry.isFile()) hash.update(relative).update(readFileSync(join(root, relative)))
    }
  }
  for (const path of ['package-lock.json', 'app.json', 'with-local-api.cjs']) {
    hash.update(path).update(readFileSync(join(root, path)))
  }
  add('assets')
  add('android')
  hash.update(String(env.EXPO_PUBLIC_ATLAS_API_URL === 'http://10.0.2.2:3000/atlas-api'))
  return hash.digest('hex')
}

function installedDebug(adb) {
  const info = adb(['shell', 'dumpsys', 'package', appId], { optional: true })
  if (!/\bDEBUGGABLE\b/.test(info)) return ''
  return info.match(/lastUpdateTime=(.+)/)?.[1].trim() || ''
}

async function startMetro(adb, port, env) {
  const base = `http://127.0.0.1:${port}`
  const probe = async () => {
    try { return await fetch(`${base}/status`, { signal: AbortSignal.timeout(1000) }) }
    catch { return null }
  }
  if (await probe()) throw new Error(`A porta ${port} já está em uso. Encerre o processo ou use --port.`)
  adb(['reverse', `tcp:${port}`, `tcp:${port}`])
  const metroEnv = { ...env }
  delete metroEnv.CI
  const metro = spawn(process.execPath, [expo, 'start', '--dev-client', '--localhost', '--port', String(port)], {
    cwd: root, env: metroEnv, stdio: 'inherit',
  })
  const exit = new Promise((resolve, reject) => {
    metro.once('error', reject)
    metro.once('exit', (code, signal) => resolve({ code, signal }))
  })
  const interrupt = () => metro.kill()
  process.once('SIGINT', interrupt)
  process.once('SIGTERM', interrupt)
  try {
    await Promise.race([waitFor(async () => (await (await probe())?.text())?.includes('packager-status:running'),
      'O Metro não respondeu no tempo esperado.', 45000),
    exit.then(() => { throw new Error('O Metro encerrou antes de iniciar.') })])
    const url = `exp+atlas-mobile://expo-development-client/?url=${encodeURIComponent(base)}`
    const opened = adb(['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url, appId], { timeout: 30000 })
    if (!opened.includes('Starting: Intent') || /\bError:/.test(opened)) throw new Error(opened.trim())
    const { code, signal } = await exit
    if (code && !signal) process.exitCode = code
  } finally {
    process.removeListener('SIGINT', interrupt)
    process.removeListener('SIGTERM', interrupt)
    if (!metro.killed && metro.exitCode === null) metro.kill()
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    avd: { type: 'string' }, sdk: { type: 'string' }, port: { type: 'string', default: '8081' },
    rebuild: { type: 'boolean' }, 'list-avds': { type: 'boolean' }, help: { type: 'boolean' },
  } })
  if (values.help) {
    console.log('npm run android:dev -- [--avd NOME] [--sdk CAMINHO] [--port 8081] [--rebuild] [--list-avds]')
    return
  }
  const port = Number(values.port)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Porta inválida.')
  const props = join(android, 'local.properties')
  const sdk = sdkCandidates(values.sdk, process.env, existsSync(props) ? readFileSync(props, 'utf8') : '',
    userInfo().homedir, homedir()).find((candidate) =>
    existsSync(join(candidate, 'platform-tools', `adb${suffix}`))
    && existsSync(join(candidate, 'emulator', `emulator${suffix}`)))
  if (!sdk) throw new Error('SDK não encontrado. Instale Platform-Tools e Emulator ou passe --sdk CAMINHO.')
  const emulator = join(sdk, 'emulator', `emulator${suffix}`)
  if (values['list-avds']) {
    console.log(run(emulator, ['-list-avds']).trim())
    return
  }
  const env = { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk }
  const adbPath = join(sdk, 'platform-tools', `adb${suffix}`)
  const runAdb = (args, options = {}) => run(adbPath, args, { env, ...options })
  const { name, serial } = await emulatorFor((args, optional) => runAdb(args, { optional }),
    emulator, values.avd || env.ATLAS_ANDROID_AVD)
  env.ANDROID_SERIAL = serial
  const adb = (args, options = {}) => runAdb(['-s', serial, ...args], options)
  const abi = adb(['shell', 'getprop', 'ro.product.cpu.abi']).trim()
  if (!['x86_64', 'arm64-v8a', 'x86', 'armeabi-v7a'].includes(abi)) throw new Error(`ABI desconhecida: ${abi}`)
  const stampDir = join(root, '.expo', 'atlas-android')
  const stamp = join(stampDir, `${createHash('sha256').update(name).digest('hex')}.json`)
  let previous
  try { previous = JSON.parse(readFileSync(stamp, 'utf8')) }
  catch { previous = null }

  const installed = installedDebug(adb)
  if (values.rebuild || !installed || previous?.installed !== installed || previous?.abi !== abi || previous?.hash !== digestNative(env)) {
    console.log('Preparando e instalando o cliente de desenvolvimento do Atlas…')
    run(process.execPath, [expo, 'prebuild', '--platform', 'android', '--no-install'], { env, interactive: true })
    const local = existsSync(props) ? readFileSync(props, 'utf8') : ''
    if (sdkFromProperties(local) !== sdk) {
      const entry = `sdk.dir=${sdk.replaceAll('\\', '/')}\n`
      writeFileSync(props, entry + local.replace(/^\s*sdk\.dir\s*[=:][^\r\n]*(?:\r?\n|$)/m, ''))
    }
    const java = env.JAVA_HOME ? join(env.JAVA_HOME, 'bin', `java${suffix}`) : 'java'
    run(java, ['-jar', join(android, 'gradle', 'wrapper', 'gradle-wrapper.jar'), ':app:assembleDebug',
      `-PreactNativeArchitectures=${abi}`, '--console=plain'], { cwd: android, env, interactive: true })
    adb(['install', '-r', join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')],
      { interactive: true })
    const updated = installedDebug(adb)
    if (!updated) throw new Error('O pacote instalado não é depurável.')
    mkdirSync(stampDir, { recursive: true })
    writeFileSync(stamp, JSON.stringify({ installed: updated, abi, hash: digestNative(env) }))
  } else console.log('Cliente de desenvolvimento existente. Iniciando somente o Metro…')
  await startMetro(adb, port, env)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
