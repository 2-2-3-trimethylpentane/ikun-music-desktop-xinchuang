<p align="center"><a href="https://github.com/ikunshare/ikun-music-desktop"><img width="200" src="https://raw.githubusercontent.com/ikunshare/ikun-music-desktop/refs/heads/main/doc/images/icon.png" alt="lx-music logo"></a></p>

<h1 align="center">IKUN Music 桌面版 · 信创版</h1>

<p align="center">
  <a href="https://github.com/2-2-3-trimethylpentane/ikun-music-desktop-xinchuang/releases"><img src="https://img.shields.io/github/v/release/2-2-3-trimethylpentane/ikun-music-desktop-xinchuang" alt="Release version"></a>
  <a href="https://github.com/2-2-3-trimethylpentane/ikun-music-desktop-xinchuang/actions/workflows/build-xinchuang.yml"><img src="https://github.com/2-2-3-trimethylpentane/ikun-music-desktop-xinchuang/actions/workflows/build-xinchuang.yml/badge.svg" alt="Build status"></a>
  <a href="https://electronjs.org/releases/stable"><img src="https://img.shields.io/badge/Electron-22.3.27-blue" alt="Electron version"></a>
  <a href="https://github.com/ikunshare/ikun-music-desktop/blob/master/LICENSE"><img src="https://img.shields.io/github/license/ikunshare/ikun-music-desktop" alt="License"></a>
</p>

<p align="center">一个基于 Electron &amp; Vue 开发的音乐软件，本仓库为信创老基线专用构建</p>

## 说明

本版本为修改版，在原版基础上增加了部分音质并对 UI 进行了一些修改。

本仓库（`ikun-music-desktop-xinchuang`）只面向信创老基线环境构建 Linux 安装包，不再提供 Windows / macOS / AppImage / rpm / pacman 产物。

## 信创版说明

### 目标环境

| 项目 | 要求 |
| --- | --- |
| 操作系统 | 银河麒麟桌面操作系统 V10 SP1（x86_64） |
| CPU | 海光 3350E 及同代 x86_64 |
| glibc | ≥ 2.28 |

### 构建基线

- Electron `22.3.27`（内置 Node 16 / Chromium 108），`electron-builder` `24.13.3`
- 原生模块按 Electron ABI 110 对齐：`better-sqlite3` 使用 `8.7.0`，由工作流在容器内源码编译
  - 关闭 SQLite 的 SQL 数学函数（`SQLITE_ENABLE_MATH_FUNCTIONS`），避免引入 `exp/log2/pow@GLIBC_2.29`
  - FTS5 的 BM25 排序会调用 `log()`，通过 `build-config/sqlite-log-shim.c` 把它绑定到 `log@GLIBC_2.2.5` 旧版本符号，产物因此不依赖 `GLIBC_2.29`
- HTTP 客户端使用 undici v5 兼容实现（`src/common/utils/request_node16.ts`）
- 打包目标固定为 Linux `x64 (amd64)` 的 `.deb`

### 构建方式

构建与发版由两个工作流分工，产物都是 `ikun-music-desktop-xinchuang_<version>_amd64.deb`：

| 工作流 | 触发方式 | 作用 |
| --- | --- | --- |
| `Build Xinchuang deb` | push 到 `main`、Pull Request、手动运行 | 编译 + 打包 + 校验，只上传 Artifact，可用于确认提交能跑通，不发版 |
| `Release Xinchuang deb` | 手动运行、推送 `v*` 标签 | 编译 + 打包 + 校验，然后创建/更新对应标签的 Release |

手动运行 `Release Xinchuang deb` 时以 `package.json` 的 `version` 作为标签（`v<version>`）：标签已存在则跳过发版，勾选 `force` 可强制重发同一版本。因此正常发版流程是先改 `package.json` 版本号并合入 `main`，等 `Build` 通过后再手动运行 `Release` 或推送 `v<version>` 标签。

本地构建（Linux，需要 Node 22、`build-essential`、`python3`）：

```bash
npm ci
npm run pack:xinchuang
```

工作流在 `ubuntu:20.04` 容器内构建以获得较低 glibc 基线，并在打包后校验 `.desktop` 启动参数与原生模块的 GLIBC 符号版本（不高于 2.28）。

### 安装与启动

```bash
sudo apt install ./ikun-music-desktop-xinchuang_<version>_amd64.deb
# 或
sudo dpkg -i ikun-music-desktop-xinchuang_<version>_amd64.deb
```

安装后从开始菜单或桌面图标即可直接启动，`.desktop` 的启动命令已内置 `--no-sandbox`：

```ini
Exec=/opt/ikun-music-desktop/ikun-music-desktop --no-sandbox %U
```

### 限制说明

- 仅提供 `.deb` 安装包，不含自动更新（electron-updater 在 deb 目标下不可用）
- 多平台打包脚本与对应的旧工作流已移除，如需 Windows / macOS 产物请使用上游仓库

### 常见问题

- 启动时报 `The SUID sandbox helper binary was found, but is not configured correctly`：请通过桌面/菜单图标启动（已带 `--no-sandbox`），或在终端执行 `ikun-music-desktop --no-sandbox`
- 启动时报 `GLIBC_2.xx not found`：说明运行环境 glibc 低于 2.28，或混用了更高基线编译的原生模块，请使用本仓库构建的安装包
- 构建时下载 Electron 失败：多为网络或 GitHub 限流，重试工作流即可，也可设置 `ELECTRON_MIRROR` 使用镜像
