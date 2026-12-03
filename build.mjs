import { build } from './src/build.mjs';

build()
  .then((result) => {
    console.log(`✓ 构建完成：${result.collections.length} 本诗集，${result.poems.length} 首作品，${result.pageCount} 个页面`);
    console.log(`  输出目录：${result.dist}`);
    console.log('  本地预览：npm run dev');
  })
  .catch((error) => {
    console.error(`\n构建失败：${error.message}\n`);
    process.exitCode = 1;
  });
