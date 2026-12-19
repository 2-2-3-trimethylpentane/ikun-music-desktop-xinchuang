# Tasks

- [x] Task 1: 降级并锁定构建依赖
  - [x] SubTask 1.1: `package.json` 中 `electron` 改为精确版本 `22.3.27`，`electron-builder` 改为精确版本 `24.13.3`
  - [x] SubTask 1.2: 降级运行时依赖：`better-sqlite3` → `8.7.0`，`undici` → `^5.29.0`，`music-metadata` → `^8.3.0`
  - [x] SubTask 1.3: `overrides.node-abi` 改为 `^3.65.0`；实际验证发现 electron-builder 24 不再带 node-abi，必须同时把 `node-abi` 加入 devDependencies，否则 `build-before-pack.js` 的 `require('node-abi')` 会 MODULE_NOT_FOUND
  - [x] SubTask 1.4: 重新生成 `package-lock.json`，`npm ci --dry-run` 通过（up to date）

- [x] Task 2: 原生模块 ABI 对齐到 Electron 22（ABI 110）
  - [x] SubTask 2.1: 已落库 `build-config/lib/better_sqlite3_electron-v110-linux-x64.node`（1,994,440 字节，ELF 头校验通过）
  - [x] SubTask 2.2: `build-before-pack.js` 预编译缺失时告警并回退；另外补充 `mkdir -p` 目标目录（否则 `npm ci --ignore-scripts` 场景下 copyFile 会 ENOENT），并修正 `build-pack.js` 中 `require('./build-before-pack').default` 导致钩子恒为 undefined 的问题
  - [x] SubTask 2.3: `font-list` 2.0.1 为纯 JS（无 binding.gyp），`bufferutil` / `utf-8-validate` 由 electron-builder 依赖重建（CI 中按 Electron 22 编译）

- [x] Task 3: undici v5 兼容改造
  - [x] SubTask 3.1: `src/common/utils/request.ts` 改为 `export * from './request_node16'`
  - [x] SubTask 3.2: 全仓已无 `interceptors` / `body.bytes()` / `dispatcher.compose` 用法

- [x] Task 4: Electron 22 API 兼容性核查
  - [x] SubTask 4.1: 核对结论：`ipcMain.handleOnce`、`webPreferences.enableWebSQL` / `disableDialogs`、`BrowserWindow.roundedCorners`、`MessageChannelMain`、`setWindowOpenHandler` 均在 22.3.27 中可用；源码未使用 `protocol.handle`、`navigationHistory`、`savePage`、`session.fetch` 等 23+ API，无需改写
  - [x] SubTask 4.2: `npm run build` 在 Electron 22 类型下通过；同时按 music-metadata 8 的类型修正 `src/renderer/utils/music.ts`（`IComment` 改为本地最小类型、移除 8.x 不存在的对象型歌词分支）

- [x] Task 5: 改为仅 Linux x64 deb 打包
  - [x] SubTask 5.1: `build-config/build-pack.js` 仅保留 linux + deb，其他 target/type 直接抛错
  - [x] SubTask 5.2: `executableArgs: ['--no-sandbox']`，已用 electron-builder 24 的 `computeDesktopEntry` 实际生成验证：`Exec=/opt/ikun-music-desktop/ikun-music-desktop --no-sandbox %U`
  - [x] SubTask 5.3: deb 元数据已配置，产物名实测为 `ikun-music-desktop-xinchuang_3.3.0-fix.7_amd64.deb`，arch 非 x64 抛错
  - [x] SubTask 5.4: `package.json` 打包脚本已精简（保留 `pack` / `pack:xinchuang` / `pack:dir`，删除 win/mac/appImage/rpm/pacman 与 `publish:*`）
  - [x] SubTask 5.5: 删除只构建 win/mac/AppImage 的 `.github/workflows/release.yml`、`beta-pack.yml`（它们引用的脚本已不存在，保留会导致 CI 必失败）

- [x] Task 6: 新增信创构建工作流
  - [x] SubTask 6.1: 新增 `.github/workflows/build-xinchuang.yml`，支持 `workflow_dispatch` 与 `push tags: v*`
  - [x] SubTask 6.2: `ubuntu:20.04` 容器 + Node 22，apt 安装 git/curl/xz-utils/build-essential/python3/fakeroot/dpkg-dev，执行 `npm ci` → `npm run build` → `npm run pack:xinchuang`
  - [x] SubTask 6.3: 校验 `.desktop` 的 `Exec` 含 `--no-sandbox`；`objdump -T` 校验 GLIBC 符号版本不超过 2.28
  - [x] SubTask 6.4: 上传 `.deb` Artifact；tag 触发时 `softprops/action-gh-release` 发布（`permissions: contents: write`）

- [x] Task 7: 输出改动说明
  - [x] SubTask 7.1: 已在最终回复中汇总修改文件清单、关键变更点与 Actions 排查顺序

# Task Dependencies
- Task 2、Task 3、Task 4 依赖 Task 1
- Task 6 依赖 Task 5
- Task 7 依赖全部任务
