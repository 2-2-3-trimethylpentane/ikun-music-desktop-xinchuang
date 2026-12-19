const builder = require('electron-builder')
const beforePack = require('./build-before-pack')
const afterPack = require('./build-after-pack')

/**
 * @type {import('electron-builder').Configuration}
 * @see https://www.electron.build/configuration/configuration
 */
const options = {
  appId: 'com.ikunshare.music.desktop',
  productName: 'ikun-music-desktop',
  beforePack,
  afterPack,
  protocols: {
    name: 'lx-music-protocol',
    schemes: ['lxmusic'],
  },
  directories: {
    buildResources: './resources',
    output: './build',
  },
  files: [
    '!node_modules/**/*',
    'node_modules/font-list',
    'node_modules/better-sqlite3/lib',
    'node_modules/better-sqlite3/package.json',
    'node_modules/better-sqlite3/build/Release/better_sqlite3.node',
    'node_modules/electron-font-manager/index.ts',
    'node_modules/electron-font-manager/package.json',
    'node_modules/electron-font-manager/build/Release/font_manager.node',
    'node_modules/node-gyp-build',
    'node_modules/bufferutil',
    'node_modules/utf-8-validate',
    'dist/**/*',
  ],
  asar: {
    smartUnpack: false,
  },
  extraResources: ['./licenses'],
}
/**
 * @type {import('electron-builder').Configuration}
 * @see https://www.electron.build/configuration/configuration
 */
const linuxOptions = {
  linux: {
    target: ['deb'],
    maintainer: 'ikunshare <ikunshare@qq.com>',
    icon: './resources/icons',
    category: 'Utility;AudioVideo;Audio;Player;Music;',
    synopsis: 'IKUN Music',
    executableArgs: ['--no-sandbox'],
    desktop: {
      // electron-builder 24 会把 desktop 对象的键直接写入 .desktop 文件，不能使用 26 的 entry 嵌套写法
      Name: 'IKUN Music',
      'Name[zh_CN]': 'IKUN Music',
      'Name[zh_TW]': 'IKUN Music',
      Encoding: 'UTF-8',
      MimeType: 'x-scheme-handler/lxmusic',
      StartupNotify: 'false',
    },
  },
  deb: {
    priority: 'optional',
    depends: ['libgtk-3-0', 'libnotify4', 'libnss3', 'libxss1', 'libxtst6', 'xdg-utils', 'libatspi2.0-0', 'libuuid1', 'libappindicator3-1', 'libsecret-1-0'],
  },
}

const createTarget = {
  /**
   *
   * @param {*} arch
   * @param {*} packageType
   * @returns {{ buildOptions: import('electron-builder').CliOptions, options: import('electron-builder').Configuration }}
   */
  linux(arch, packageType) {
    switch (packageType) {
      case 'deb':
        linuxOptions.artifactName = `\${productName}-xinchuang_\${version}_amd64.\${ext}`
        return {
          buildOptions: { linux: ['deb'] },
          options: linuxOptions,
        }
      default:
        throw new Error('Unknown package type: ' + packageType)
    }
  },
}

/**
 *
 * @param {'linux' | 'dir'} target 构建目标平台
 * @param {'x64'} arch 包架构
 * @param {*} packageType 包类型
 * @param {'onTagOrDraft' | 'always' | 'never'} publishType 发布类型
 */
const build = async (target, arch, packageType, publishType) => {
  if (target != 'dir' && target != 'linux') throw new Error('Unknown target: ' + target)
  if (target == 'dir') {
    await builder.build({
      dir: true,
      config: { ...options, ...linuxOptions },
    })
    return
  }
  if (arch !== 'x64') throw new Error('Only x64/amd64 is supported')
  const targetInfo = createTarget[target](arch, packageType)
  // Promise is returned
  await builder.build({
    ...targetInfo.buildOptions,
    publish: publishType ?? 'never',
    x64: true,
    config: { ...options, ...targetInfo.options },
  })
}

const params = {}

for (const param of process.argv.slice(2)) {
  const [name, value] = param.split('=')
  params[name] = value
}

if (params.target == null) throw new Error('Missing target')
if (params.target != 'dir' && params.arch == null) throw new Error('Missing arch')
if (params.target != 'dir' && params.type == null) throw new Error('Missing type')

console.log(params.target, params.arch, params.type, params.publish ?? '')
build(params.target, params.arch, params.type, params.publish)
