# 서울 도로 (클로드 · 차량/가로등은 codex)

지도(OpenStreetMap) 길 하나로 노면·차선·보도·고가·한강 다리·차량 경로·가로등을 모두 만든다. 큰길부터 이면 "~로"까지만 쓰고 골목은 뺀다.

W = 작업폴더(커밋 안 함), 저장소 최상위에서 실행:

1. `python -X utf8 tools/seoul/roads/prepare.py <osm 폴더> W`, `node tools/seoul/roads/extract_ground.cjs W/ground`, `node tools/seoul/roads/extract_keep_bridges.cjs <osm 폴더>`
2. `node tools/seoul/roads/build_network.mjs W/seoul_ways.json W/ground W/net.json` 후 `node tools/seoul/roads/rail_bridge.mjs` (철교를 열차 노선에 맞추고 `han-bridges.json` 을 앱 쪽으로 복사)
3. `node tools/seoul/roads/settle.mjs W/net.json W/ground` — 마디 높이 묶기, 12% 넘는 턱 풀기 (2번 직후 한 번만)
4. `node --max-old-space-size=8000 tools/seoul/roads/build_meshes.mjs W/net.json W/ground src/assets/roads`
   `hanriver-bridge-piers.json` 을 읽어 줄여서 다시 쓴다. 남길 다리를 바꾸려면 먼저 `build_bridge_piers.py` 로 원본을 되살릴 것.
   `node tools/seoul/roads/build_far_roads.mjs W/net.json` — 청크 밖 도로 자리에 바탕 집이 서지 않게
5. `node tools/seoul/roads/build_traffic.mjs W/net.json <열차·배가 든 기존 seoul-traffic.js> src/data/seoul-traffic.js`, 이어서 `snap_traffic.mjs W/net.json W/ground src/data/seoul-traffic.js`
6. 지형 이음새: `build_seams.mjs W/ground W/groundw` → `seams.json` (이후 3~5번은 W/groundw 로), 건물: `check_buildings.mjs W/net.json W/groundw src/assets/roads/building-fixes.json`
   도로를 깎다가 경계가 벌어진 곳: `check_cuts.mjs W/groundw` (`--write` 하면 그 둘레를 잘게 나눌 자리로 `fine.json` 에 보탬 → `build_seams` 부터 다시)
   `build_chunk_rects.mjs W/groundw` → `src/data/seoul-chunk-rects.js` (구역 네모. 모서리가 가까운 구역도 불러오게 하는 표)
7. 한 번에 검사: `FILES='^(?!city-|namsan|seoul)' node tools/seoul/roads/extract_ground.cjs W/other`, `node tools/qa/run_all.mjs W/net.json W/groundw W/seoul_ways.json W/other W/qa` → `W/qa/report.md` (도시·GLB·종류·좌표·측정값·심각도). 다른 도시는 덧씌우기 전 원본 GLB 기준.
8. 따로 검사: `check_surface.mjs W/net.json W/ground`, `check_traffic.mjs W/net.json src/data/seoul-traffic.js W/ground`

`extra-ways.json`: 기존 자료에 없던 OSM 길 — 방화대교 주변, 그리고 구역 사이 빈틈(마포대교 북단 등). 뒤쪽은 `add_missing_ways.mjs` 가 Overpass 응답에서 골라 넣음. `han-bridges.json` 의 `from` 은 모델이 원래 있던 틀린 자리, `rail` 은 찻길이 없는 철교.

앱 쪽은 `src/seoul-roads.js`. bin 을 다시 구우면 그 안의 `VER` 를 올린다. 기존 청크 GLB 는 고치지 않고 불러온 뒤에 바꿔 끼운다.
