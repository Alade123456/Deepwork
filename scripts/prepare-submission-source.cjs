const fs = require('node:fs');
const path = require('node:path');

const project = path.resolve(__dirname, '..');
const argument = process.argv[2];
if (!argument) throw new Error('Pass a new destination directory for the source snapshot.');
const destination = path.resolve(argument);
if (fs.existsSync(destination)) throw new Error('Choose a new destination to avoid mixing snapshots.');

const files = [
  '.gitignore', 'AGENTS.md', 'LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md',
  'app.config.js', 'app.json', 'eslint.config.js', 'firebase.json', 'firestore.rules', 'google-services.example.json',
  'metro.config.js', 'nativewind-env.d.ts', 'package.json', 'package-lock.json',
  'postcss.config.mjs', 'tsconfig.json',
  'scripts/reset-project.js', 'scripts/prepare-submission-source.cjs', 'scripts/build-icons.cjs',
  'modules/deep-work-ai/expo-module.config.json',
  'modules/deep-work-ai/android/build.gradle',
  'assets/images/focus-orb.svg', 'assets/images/focus-ring.png',
  'assets/images/splash-illustration.png', 'assets/images/today-hero-art.svg',
  'assets/images/today-progress-rings.svg',
];
const sourceDirectories = [
  '.agents/rules', 'assets/fonts', 'assets/icons', 'docs', 'plugins', 'src', 'tests',
  'modules/deep-work-ai/android/src',
];
const unusedStarter = new Set([
  'src/components/animated-icon.module.css', 'src/components/animated-icon.tsx',
  'src/components/animated-icon.web.tsx', 'src/components/app-tabs.tsx',
  'src/components/app-tabs.web.tsx', 'src/components/web-badge.tsx',
]);
const secretName = /(^|\/)(google-services\.json|firebase-appcheck\.json|local\.properties|\.env(?:\..+)?|[^/]*service.account[^/]*|[^/]+\.(?:jks|keystore|p12|p8|pem|key))$/i;
const secretValue = /AIza[0-9A-Za-z_-]{35}|-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|GOCSPX-[0-9A-Za-z_-]+|gh[pousr]_[A-Za-z0-9_]{25,}|github_pat_[0-9A-Za-z_]+|"type"\s*:\s*"service_account"|debug.?token\s*[:=]\s*["'][0-9a-f-]{30,}/i;
const textFile = /\.(?:js|cjs|ts|tsx|mjs|json|md|gradle|kt)$/;
const script = 'scripts/prepare-submission-source.cjs';

function collect(directory) {
  for (const entry of fs.readdirSync(path.join(project, directory), { withFileTypes: true })) {
    const relative = directory + '/' + entry.name;
    if (entry.isDirectory()) collect(relative);
    else if (!unusedStarter.has(relative)) files.push(relative);
  }
}

for (const directory of sourceDirectories) collect(directory);

for (const file of files) {
  const source = path.join(project, file);
  if (secretName.test(file) || !fs.lstatSync(source).isFile()) {
    throw new Error('Unexpected file in the snapshot: ' + file);
  }
  if (file !== script && textFile.test(file) && secretValue.test(fs.readFileSync(source, 'utf8'))) {
    throw new Error('Possible credential in ' + file);
  }
}

for (const file of files) {
  const target = path.join(destination, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(project, file), target, fs.constants.COPYFILE_EXCL);
}

console.log('Copied ' + files.length + ' source files to ' + destination);
