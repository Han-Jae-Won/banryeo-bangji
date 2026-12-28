# 휴대폰 화면을 잰 값

`scripts/phone-check.mjs`가 Chromium으로 열어 잰 값입니다. 손으로 고치지 않습니다.

## 휴대폰 세 크기의 첫 화면

| 화면 | 옆으로 넘침 | 견적 문자 입력창이 끝나는 곳 | [빨간펜 받기]가 끝나는 곳 | [예시 보기]가 끝나는 곳 | 스크롤 없이 보임 | 버튼 높이 | 본문 글자 | 가장 낮은 명암비 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 360×740 | 0px | 496px | 556px | 700px | 예시 보기까지 | 52px | 16px | 5.7:1 |
| 390×844 | 0px | 496px | 556px | 680px | 예시 보기까지 | 52px | 16px | 5.7:1 |
| 430×932 | 0px | 461px | 521px | 645px | 예시 보기까지 | 52px | 16px | 5.7:1 |

## 첫 화면을 위에서부터 (390×844)

| 무엇 | 위에서 | 높이 | 폭 | 글자 | 스크롤 없이 |
| --- | --- | --- | --- | --- | --- |
| 제목 | 60px | 70px | 358px | Nanum Myeongjo 28px 800 | 보임 |
| 한 줄 설명 | 136px | 48px | 358px | Pretendard Variable 16px 400 | 보임 |
| 넣는 방법 고르기 | 240px | 52px | 310px | Pretendard Variable 16px 400 | 보임 |
| 견적 문자 입력창 | 304px | 192px | 310px | Pretendard Variable 16px 400 | 보임 |
| 빨간펜 받기 | 504px | 52px | 310px | Pretendard Variable 18px 700 | 보임 |
| 예시 견적으로 먼저 보기 | 624px | 56px | 310px | Pretendard Variable 14px 400 | 보임 |
| 예시 견적의 판정(상자) | 736px | 1894px | 358px | Pretendard Variable 16px 400 | 보임 |
| 예시의 이제 할 일 | 1609px | 1001px | 326px | Pretendard Variable 16px 400 | 아래 |
| 도시만 바꿔 물은 값(상자) | 3001px | 1083px | 358px | Pretendard Variable 16px 400 | 아래 |
| 이번 주 시세 변동(상자) | 2658px | 315px | 358px | Pretendard Variable 16px 400 | 아래 |
| 비교견적함 | 4112px | 264px | 358px | Pretendard Variable 16px 400 | 아래 |
| 다른 할 일 | 4404px | 360px | 358px | Pretendard Variable 16px 400 | 아래 |

## 화면 폭 여섯, 페이지 일곱

문장 속 링크는 글줄 높이를 따르므로 누르는 곳에서 뺐습니다.

| 화면 | 페이지 | 옆으로 넘침 | 누르는 곳 | 44px보다 낮은 곳 | 가장 작은 글자 |
| --- | --- | --- | --- | --- | --- |
| 320px 아주 작은 폰 | `/` | 없음 | 36곳 | 0곳 | 14px |
| 320px 아주 작은 폰 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 320px 아주 작은 폰 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 320px 아주 작은 폰 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 41곳 | 0곳 | 14px |
| 320px 아주 작은 폰 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 320px 아주 작은 폰 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 320px 아주 작은 폰 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
| 360px 작은 폰 | `/` | 없음 | 36곳 | 0곳 | 14px |
| 360px 작은 폰 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 360px 작은 폰 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 360px 작은 폰 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 41곳 | 0곳 | 14px |
| 360px 작은 폰 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 360px 작은 폰 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 360px 작은 폰 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
| 390px 기준 폰 | `/` | 없음 | 36곳 | 0곳 | 14px |
| 390px 기준 폰 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 390px 기준 폰 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 390px 기준 폰 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 41곳 | 0곳 | 14px |
| 390px 기준 폰 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 390px 기준 폰 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 390px 기준 폰 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
| 430px 큰 폰 | `/` | 없음 | 36곳 | 0곳 | 14px |
| 430px 큰 폰 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 430px 큰 폰 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 430px 큰 폰 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 41곳 | 0곳 | 14px |
| 430px 큰 폰 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 430px 큰 폰 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 430px 큰 폰 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
| 768px 태블릿 | `/` | 없음 | 35곳 | 0곳 | 14px |
| 768px 태블릿 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 768px 태블릿 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 768px 태블릿 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 40곳 | 0곳 | 14px |
| 768px 태블릿 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 768px 태블릿 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 768px 태블릿 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/` | 없음 | 35곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/week` | 없음 | 32곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/facts` | 없음 | 98곳 | 0곳 | 12px |
| 1280px 컴퓨터 | `/q/move-in-cleaning/busan?p=480000&n=30` | 없음 | 40곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/c/pest-control/daegu` | 없음 | 47곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/check` | 없음 | 14곳 | 0곳 | 14px |
| 1280px 컴퓨터 | `/c/pest-control/busan/세스코/reply` | 없음 | 1곳 | 0곳 | 14px |
