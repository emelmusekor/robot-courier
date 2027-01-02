# 로봇 택배 코딩

명령 블록으로 로봇을 움직여 택배를 배달하는 코딩 퍼즐 게임입니다. 순차, 반복, 선택, 함수를 30단계에 걸쳐 익힙니다.

로봇이 멈추면 지나온 길과 걸음이 지도 아래에 나옵니다. 화살표로 한 걸음씩 되감으면 그때 한 블록이 켜지고, 반복 블록에는 몇 번째인지, 만약 블록에는 예와 아니요가 나옵니다.

- 게임: https://emelmusekor.github.io/robot-courier/
- 선생님 화면: https://emelmusekor.github.io/robot-courier/teacher.html
- 한 단계만 열기: 주소 뒤에 `?stage=12`처럼 단계 번호를 붙입니다. 선생님 화면에서 단계를 고르면 이 주소와 QR 코드가 나옵니다.
- 대상: 초등 5~6학년 실과, 정보

## 파일

| 파일 | 내용 |
|---|---|
| `index.html`, `style.css` | 화면 |
| `game.js` | 화면과 조작 |
| `engine.js` | 로봇이 움직이는 규칙과 걸음마다의 기록 |
| `levels.js` | 단계별 지도 |
| `teacher.html` | 단계를 골라 보내는 선생님 화면 |
| `qr.js`, `LICENSE-qr.txt` | QR 코드를 그리는 코드와 그 라이선스(MIT) |

## 고치기

`index.html`을 브라우저에서 열면 바로 실행됩니다. 단계를 더하거나 바꿀 때는 `levels.js`를 고칩니다. main 브랜치에 올리면 위 주소에 반영됩니다.
