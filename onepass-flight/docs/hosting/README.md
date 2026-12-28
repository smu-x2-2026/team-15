# 공개 시연 사이트 빌드

공개 사이트는 화면을 고정 파일로 만들고, `/api/flight`와 `/api/baggage`는 Worker가 답한다. PC에서 쓰는 `pnpm dev`와 `pnpm run build`에는 이 폴더가 필요 없다.

1. 최신 `main`의 `onepass-flight/`를 배포 프로젝트로 가져온다.
2. `docs/hosting/next.config.mjs`와 `docs/hosting/worker/`를 `package.json`이 있는 폴더에 복사한다.
3. `node worker/build.mjs`를 실행한다. 결과는 `dist/`에 생긴다.

- `.openai/hosting.json`은 배포 프로젝트에만 있는 설정이라 저장소에 넣지 않는다. 이 파일이 없는 곳에서는 `node worker/build.mjs --check`로 빌드만 확인한다.
- `AERODATABOX_API_KEY`는 배포 사이트의 서버 설정에만 둔다.
- 수하물 규정은 빌드할 때 `data/`의 내용이 함께 들어간다. 규정을 고치면 다시 배포해야 한다.
