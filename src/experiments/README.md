# 시험 중인 코드

방향을 정하지 않은 안을 여기에 둡니다. 본래 흐름의 코드(`src/lib`, `src/components`, `src/app`)가 여기를 불러오는 곳은 한 군데뿐이어야 하고, 그 줄과 폴더를 지우면 깨끗이 빠집니다. `tests/boundaries.test.ts`가 확인합니다.

| 안 | 무엇 | 붙인 곳 |
| --- | --- | --- |
| `ruling/` | 재판소 안. 네 가지 답을 판결문처럼 한 장으로 정리하는 마무리 | `src/components/reply/step-finish.tsx` |
