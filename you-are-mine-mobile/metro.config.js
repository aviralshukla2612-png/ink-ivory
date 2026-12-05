const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const projectNodeModules = path.join(__dirname, 'node_modules');
const pnpmSegment = `${path.sep}.pnpm${path.sep}`;
const syntheticOrigin = path.join(__dirname, 'package.json');

const SINGLETON_PACKAGES = new Set([
  'react',
  'react-dom',
  'react-native',
  'react-native-web',
  'scheduler',
]);

const canonicalTopLevelCache = new Map();

/**
 * Checks whether a package exists directly under `<project>/node_modules`
 * as a canonical (non-.pnpm) package directory so singleton runtimes are never duplicated.
 */
function hasCanonicalTopLevelPackage(pkgName) {
  if (canonicalTopLevelCache.has(pkgName)) {
    return canonicalTopLevelCache.get(pkgName);
  }
  const pkgDir = path.join(projectNodeModules, ...pkgName.split('/'));
  let result = false;
  try {
    const real = fs.realpathSync(pkgDir);
    result = !real.includes(pnpmSegment);
  } catch {
    result = false;
  }
  canonicalTopLevelCache.set(pkgName, result);
  return result;
}

function getPackageName(specifier) {
  const parts = specifier.split('/');
  if (specifier.startsWith('@')) {
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return parts[0];
}

const upstreamResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isBareSpecifier =
    !moduleName.startsWith('.') &&
    !moduleName.startsWith('#') &&
    !path.isAbsolute(moduleName);

  if (isBareSpecifier) {
    const pkgName = getPackageName(moduleName);
    const isFromPnpm = context.originModulePath.includes(pnpmSegment);
    const isSingleton =
      SINGLETON_PACKAGES.has(pkgName) || pkgName.startsWith('@react-native/');

    if ((isFromPnpm || isSingleton) && hasCanonicalTopLevelPackage(pkgName)) {
      const canonicalContext = {
        ...context,
        originModulePath: syntheticOrigin,
      };
      if (upstreamResolveRequest) {
        return upstreamResolveRequest(canonicalContext, moduleName, platform);
      }
      return context.resolveRequest(canonicalContext, moduleName, platform);
    }
  }

  if (upstreamResolveRequest) {
    return upstreamResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
