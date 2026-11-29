const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const project = path.resolve(__dirname, '..');
const assets = path.join(project, 'assets/icons');
const output = path.join(project, 'src/icons/registry.generated.ts');
const componentProps = new Map([
  ['Icon', 'name'],
  ...['Action', 'Chip', 'FocusControl', 'IconButton', 'Metric', 'PrivacyDetail', 'Row', 'Tile']
    .map((component) => [component, 'icon']),
]);

function attribute(node, name) {
  return node.attributes.properties.find((prop) => ts.isJsxAttribute(prop) && prop.name.getText() === name);
}

function stringValues(node, checker) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return stringValues(node.expression, checker);
  if (ts.isConditionalExpression(node)) {
    const yes = stringValues(node.whenTrue, checker);
    const no = stringValues(node.whenFalse, checker);
    return yes && no ? [...yes, ...no] : undefined;
  }
  const type = checker.getTypeAtLocation(node);
  const choices = type.isUnion() ? type.types : [type];
  if (choices.some((choice) => !choice.isStringLiteral() && !(choice.flags & ts.TypeFlags.Undefined))) return;
  return choices.filter((choice) => choice.isStringLiteral()).map((choice) => choice.value);
}

function forwardsIcon(node, checker) {
  if (!ts.isIdentifier(node) || node.text !== 'icon') return false;
  return checker.getSymbolAtLocation(node)?.declarations?.some((declaration) => {
    if (!ts.isBindingElement(declaration)) return false;
    const parameter = declaration.parent.parent;
    if (!ts.isParameter(parameter)) return false;
    const wrapper = parameter.parent;
    return ts.isFunctionDeclaration(wrapper) && componentProps.get(wrapper.name?.text) === 'icon';
  });
}

function reachableSources(sources, program, options) {
  const app = path.join(project, 'src', 'app') + path.sep;
  const files = new Set(sources.map((file) => path.resolve(file)));
  const resolved = ts.createModuleResolutionCache(project, (file) => file, options);
  const reachable = new Set();

  function visit(file) {
    const absolute = path.resolve(file);
    if (!files.has(absolute) || reachable.has(absolute)) return;
    reachable.add(absolute);
    const source = program.getSourceFile(file);
    const imports = source && ts.preProcessFile(source.text, true, true).importedFiles;
    for (const entry of imports ?? []) {
      const target = ts.resolveModuleName(entry.fileName, file, options, ts.sys, resolved).resolvedModule;
      if (target) visit(target.resolvedFileName);
    }
  }

  for (const file of sources) {
    if (path.resolve(file).startsWith(app)) visit(file);
  }
  return reachable;
}

function findReferences() {
  const config = ts.readConfigFile(path.join(project, 'tsconfig.json'), ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, project);
  const sources = parsed.fileNames.filter((file) => path.resolve(file).startsWith(path.join(project, 'src') + path.sep));
  const program = ts.createProgram(sources, parsed.options);
  const checker = program.getTypeChecker();
  const reachable = reachableSources(sources, program, parsed.options);
  const uses = new Map();
  const runtimeUses = new Set();
  const errors = [];

  for (const file of sources) {
    const source = program.getSourceFile(file);
    if (!source || path.resolve(file) === output) continue;
    ts.forEachChild(source, function visit(node) {
      if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
        const prop = componentProps.get(node.tagName.getText(source));
        const init = prop && attribute(node, prop)?.initializer;
        if (init) {
          const point = source.getLineAndCharacterOfPosition(init.getStart(source));
          const location = path.relative(project, file) + ':' + (point.line + 1);
          const value = ts.isJsxExpression(init) ? init.expression : init;
          const variants = attribute(node, 'filled');
          const filled = variants?.initializer;
          const fillValue = filled && ts.isJsxExpression(filled) ? filled.expression?.kind : undefined;
          const form = !variants || fillValue === ts.SyntaxKind.FalseKeyword ? ['']
            : !filled || fillValue === ts.SyntaxKind.TrueKeyword ? ['-fill']
              : ['', '-fill'];
          const names = value && stringValues(value, checker);
          if (names) {
            for (const name of names) {
              for (const suffix of form) {
                const key = name + suffix;
                if (!uses.has(key)) uses.set(key, location);
                if (reachable.has(path.resolve(file))) runtimeUses.add(key);
              }
            }
          } else if (!value || !forwardsIcon(value, checker)) {
            errors.push(location + ' must use an icon name or a finite set of icon names.');
          }
        }
      }
      ts.forEachChild(node, visit);
    });
  }
  return { uses, runtimeUses, errors };
}

