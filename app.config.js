// Extends app.json at build time.
//
// Android push needs Firebase's google-services.json (Firebase project
// "ghafra-377e4" → Android app com.ghafra.ghafra). Either:
//   • put it at ./google-services.json (git-ignored), or
//   • upload it as an EAS file env var:  eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json
// Without it the build still succeeds, but Android devices can't get push tokens.
const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

// Release "lint vital" resolves Stripe's optional Google Pay push-provisioning
// classpath (com.google.android.gms:play-services-tapandpay), which Google
// doesn't publish — so the Android release build fails. Lint isn't needed to
// ship; skip it for release builds.
const withNoReleaseLint = cfg => withAppBuildGradle(cfg, mod => {
  if (!mod.modResults.contents.includes('checkReleaseBuilds false')) {
    mod.modResults.contents = mod.modResults.contents.replace(
      /android\s*\{/,
      'android {\n    lint {\n        checkReleaseBuilds false\n        abortOnError false\n    }',
    );
  }
  return mod;
});

// Stripe RN resolves its iOS SDK through Swift Package Manager by default, which
// makes `pod install` fail on EAS. Stripe's documented switch puts it back on
// CocoaPods.
const withStripeCocoaPods = cfg => withDangerousMod(cfg, ['ios', async mod => {
  const podfile = path.join(mod.modRequest.platformProjectRoot, 'Podfile');
  const contents = fs.readFileSync(podfile, 'utf8');
  if (!contents.includes('$StripeDisableSPM')) {
    fs.writeFileSync(podfile, `$StripeDisableSPM = true\n${contents}`);
  }
  return mod;
}]);

module.exports = ({ config }) => {
  const googleServices =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync(path.join(__dirname, 'google-services.json')) ? './google-services.json' : undefined);

  if (!googleServices) {
    console.warn('⚠️  google-services.json not found — Android push notifications will not work in this build.');
  }

  return withStripeCocoaPods(withNoReleaseLint({
    ...config,
    android: {
      ...config.android,
      ...(googleServices ? { googleServicesFile: googleServices } : {}),
    },
  }));
};
