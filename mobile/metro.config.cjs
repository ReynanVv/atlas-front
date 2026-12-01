const fs = require('node:fs')
const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
const sharedSource = path.resolve(__dirname, '../src')
config.watchFolders = [...(config.watchFolders || []), sharedSource]

const enhanceMiddleware = config.server.enhanceMiddleware
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware
  let revision = 0
  for (const directory of [sharedSource, path.join(__dirname, 'src')]) {
    fs.watch(directory, { recursive: true, persistent: false }, () => { revision += 1 })
  }

  return (request, response, fallback) => {
    if (request.url !== '/_atlas/revision') return next(request, response, fallback)
    response.setHeader('Cache-Control', 'no-store')
    response.end(String(revision))
  }
}

const resolve = config.resolver.resolveRequest
const sharedPackages = /^(react|react-dom|lucide-react)(\/|$)/
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const origin = sharedPackages.test(moduleName)
    ? { ...context, originModulePath: path.join(__dirname, 'index.js') }
    : context
  return (resolve || context.resolveRequest)(origin, moduleName, platform)
}
module.exports = config