function readSvg(file) {
  const xml = fs.readFileSync(path.join(assets, file), 'utf8').trim()
    .replace(/^<\?xml[^?]*\?>\s*/, '');
  const opening = xml.match(/^<svg\b[^>]*>/)?.[0];
  const viewBox = opening?.match(/\bviewBox\s*=\s*(["'])(.*?)\1/)?.[2].trim().split(/[\s,]+/).map(Number);
  if (viewBox?.length !== 4 || viewBox.some((value) => !Number.isFinite(value)) || viewBox[2] <= 0 || viewBox[3] <= 0) {
    throw new Error(file + ' must have a valid SVG viewBox.');
  }
  if (/<!(?:DOCTYPE|ENTITY)\b|<script\b|@import\b/i.test(xml)) {
    throw new Error(file + ' must be a self-contained SVG.');
  }
  for (const [, , target] of xml.matchAll(/\b(?:href|src)\s*=\s*(["'])(.*?)\1/gi)) {
    if (!target.startsWith('#') && !/^data:image\/png;base64,[\w+/=]+$/.test(target)) {
      throw new Error(file + ' references an external asset.');
    }
  }
  if (/url\(\s*["']?(?!#)[^"')\s]/i.test(xml)) throw new Error(file + ' references an external fill or filter.');
  const shape = ts.createSourceFile(file + '.tsx', xml.replace(/<!--[\s\S]*?-->/g, ''), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (shape.parseDiagnostics.length || shape.statements.length !== 1) throw new Error(file + ' has invalid SVG markup.');
  return /\bfill\s*=/.test(opening) ? xml : xml.replace(/^<svg\b/, '<svg fill="currentColor"');
}

function generate(entries, uses) {
  const line = ([name, svg], spaces) => ' '.repeat(spaces) + JSON.stringify(name) + ': ' + JSON.stringify(svg) + ',';
  const used = entries.filter(([name]) => uses.has(name)).map((entry) => line(entry, 2));
  const catalog = entries.filter(([name]) => !uses.has(name)).map((entry) => line(entry, 4));
  return [
    '// Generated by npm run icons:build.',
    '// Only icons used by the app are included in release bundles.',
    'export const registry: Readonly<Record<string, string>> = {',
    ...used,
    '  ...(__DEV__ ? {',
    ...catalog,
    '  } : {}),',
    '};',
    '',
  ].join('\n');
}

try {
  const files = fs.readdirSync(assets).filter((file) => /\.svg$/i.test(file)).sort();
  const entries = files.map((file) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/.test(file)) throw new Error(file + ' must use kebab-case.');
    return [file.slice(0, -4), readSvg(file)];
  });
  const { uses, runtimeUses, errors } = findReferences();
  const available = new Set(entries.map(([name]) => name));
  const manifest = JSON.parse(fs.readFileSync(path.join(assets, 'manifest.json'), 'utf8'));
  const expectedFiles = new Set(manifest.icons.flatMap((icon) => Object.values(icon.variants)));
  for (const [name, location] of uses) {
    if (!available.has(name)) errors.push('Missing assets/icons/' + name + '.svg (' + location + ').');
  }
  for (const file of expectedFiles) {
    if (!available.has(file.slice(0, -4)) && !uses.has(file.slice(0, -4))) {
      errors.push('Missing catalog asset assets/icons/' + file + '.');
    }
  }
  const contents = generate(entries, runtimeUses);
  if (process.argv.includes('--check')) {
    const previous = fs.existsSync(output) ? fs.readFileSync(output, 'utf8').replace(/\r\n/g, '\n') : '';
    if (previous !== contents) errors.push('The icon registry is stale. Run npm run icons:build.');
    const unused = files.filter((file) => !runtimeUses.has(file.slice(0, -4)));
    console.log('Unused in app (' + unused.length + '): ' + (unused.join(', ') || 'none'));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log('Verified ' + files.length + ' SVGs and ' + runtimeUses.size + ' icon variants reachable from app routes.');
  } else {
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, contents);
    for (const error of errors) console.warn(error);
    console.log('Built the icon registry from ' + files.length + ' SVGs.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
