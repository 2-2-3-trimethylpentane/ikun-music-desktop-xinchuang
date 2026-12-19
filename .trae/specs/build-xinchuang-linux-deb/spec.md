# 信创老基线 Linux 版（ikun-music-desktop-xinchuang）构建改造 Spec

## Why
当前仓库基于 Electron 37 / electron-builder 26 构建，其运行时依赖 glibc 2.31+ 且内置 Node 22。目标环境为银河麒麟 V10 SP1（glibc 2.28）+ 海光 3350E（x86_64），现有产物无法启动。需要把构建栈降到 Electron 22.3.27 老基线，并且只交付可直接安装运行的 Linux amd64 `.deb`。

## What Changes
- **BREAKING** 将 `electron` 锁定为 `22.3.27`，`electron-builder` 锁定为 `24.13.3`，并重生成 `package-lock.json`。
- **BREAKING** 原生模块 ABI 对齐到 Electron 22（NODE_MODULE_VERSION 110）：`better-sqlite3` 降到 `8.7.0`，并新增 v110 的 linux-x64 预编译二进制；`build-before-pack.js` 在预编译缺失时优雅降级为「使用本地 rebuild 产物」而不是直接抛错。
- **BREAKING** 与 Electron 22 内置 Node 16 不兼容的纯 JS 依赖降级：`undici` 降到 `5.x`、`music-metadata` 降到 `8.3.0`；`src/common/utils/request.ts` 改用仓库已有的 `request_node16` 实现（不再使用 undici v6/v7 的 `interceptors` / `body.bytes()`）。
- 仅保留 Linux x64（amd64）`.deb` 目标：从 `build-config/build-pack.js` 移除 Windows / macOS / AppImage / rpm / pacman 配置与分支，并精简 `package.json` 打包脚本。
- `.desktop` 启动项默认追加 `--no-sandbox`（通过 `linux.executableArgs`），保证安装后点击图标即可启动。
- 新增 `.github/workflows/build-xinchuang.yml`：支持 `workflow_dispatch` 与 `v*` tag 触发，在 `ubuntu:20.04` 容器内构建，上传 `.deb` Artifact，tag 触发时发布到 GitHub Release。
- 明确 Electron 22 API 兼容结论：现有源码未使用 Electron 23+ 新增 API，`ipcMain.handleOnce`、`webPreferences.enableWebSQL`、`webPreferences.disableDialogs`、`BrowserWindow.roundedCorners` 均在 22.3.27 的类型定义中存在，无需改写；仍需以 Electron 22 类型重新编译校验。

## Impact
- 受影响能力：依赖版本管理、原生模块打包、Linux 打包目标、CI 发布流程、HTTP 请求实现。
- 受影响代码：
  - `package.json`、`package-lock.json`
  - `build-config/build-pack.js`、`build-config/build-before-pack.js`、`build-config/lib/*.node`
  - `src/common/utils/request.ts`（改为复用 `src/common/utils/request_node16.ts`）
  - `.github/workflows/build-xinchuang.yml`（新增）
- 不受影响：窗口/托盘/IPC/歌词/播放等业务代码逻辑；`productName`、`appId` 与应用数据目录保持不变，避免用户数据路径迁移。

## ADDED Requirements

### Requirement: 老基线依赖栈
系统 SHALL 使用 Electron `22.3.27` 与 electron-builder `24.13.3` 完成构建，并保证 `package-lock.json` 与实际依赖一致。

#### Scenario: 依赖安装与打包
- **WHEN** 在干净环境执行 `npm ci`
- **THEN** 安装得到 Electron 22.3.27，`postinstall` 按 ABI 110 重建原生模块
- **AND** 执行 Linux deb 打包脚本时 electron-builder 能正常下载 Electron 22.3.27 二进制并产出 `.deb`

### Requirement: 原生模块 ABI 对齐
系统 SHALL 保证 `better-sqlite3`、`bufferutil`、`utf-8-validate` 在打包产物中均为 Electron 22（ABI 110）可加载的二进制。

#### Scenario: 预编译缺失
- **WHEN** `build-config/lib/` 中不存在目标 ABI 的预编译 `.node`
- **THEN** `build-before-pack.js` 输出明确警告并保留本地 rebuild 产物，不中断打包

#### Scenario: 预编译存在
- **WHEN** 存在 `better_sqlite3_electron-v110-linux-x64.node`
- **THEN** 打包前将其替换进 `node_modules/better-sqlite3/build/Release/better_sqlite3.node`

### Requirement: 运行时 Node 16 兼容
系统 SHALL 不在 Electron 22 内置的 Node 16 运行时使用 Node 18+ 专有 API 或不兼容的第三方实现。

#### Scenario: HTTP 请求
- **WHEN** 主进程发起网络请求
- **THEN** 使用 undici v5 可用的 `request`/`ProxyAgent`/`setGlobalDispatcher` 能力，不依赖 `interceptors`、`body.bytes()`

### Requirement: 仅 Linux amd64 deb
系统 SHALL 只产出 `x64/amd64` 架构的 `.deb`。

#### Scenario: 打包目标
- **WHEN** 执行打包脚本
- **THEN** 只调用 electron-builder 的 `linux: ['deb']` 目标且架构固定为 `x64`
- **AND** 产物命名为 `ikun-music-desktop-xinchuang_<version>_amd64.deb`

### Requirement: 桌面启动项免沙箱
系统 SHALL 在生成的 `.desktop` 文件中让 `Exec` 携带 `--no-sandbox`。

#### Scenario: 安装后启动
- **WHEN** 用户在开始菜单/桌面点击图标
- **THEN** 实际执行 `ikun-music-desktop --no-sandbox %U`，无需在终端手动附加参数

### Requirement: 信创构建工作流
系统 SHALL 提供独立工作流构建 `.deb`，支持手动与 tag 触发。

#### Scenario: 手动触发
- **WHEN** 在 Actions 页面手动运行该工作流
- **THEN** 构建完成并上传 `.deb` 为 Artifact

#### Scenario: tag 触发
- **WHEN** 推送 `v*` 标签
- **THEN** 除上传 Artifact 外，还把 `.deb` 发布到对应 GitHub Release

## MODIFIED Requirements

### Requirement: 打包脚本集合
`package.json` 的打包脚本 SHALL 只保留 Linux amd64 deb 相关入口（`pack`、`pack:xinchuang`、`pack:dir`、`build`、`dev`、`lint` 等），移除 Windows / macOS / AppImage / rpm / pacman 及对应 `publish:*` 脚本。

## REMOVED Requirements

### Requirement: 多平台多目标打包
**Reason**: 目标交付物只有信创 Linux amd64 `.deb`，保留其他目标会引入不必要的失败点与错误产物。
**Migration**: 需要其他平台产物时，从上游仓库获取或恢复对应 target 配置。
