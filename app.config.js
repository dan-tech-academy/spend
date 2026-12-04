const fs = require('fs');
const path = require('path');
const plist = require('@expo/plist').default;

// EAS builds pass the git-ignored files as file environment variables.
const iosFile = process.env.GOOGLE_SERVICE_INFO_PLIST ?? './GoogleService-Info.plist';
const androidFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';

/** Firebase settings come from the Google services files, so nothing is duplicated by hand. */
function firebase() {
  const has = (f) => fs.existsSync(path.resolve(__dirname, f));
  if (!has(iosFile)) return null;
  const ios = plist.parse(fs.readFileSync(path.resolve(__dirname, iosFile), 'utf8'));
  const android = has(androidFile) ? JSON.parse(fs.readFileSync(path.resolve(__dirname, androidFile), 'utf8')) : null;
  const web = android?.client?.flatMap((c) => c.oauth_client ?? []).find((c) => c.client_type === 3);
  return {
    apiKey: ios.API_KEY,
    projectId: ios.PROJECT_ID,
    appId: ios.GOOGLE_APP_ID,
    storageBucket: ios.STORAGE_BUCKET,
    messagingSenderId: ios.GCM_SENDER_ID,
    authDomain: `${ios.PROJECT_ID}.firebaseapp.com`,
    iosClientId: ios.CLIENT_ID,
    webClientId: web?.client_id ?? null,
    android: android !== null,
  };
}

module.exports = ({ config }) => {
  const fb = firebase();
  return {
    ...config,
    ios: { ...config.ios, usesAppleSignIn: true, ...(fb && { googleServicesFile: iosFile }) },
    android: { ...config.android, ...(fb?.android && { googleServicesFile: androidFile }) },
    plugins: [
      ...config.plugins,
      'expo-apple-authentication',
      ...(fb ? ['@react-native-google-signin/google-signin'] : []),
    ],
    extra: {
      ...config.extra,
      firebase: fb,
      // RevenueCat public SDK keys; they ship in the app, so they are not secrets.
      revenuecat: { ios: process.env.REVENUECAT_IOS_KEY, android: process.env.REVENUECAT_ANDROID_KEY },
    },
  };
};
