const fs = require('fs')
const path = require('path')

// better-sqlite3 的产物会引用 glibc 2.29 才换了新实现的 libm 符号，麒麟 V10 SP1（glibc 2.28）
// 加载不了，因此打包前做两处处理：
//   1) 去掉 SQLITE_ENABLE_MATH_FUNCTIONS，避免 exp/log2/pow 依赖 GLIBC_2.29
//   2) 追加 sqlite-log-shim.c，把 FTS5 用到的 log 绑定到 GLIBC_2.2.5 的旧版本符号
const packageRoot = path.join(__dirname, '../node_modules/better-sqlite3')
const define = 'SQLITE_ENABLE_MATH_FUNCTIONS'
const shimName = 'sqlite-log-shim.c'
const shimSource = path.join(__dirname, shimName)

const gypiPath = path.join(packageRoot, 'deps/defines.gypi')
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
  console.log(`[patch-better-sqlite3] defines.gypi 已处理过（不含 ${define}）`)
} else {
  fs.writeFileSync(gypiPath, patched)
  console.log(`[patch-better-sqlite3] 已从 defines.gypi 移除 ${define}`)
}

fs.copyFileSync(shimSource, path.join(packageRoot, 'src', shimName))

const bindingPath = path.join(packageRoot, 'binding.gyp')
let binding = fs.readFileSync(bindingPath, 'utf8')
if (binding.includes(shimName)) {
  console.log(`[patch-better-sqlite3] binding.gyp 已包含 ${shimName}`)
} else {
  const from = "'sources': ['src/better_sqlite3.cpp']"
  const to = `'sources': ['src/better_sqlite3.cpp', 'src/${shimName}']`
  if (!binding.includes(from)) {
    console.error(`[patch-better-sqlite3] binding.gyp 结构与预期不符，未找到 ${from}`)
    process.exit(1)
  }
  binding = binding.replace(from, to)
  fs.writeFileSync(bindingPath, binding)
  console.log(`[patch-better-sqlite3] 已把 ${shimName} 加入 binding.gyp 的编译源`)
}
