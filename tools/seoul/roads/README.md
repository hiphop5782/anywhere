# 서울 도로 (클로드 · 차량/가로등은 codex)

지도(OpenStreetMap) 길 하나로 노면·차선·보도·고가·한강 다리·차량 경로·가로등을 모두 만든다. 큰길부터 이면 "~로"까지만 쓰고 골목은 뺀다.

W = 작업폴더(커밋 안 함), 저장소 최상위에서 실행:

1. `python -X utf8 tools/seoul/roads/prepare.py <osm 폴더> W`, `node tools/seoul/roads/extract_ground.cjs W/ground`, `node tools/seoul/roads/extract_keep_bridges.cjs <osm 폴더>`
2. `node tools/seoul/roads/build_network.mjs W/seoul_ways.json W/ground W/net.json` 후 `han-bridges.json` 을 `src/assets/roads/` 로 복사
3. `node tools/seoul/roads/settle.mjs W/net.json W/ground` — 마디 높이 묶기, 12% 넘는 턱 풀기 (2번 직후 한 번만)
4. `node --max-old-space-size=8000 tools/seoul/roads/build_meshes.mjs W/net.json W/ground src/assets/roads`
   `hanriver-bridge-piers.json` 을 읽어 줄여서 다시 쓴다. 남길 다리를 바꾸려면 먼저 `build_bridge_piers.py` 로 원본을 되살릴 것.
5. `node tools/seoul/roads/build_traffic.mjs W/net.json <열차·배가 든 기존 seoul-traffic.js> src/data/seoul-traffic.js`, 이어서 `snap_traffic.mjs W/net.json W/ground src/data/seoul-traffic.js`
6. 검사: `check_surface.mjs W/net.json W/ground`, `check_traffic.mjs W/net.json src/data/seoul-traffic.js W/ground`

앱 쪽은 `src/seoul-roads.js`. bin 을 다시 구우면 그 안의 `VER` 를 올린다. 기존 청크 GLB 는 고치지 않고 불러온 뒤에 바꿔 끼운다.
