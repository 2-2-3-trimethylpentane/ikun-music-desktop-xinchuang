const fs = require('fs')
const fsPromises = require('fs').promises
const path = require('path')
const { Arch } = require('electron-builder')
const nodeAbi = require('node-abi')

const better_sqlite3_fileNameMap = {
  [Arch.x64]: 'linux-x64',
  [Arch.arm64]: 'linux-arm64',
  [Arch.armv7l]: 'linux-arm',
}

const getSqliteLibFilePath = (electronNodeAbi, arch) => path.join(
  __dirname,
  `./lib/better_sqlite3_electron-v${electronNodeAbi}-${better_sqlite3_fileNameMap[arch]}.node`
)

const replaceSqliteLib = async (electronNodeAbi, arch) => {
  console.log('replace sqlite lib...')
  const filePath = getSqliteLibFilePath(electronNodeAbi, arch)
  console.log(filePath)
  const targetPath = path.join(
    __dirname,
    '../node_modules/better-sqlite3/build/Release/better_sqlite3.node'
  )
  await fsPromises.unlink(targetPath).catch((_) => _)
  await fsPromises.mkdir(path.dirname(targetPath), { recursive: true })
  await fsPromises.copyFile(filePath, targetPath)
}

module.exports = async (context) => {
  const {electronPlatformName, arch} = context
  const electronVersion =
    context.packager?.info?._framework?.version ??
    require('../package.json').devDependencies.electron.replace(/^\D*?(\d+)/, '$1')
  const electronNodeAbi = nodeAbi.getAbi(electronVersion, 'electron')
  if (electronPlatformName !== 'linux' || process.env.FORCE) return
  const bindingFilePath = path.join(__dirname, '../node_modules/better-sqlite3/binding.gyp')
  const bindingBakFilePath = path.join(__dirname, '../node_modules/better-sqlite3/binding.gyp.bak')
  switch (arch) {
    case Arch.x64:
    case Arch.arm64:
    case Arch.armv7l: {
      const sqliteLibFilePath = getSqliteLibFilePath(electronNodeAbi, arch)
      if (!fs.existsSync(sqliteLibFilePath)) {
        console.warn(`[build-before-pack] 警告：未找到 ABI v${electronNodeAbi}（${better_sqlite3_fileNameMap[arch]}）的预编译 better_sqlite3（${sqliteLibFilePath}），将使用本地 rebuild 产物`)
        return
      }
      if (fs.existsSync(bindingFilePath)) {
        await fsPromises.rename(bindingFilePath, bindingBakFilePath)
      }
      await replaceSqliteLib(electronNodeAbi, arch)
      break
    }

    default:
      if (fs.existsSync(bindingFilePath)) return
      await fsPromises.rename(bindingBakFilePath, bindingFilePath)
      break
  }
}
