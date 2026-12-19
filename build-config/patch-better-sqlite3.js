const fs = require('fs')
const path = require('path')

// better-sqlite3 默认开启 SQLITE_ENABLE_MATH_FUNCTIONS，会引入 libm 的 exp/log/log2/pow。
// 这些符号在 glibc 2.29 换了实现版本（pow@GLIBC_2.29），在银河麒麟 V10 SP1（glibc 2.28）上无法加载，
// 而本项目未使用 SQL 数学函数，因此打包前去掉该开关，让编译产物不依赖 libm 的新版本符号。
const define = 'SQLITE_ENABLE_MATH_FUNCTIONS'

const gypiPath = path.join(__dirname, '../node_modules/better-sqlite3/deps/defines.gypi')
if (!fs.existsSync(gypiPath)) {
  console.error(`[patch-better-sqlite3] 未找到 ${gypiPath}，请先安装依赖`)
  process.exit(1)
}

const source = fs.readFileSync(gypiPath, 'utf8')
const patched = source
  .split('\n')
  .filter(line => !line.includes(define))
  .join('\n')

if (patched === source) {
  console.log(`[patch-better-sqlite3] 已处理过（未包含 ${define}），跳过`)
  process.exit(0)
}

fs.writeFileSync(gypiPath, patched)
console.log(`[patch-better-sqlite3] 已移除 ${define}`)
