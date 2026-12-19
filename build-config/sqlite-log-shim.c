/*
 * SQLite 的 FTS5 在计算 BM25 排序权重时会调用 libm 的 log()（见 sqlite3.c 的 fts5 段），
 * 这个调用不受 SQLITE_ENABLE_MATH_FUNCTIONS 控制，所以关掉数学函数后仍会引用 log。
 *
 * glibc 2.29 起 log 的新实现挂在 GLIBC_2.29 版本节点上，银河麒麟 V10 SP1（glibc 2.28）
 * 加载时会报 "GLIBC_2.29 not found"。这里提供工程自己的 log 定义，并显式绑定到
 * glibc 2.2.5 的旧版本符号，使产物不再依赖 GLIBC_2.29。
 */
__asm__(".symver ikun_log_glibc_2_2_5, log@GLIBC_2.2.5");
extern double ikun_log_glibc_2_2_5(double);

double log(double x) {
  return ikun_log_glibc_2_2_5(x);
}
