const { withAndroidManifest } = require('expo/config-plugins')

module.exports = (config) => withAndroidManifest(config, (config) => {
  const application = config.modResults.manifest.application[0].$
  // Enable cleartext only on the APK variant built for local emulator testing.
  if (process.env.EXPO_PUBLIC_ATLAS_API_URL === 'http://10.0.2.2:3000/atlas-api') {
    application['android:usesCleartextTraffic'] = 'true'
  } else {
    delete application['android:usesCleartextTraffic']
  }
  return config
})
