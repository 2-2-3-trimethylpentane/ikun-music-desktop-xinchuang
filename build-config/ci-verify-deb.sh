#!/usr/bin/env bash
# 校验信创 deb 产物：
#   1. .desktop 的 Exec 必须带 --no-sandbox
#   2. 原生模块/可执行文件的 GLIBC 符号版本不得高于 2.28
# 用法：bash build-config/ci-verify-deb.sh [deb 路径，默认 build/*.deb]
set -uo pipefail
shopt -s nullglob

deb_glob="${1:-build/*.deb}"
deb_files=($deb_glob)
if [ ${#deb_files[@]} -eq 0 ]; then
  echo "::error::no .deb found with pattern：$deb_glob"
  ls -la build || true
  exit 1
fi

pkg_root=$(mktemp -d)
trap 'rm -rf "$pkg_root"' EXIT

echo "== check desktop entry: ${deb_files[0]}"
dpkg-deb -x "${deb_files[0]}" "$pkg_root"

desktop_files=("$pkg_root"/usr/share/applications/*.desktop)
if [ ${#desktop_files[@]} -eq 0 ]; then
  echo "::error::no .desktop file found in package"
  find "$pkg_root" -name '*.desktop' || true
  exit 1
fi

failed=0
for desktop in "${desktop_files[@]}"; do
  echo "-- $desktop"
  exec_lines=$(grep -h '^Exec=' "$desktop" || true)
  echo "$exec_lines"
  if [ -z "$exec_lines" ]; then
    echo "::error::no Exec= line in $desktop"
    failed=1
    continue
  fi
  if ! echo "$exec_lines" | grep -q -- '--no-sandbox'; then
    echo "::error::Exec line of $desktop does not contain --no-sandbox"
    failed=1
  fi
done

if [ "$failed" -ne 0 ]; then
  exit 1
fi
echo "desktop entry check passed"

echo "== check glibc symbols (<= 2.28)"
file_list=$(mktemp)
trap 'rm -rf "$pkg_root" "$file_list"' EXIT

# 优先检查打好的 linux-unpacked 目录
if [ -d build/linux-unpacked ]; then
  find build/linux-unpacked -maxdepth 1 -type f -perm -u+x >> "$file_list" 2>/dev/null || true
  find build/linux-unpacked -type f -name '*.node' >> "$file_list" 2>/dev/null || true
fi

# 补充检查本地 rebuild 产物与打包前落库的预编译二进制（asar 内的 .node 无法直接 objdump）
find node_modules -type f -path '*/build/Release/*.node' >> "$file_list" 2>/dev/null || true
for lib in build-config/lib/*.node; do
  echo "$lib" >> "$file_list"
done

if [ ! -s "$file_list" ]; then
  echo "::error::no binary found to check glibc symbols"
  exit 1
fi

echo "checked files:"
sed 's/^/  /' "$file_list"

max_version=""
has_violation=0

while IFS= read -r file; do
  [ -f "$file" ] || continue
  versions=$(objdump -T "$file" 2>/dev/null | grep -oE 'GLIBC_[0-9]+(\.[0-9]+)+' | sed 's/^GLIBC_//' | sort -uV || true)
  if [ -z "$versions" ]; then
    echo "skip (no glibc symbol or not an ELF file): $file"
    continue
  fi

  file_max=$(printf '%s\n' "$versions" | tail -n 1)
  echo "  $file -> $file_max"

  if [ -z "$max_version" ] || [ "$(printf '%s\n%s\n' "$max_version" "$file_max" | sort -V | tail -n 1)" = "$file_max" ]; then
    max_version="$file_max"
  fi

  too_new=$(printf '%s\n' "$versions" | while IFS= read -r v; do
    if [ "$(printf '2.28\n%s\n' "$v" | sort -V | tail -n 1)" != "2.28" ]; then
      echo "GLIBC_$v"
    fi
  done || true)

  if [ -n "$too_new" ]; then
    has_violation=1
    echo "  !! symbols newer than GLIBC_2.28 in $file:"
    printf '%s\n' "$too_new" | sort -u | sed 's/^/     /'
    # 打印具体符号名，便于定位是哪个依赖引入了高版本 glibc 符号
    echo "  !! symbol details:"
    objdump -T "$file" 2>/dev/null | grep -E 'GLIBC_2\.(29|[3-9][0-9])' | sed 's/^/     /' | head -n 20 || true
  fi
done < "$file_list"

echo "highest glibc symbol version in checked files: ${max_version:-unknown}"

if [ "$has_violation" -ne 0 ]; then
  echo "::error::found glibc symbols newer than 2.28, the package is not compatible with Kylin V10 SP1 (glibc 2.28)"
  exit 1
fi
echo "glibc symbol check passed"
