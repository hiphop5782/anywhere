# 종묘 배치 자료

`build.py` 가 `src/data/jongmyo.js` 를 만듦 (전각 자리·담·나무). 모양은 `src/jongmyo.js`.

    python tools/seoul/jongmyo/build.py <network.json> <trails.f32>

- `osm-ways.json`, `osm-ring.json`: OpenStreetMap 윤곽을 서울 좌표(m)로 바꾼 것 (© OpenStreetMap contributors, ODbL)
- `network.json`: tools/seoul/roads 의 도로망(담이 찻길에 걸리는지 검사). `trails.f32`: 산책로 삼각형(나무가 길을 피함), 없어도 됨
