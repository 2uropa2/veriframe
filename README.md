# Veriframe Video Compressor

[Official website](https://2uropa2.github.io/veriframe/) · [한국어 홈페이지](https://2uropa2.github.io/veriframe/ko/)

[Spot the original](https://2uropa2.github.io/veriframe/promo/) · [원본 맞히기 체험](https://2uropa2.github.io/veriframe/promo/ko/)

Veriframe compresses videos on Android devices. This repository contains the public site and demonstration media.

The comparison uses matching frames from a nine-second sample assembled from three AI-generated photographs. A Galaxy S23+ compressed the H.264 file (3,934,500 bytes) to HEVC (1,979,834 bytes) with a 2 MB target and one retry. The WebP frame pairs preserve the extracted pixels. Results vary by video and device.

## Local preview

Serve the root directory with a static HTTP server. The pages use relative asset paths. The three-scene comparison at `promo/` and `promo/ko/` reuses the same frames. Scores stay in memory and no account is required. The English page is at the root and the Korean page is in `ko/`. Korean browsers go directly to the Korean page on their first visit. Use `?lang=en` for a direct English link.

GitHub Pages serves the root of the main branch. The site has no build step or tracking scripts. Fonts are served locally. The bundled Manrope and Noto Sans KR fonts are covered by the [Manrope license](fonts/manrope-OFL.txt) and the [Noto Sans KR license](fonts/noto-kr-OFL.txt).
