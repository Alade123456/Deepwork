const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { withAppBuildGradle, withFinalizedMod, withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

function resolveAndroidSdkDir() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    ...(process.platform === 'win32'
      ? [path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Android', 'Sdk')]
      : process.platform === 'darwin'
        ? [path.join(os.homedir(), 'Library', 'Android', 'sdk')]
        : [path.join(os.homedir(), 'Android', 'Sdk'), path.join(os.homedir(), 'Android', 'sdk')]),
  ];
  return candidates.find((candidate) => candidate && fs.existsSync(candidate)) || null;
}

function ensureLocalProperties(platformProjectRoot, projectRoot) {
  const filePath = path.join(platformProjectRoot, 'local.properties');
  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const additions = [];
  if (!/^\s*sdk\.dir\s*=/m.test(existing)) {
    const sdkDir = resolveAndroidSdkDir();
    if (sdkDir) additions.push(`sdk.dir=${sdkDir.replace(/\\/g, '/')}`);
  }
  if (process.platform === 'win32' && !/^\s*cmake\.dir\s*=/m.test(existing)) {
    const cmakeDir = path.join(projectRoot, '.expo', 'deep-work-cmake-3.22.1');
    if (fs.existsSync(path.join(cmakeDir, 'bin', 'ninja.exe'))) {
      additions.push(`cmake.dir=${cmakeDir.replace(/\\/g, '/')}`);
    }
  }
  if (additions.length === 0) return;
  const prefix = existing && !existing.endsWith('\n') ? `${existing}\n` : existing;
  fs.writeFileSync(filePath, `${prefix}${additions.join('\n')}\n`);
}

function replaceRequired(contents, anchor, next) {
  if (!contents.includes(anchor)) throw new Error(`Expo Android template changed at ${anchor}`);
  return contents.replace(anchor, next);
}

