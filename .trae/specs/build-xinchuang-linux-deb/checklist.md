# Checklist

- [x] `package.json` 中 `electron` 为精确版本 `22.3.27`，`electron-builder` 为精确版本 `24.13.3`
- [x] `package.json` 中 `better-sqlite3` 为 `8.7.0`、`undici` 为 `5.x`、`music-metadata` 为 `8.3.0`，`node-abi` 为 `^3.x`（已加入 devDependencies，确保可被 require）
- [x] `package-lock.json` 已与上述版本同步（`npm ci --dry-run` 输出 up to date）
- [x] `build-config/lib/` 中存在 `better_sqlite3_electron-v110-linux-x64.node`
- [x] `build-config/build-before-pack.js` 在预编译缺失时告警并回退，不再因 ENOENT 中断打包（并补充了目标目录创建）
- [x] `src/common/utils/request.ts` 不再使用 undici v6/v7 专有 API（`interceptors`、`body.bytes()`），实际走 undici v5 兼容实现
- [x] 全仓无 Electron 23+ 新增 API 依赖；`npm run build` 在 Electron 22 类型下无编译错误
- [x] `build-config/build-pack.js` 仅保留 linux deb 分支，且架构固定 x64/amd64
- [x] linux 配置包含 `executableArgs: ['--no-sandbox']`，生成的 `.desktop` 的 `Exec` 带该参数（实测生成 `Exec=/opt/ikun-music-desktop/ikun-music-desktop --no-sandbox %U`）
- [x] deb 产物名为 `ikun-music-desktop-xinchuang_<version>_amd64.deb`（本机实测 `ikun-music-desktop-xinchuang_3.3.0-fix.7_amd64.deb`）
- [x] `package.json` 已移除 Windows/macOS/AppImage/rpm/pacman 及对应 `publish:*` 打包脚本
- [x] `.github/workflows/build-xinchuang.yml` 支持 `workflow_dispatch` 与 `v*` tag 触发
- [x] 工作流在 Ubuntu 20.04（低 glibc）环境中构建，并包含 `--no-sandbox` 与 glibc 符号版本校验步骤
- [x] 工作流上传 `.deb` Artifact，并在 tag 触发时发布到 GitHub Release
- [x] 最终回复中给出修改文件清单、关键变更点与 Actions 报错排查优先级
