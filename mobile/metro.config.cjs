const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../src')]
const resolve = config.resolver.resolveRequest
const sharedPackages = /^(react|react-dom|lucide-react)(\/|$)/
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const origin = sharedPackages.test(moduleName)
    ? { ...context, originModulePath: path.join(__dirname, 'index.js') }
    : context
  return (resolve || context.resolveRequest)(origin, moduleName, platform)
}
module.exports = config