module.exports = function withDeepWorkAndroid(config) {
  config = withGradleProperties(config, (mod) => {
    const values = {
      'android.minSdkVersion': '26',
      'android.kotlinVersion': '2.4.0',
      'android.enableMinifyInReleaseBuilds': 'false',
      'android.enableShrinkResourcesInReleaseBuilds': 'false',
      ...(process.platform === 'win32' && { 'expo.android.cmakeObjectPathMax': '220' }),
    };
    mod.modResults = mod.modResults.filter((item) => item.type !== 'property' || !(item.key in values));
    for (const [key, value] of Object.entries(values)) mod.modResults.push({ type: 'property', key, value });
    return mod;
  });

  config = withProjectBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;
    contents = contents.replace(/com\.google\.gms:google-services:[^'"]+/, 'com.google.gms:google-services:4.6.0');
    if (!contents.includes('deep-work-structured-output')) {
      contents = replaceRequired(contents, '  dependencies {', `  dependencies {
    // deep-work-structured-output
    classpath('com.google.devtools.ksp:symbol-processing-gradle-plugin:2.3.7')
    classpath('org.jetbrains.kotlin:kotlin-serialization:2.4.0')`);
    }
    if (mod.android?.googleServicesFile && !contents.includes('com.google.gms:google-services:')) {
      contents = replaceRequired(contents, '  dependencies {', `  dependencies {
    classpath('com.google.gms:google-services:4.6.0')`);
    }
    if (!contents.includes('deep-work-ndk-fallback')) {
      const expoRoot = 'apply plugin: "expo-root-project"';
      contents = replaceRequired(contents, expoRoot, `// deep-work-ndk-fallback
if (!rootProject.hasProperty('ndkVersion')) {
    def resolveSdkDir = {
        def localPropsFile = rootProject.file('local.properties')
        if (localPropsFile.exists()) {
            def props = new Properties()
            localPropsFile.withInputStream { props.load(it) }
            def dir = props.getProperty('sdk.dir')
            if (dir && new File(dir).isDirectory()) return new File(dir)
        }
        def envDir = System.getenv('ANDROID_HOME') ?: System.getenv('ANDROID_SDK_ROOT')
        return (envDir && new File(envDir).isDirectory()) ? new File(envDir) : null
    }
    def sdkDir = resolveSdkDir()
    if (sdkDir != null) {
        def expoLibsCatalog = project.extensions.findByType(org.gradle.api.artifacts.VersionCatalogsExtension)?.find('expoLibs')?.orElse(null)
        def defaultNdk = expoLibsCatalog?.findVersion('ndkVersion')?.orElse(null)?.requiredVersion ?: '27.1.12297006'
        if (!new File(sdkDir, "ndk/\${defaultNdk}/source.properties").exists()) {
            def ndkRoot = new File(sdkDir, 'ndk')
            def installedNdks = ndkRoot.exists() ? (ndkRoot.listFiles()?.findAll {
                it.isDirectory() && new File(it, 'source.properties').exists()
            } ?: []) : []
            if (!installedNdks.isEmpty()) {
                def latest = installedNdks.max { a, b ->
                    def pa = a.name.tokenize('.').collect { it.isInteger() ? it.toInteger() : 0 }
                    def pb = b.name.tokenize('.').collect { it.isInteger() ? it.toInteger() : 0 }
                    def len = Math.max(pa.size(), pb.size())
                    for (int i = 0; i < len; i++) {
                        int diff = (i < pa.size() ? pa[i] : 0) <=> (i < pb.size() ? pb[i] : 0)
                        if (diff != 0) return diff
                    }
                    return a.name <=> b.name
                }
                rootProject.ext.ndkVersion = latest.name
            }
        }
    }
}

${expoRoot}`);
    }
    if (process.platform === 'win32' && !contents.includes('deep-work-cmake-staging')) {
      const reactRoot = 'apply plugin: "com.facebook.react.rootproject"';
      contents = replaceRequired(contents, reactRoot, `
// deep-work-cmake-staging
allprojects { nativeProject ->
    ['com.android.application', 'com.android.library'].each { pluginId ->
        nativeProject.pluginManager.withPlugin(pluginId) {
            nativeProject.androidComponents.finalizeDsl { android ->
                def cmake = android.externalNativeBuild.cmake
                if (pluginId == 'com.android.application' || cmake.path != null) {
                    def moduleId = Integer.toUnsignedString(nativeProject.path.hashCode(), 36)
                    cmake.buildStagingDirectory = new File(rootProject.rootDir.parentFile, ".expo/cx/" + moduleId)
                }
            }
        }
    }
}

${reactRoot}`);
    }
    mod.modResults.contents = contents;
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;
    if (contents.includes('deep-work-release-config')) return mod;
    contents = replaceRequired(contents, '\nandroid {', `
// deep-work-release-config
def judgeSiteKey = providers.environmentVariable('DEEP_WORK_RECAPTCHA_SITE_KEY').orElse('').get()
def releaseStorePath = providers.environmentVariable('DEEP_WORK_KEYSTORE').orElse('').get()
def releaseStorePassword = providers.environmentVariable('DEEP_WORK_STORE_PASSWORD').orElse('').get()
def releaseKeyAlias = providers.environmentVariable('DEEP_WORK_KEY_ALIAS').orElse('').get()
def releaseKeyPassword = providers.environmentVariable('DEEP_WORK_KEY_PASSWORD').orElse('').get()
def hasReleaseSigning = [releaseStorePath, releaseStorePassword, releaseKeyAlias, releaseKeyPassword].every { it }
if (judgeSiteKey && !(judgeSiteKey ==~ /[A-Za-z0-9_-]+/)) {
    throw new GradleException('DEEP_WORK_RECAPTCHA_SITE_KEY has an invalid format.')
}

android {`);
    contents = replaceRequired(contents, '    signingConfigs {', `    signingConfigs {
        if (hasReleaseSigning) {
            release {
                storeFile rootProject.file(releaseStorePath)
                storePassword releaseStorePassword
                keyAlias releaseKeyAlias
                keyPassword releaseKeyPassword
            }
        }`);
    contents = replaceRequired(contents, '            signingConfig signingConfigs.debug\n            def enableShrinkResources', `            if (hasReleaseSigning) signingConfig signingConfigs.release
            if (judgeSiteKey) resValue 'string', 'deep_work_recaptcha_site_key', judgeSiteKey
            def enableShrinkResources`);
    contents += `
tasks.matching { it.name == 'preReleaseBuild' }.configureEach {
    doFirst {
        if (!project.file('google-services.json').exists() || !project.plugins.hasPlugin('com.google.gms.google-services')) {
            throw new GradleException('Run Expo prebuild with the Firebase Android config before assembling a release.')
        }
        if (!judgeSiteKey) throw new GradleException('Set DEEP_WORK_RECAPTCHA_SITE_KEY for the release build.')
        if (!hasReleaseSigning) throw new GradleException('Set the Deep Work release signing environment variables.')
    }
}
`;
    mod.modResults.contents = contents;
    return mod;
  });

  return withFinalizedMod(config, ['android', (mod) => {
    ensureLocalProperties(mod.modRequest.platformProjectRoot, mod.modRequest.projectRoot);
    const resources = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
    const drawable = path.join(resources, 'drawable');
    fs.mkdirSync(drawable, { recursive: true });
    fs.writeFileSync(path.join(drawable, 'deep_work_launcher_mark.xml'), `<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="@mipmap/ic_launcher_foreground"
    android:inset="20%" />
`);
    for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
      const icon = path.join(resources, 'mipmap-anydpi-v26', name);
      const contents = fs.readFileSync(icon, 'utf8').replace('@mipmap/ic_launcher_foreground', '@drawable/deep_work_launcher_mark');
      fs.writeFileSync(icon, contents);
    }
    return mod;
  }]);
};
