// Data-driven registry for curated 3D expansion waves (kr1 -> kr2 -> eu -> asia -> am -> mea)

const RAW_WAVE_CITIES = [
  // =========================================================================
  // KOREA WAVE 1 (kr1): Tongyeong, Sokcho, Mokpo, Incheon Wolmi, Jeju City
  // =========================================================================
  {
    wave: 'kr1',
    id: 'kr-tongyeong-gangguan',
    countryId: 'kr',
    city: '통영',
    country: '대한민국',
    name: '통영 강구안 · 동피랑 · 통영대교',
    emoji: '🐢',
    lat: 34.8375,
    lon: 128.4165,
    ground: 'harbor',
    desc: '🐢 동양의 나폴리 통영 — 강구안 거북선과 문화마당, 알록달록 동피랑 벽화마을·동포루, 국보 세병관, 하늘빛 통영대교와 한려수도 미륵산 케이블카가 항구를 감쌉니다.',
    realSizeM: 4300,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    tightCable: true,
    nightScenic: true,
    overview: { ox: 1180, oy: 230, oz: -180, tx: 360, ty: 24, tz: -460 },
    spots: [
      { id: 'tongyeong-gangguan', label: '🐢 강구안 거북선·문화마당', ox: 910, oy: 78, oz: -480, tx: 706, ty: 6, tz: -690, glow: { pick: [[706, -690]] } },
      { id: 'tongyeong-dongpirang', label: '🎨 동피랑 벽화마을·동포루', ox: 1180, oy: 112, oz: -720, tx: 993, ty: 38, tz: -928, glow: { pick: [[993, -928]] } },
      { id: 'tongyeong-sebyeonggwan', label: '🏯 삼도수군통제영 세병관', ox: 750, oy: 85, oz: -975, tx: 605, ty: 24, tz: -1142, glow: { pick: [[605, -1142]] } },
      { id: 'tongyeong-bridge', label: '🌉 통영대교·충무운하', ox: -775, oy: 125, oz: 965, tx: -1070, ty: 44, tz: 732, glow: { pick: [[-1070, 732]] } },
      { id: 'tongyeong-cablecar', label: '🚡 미륵산 한려수도 케이블카', ox: 640, oy: 195, oz: 1140, tx: 356, ty: 115, tz: 1398, glow: { paths: [{ p: [[796, 1215], [-85, 1580]], w: 12, cap: 18 }] } }
    ],
    i18n: {
      ko: {
        city: { title: '통영(Tongyeong)', subtitle: '한국의 나폴리 · 강구안 & 한려수도' },
        spots: {
          'tongyeong-gangguan': { name: '통영 강구안 · 거북선 군선', desc: '한산대첩의 역사 속에 강구안 문화마당 앞바다에 정박한 거북선과 어선 항구입니다.' },
          'tongyeong-dongpirang': { name: '동피랑 벽화마을 · 동포루', desc: '강구안 동쪽 비탈에 알록달록한 골목길과 통제영 동포루 누각이 어우러진 명소입니다.' },
          'tongyeong-sebyeonggwan': { name: '국보 세병관 (삼도수군통제영)', desc: '1605년 이경준 통제사가 세운 국보 제305호 목조 객사이자 통제영 본관입니다.' },
          'tongyeong-bridge': { name: '통영대교 · 충무운하', desc: '육지와 미륵도를 잇는 푸른 랭거 아치교와 야경 조명이 빛나는 해협입니다.' },
          'tongyeong-cablecar': { name: '한려수도 조망 케이블카', desc: '미륵산 정상을 향해 한려수도 다도해 상공을 가로지르는 해상·산악 케이블카입니다.' }
        }
      },
      en: {
        city: { title: 'Tongyeong', subtitle: 'Naples of Korea · Gangguan & Hallyeosudo' },
        spots: {
          'tongyeong-gangguan': { name: 'Gangguan Harbor · Turtle Ships', desc: 'Historic warship replicas anchored inside Tongyeong’s bustling fishing and plaza cove.' },
          'tongyeong-dongpirang': { name: 'Dongpirang Mural Village · Dongporu', desc: 'Colorful cliffside lanes crowned by the reconstructed Joseon eastern watch pavilion.' },
          'tongyeong-sebyeonggwan': { name: 'Sebyeonggwan Hall (Nat. Treasure)', desc: 'Monumental 1605 wooden headquarters pavilion of the Three Provinces Naval Command.' },
          'tongyeong-bridge': { name: 'Tongyeong Bridge · Chungmu Canal', desc: 'Sky-cyan tied-arch steel bridge spanning the narrow strait toward Mireukdo Island.' },
          'tongyeong-cablecar': { name: 'Mireuksan Ropeway', desc: 'Aerial gondola rising from Tongyeong foothills above archipelago ridges.' }
        }
      },
      ja: {
        city: { title: '統営 (Tongyeong)', subtitle: '韓国のナポリ · 亀甲船と東ピラン壁画村' },
        spots: {
          'tongyeong-gangguan': { name: '江口岸 · 亀甲船', desc: '歴史的な亀甲船が浮かぶ統営中心部の活気ある港湾広場です。' },
          'tongyeong-dongpirang': { name: '東ピラン壁画村 · 東砲楼', desc: '色鮮やかな急坂路地と朝鮮水軍の東砲楼が港を見下ろします。' },
          'tongyeong-sebyeonggwan': { name: '国宝 洗兵館 (三道水軍統制営)', desc: '1605年創建の朝鮮王朝海軍総司令部・大型木造客舎です。' },
          'tongyeong-bridge': { name: '統営大橋 · 忠武運河', desc: '本島と弥勒島を結ぶ空色の鋼アーチ橋です。' },
          'tongyeong-cablecar': { name: '閑麗水道 弥勒山ケーブルカー', desc: '多島海の絶景へ向かって登るロープウェイです。' }
        }
      }
    }
  },
  {
    wave: 'kr1',
    id: 'kr-sokcho-cheongcho',
    countryId: 'kr',
    city: '속초',
    country: '대한민국',
    name: '속초 청초호 · 아바이마을 · 엑스포타워',
    emoji: '🎡',
    lat: 38.2015,
    lon: 128.5915,
    ground: 'harbor',
    desc: '🎡 석호 청초호와 동해가 만나는 설악의 항구 도시 속초 — 73.4m 엑스포타워, 속초해변 대관람차 속초아이, 아바이마을 갯배와 설악·금강대교를 재현했어요.',
    realSizeM: 4300,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    wheel: true,
    nightScenic: true,
    overview: { ox: 820, oy: 245, oz: -320, tx: 50, ty: 26, tz: 340 },
    spots: [
      { id: 'sokcho-expotower', label: '🗼 속초 엑스포타워(73.4m)', ox: -500, oy: 135, oz: 880, tx: -704, ty: 52, tz: 1104, glow: { pick: [[-704, 1104]] } },
      { id: 'sokcho-eye', label: '🎡 속초아이 대관람차·해변', ox: 1198, oy: 105, oz: 970, tx: 1007, ty: 40, tz: 1176, glow: { pick: [[1007, 1176]] } },
      { id: 'sokcho-abai', label: '⛵ 아바이마을 갯배·설악·금강대교', ox: 410, oy: 98, oz: -305, tx: 120, ty: 16, tz: -100, glow: { pick: [[208, 132], [172, -335]] } },
      { id: 'sokcho-cheongchojeong', label: '🏯 청초정·청초호 호수공원', ox: -470, oy: 74, oz: 330, tx: -670, ty: 12, tz: 512, glow: { pick: [[-670, 512]] } },
      { id: 'sokcho-lighthouse', label: '🚨 속초 등대전망대·동명항', ox: 940, oy: 105, oz: -1155, tx: 768, ty: 34, tz: -1351, glow: { pick: [[768, -1351]] } }
    ],
    i18n: {
      ko: {
        city: { title: '속초(Sokcho)', subtitle: '청초호 석호 · 동해바다 & 아바이마을' },
        spots: {
          'sokcho-expotower': { name: '속초 엑스포타워 (73.4m)', desc: '청초호 남단에서 동해와 설악산 능선을 360도로 조망하는 사선 유리 전망탑입니다.' },
          'sokcho-eye': { name: '속초아이 대관람차 · 속초해변', desc: '국내 유일 해변 모래사장 바로 앞에 세워져 동해를 굽어보는 65m 관람차입니다.' },
          'sokcho-abai': { name: '아바이마을 갯배 · 설악·금강대교', desc: '중앙동과 청호동 수로를 인력으로 끄는 갯배와 나란히 선 붉은 쌍둥이 아치교입니다.' },
          'sokcho-cheongchojeong': { name: '청초정 · 청초호 호수', desc: '자연 석호 청초호 수면 위로 뻗은 해상 산책로 끝의 육각 전통 정자입니다.' },
          'sokcho-lighthouse': { name: '속초 등대전망대 · 동명항', desc: '동명항 방파제 위 해안 언덕에서 동해 어항을 지키는 백색 팔각 등대입니다.' }
        }
      },
      en: {
        city: { title: 'Sokcho', subtitle: 'Cheongcho Lagoon · East Sea & Abai Village' },
        spots: {
          'sokcho-expotower': { name: 'Sokcho Expo Tower (73.4m)', desc: 'Tilted triangular observation spire linking Cheongcho Lagoon and Seoraksan peaks.' },
          'sokcho-eye': { name: 'Sokcho Eye Beach Ferris Wheel', desc: 'Waterfront 65m observation wheel rising directly along Sokcho sandy beach.' },
          'sokcho-abai': { name: 'Abai Gaetbae Ferry · Seorak & Geumgang Bridges', desc: 'Hand-pulled cable barge channel beneath Sokcho’s twin crimson arch bridges.' },
          'sokcho-cheongchojeong': { name: 'Cheongchojeong Lakeside Pavilion', desc: 'Traditional hexagonal pavilion floating out on wooden boardwalk over the lagoon.' },
          'sokcho-lighthouse': { name: 'Sokcho Lighthouse · Dongmyeong Port', desc: 'Historic white coastal beacon overlooking the East Sea fishing breakwater.' }
        }
      },
      ja: {
        city: { title: '束草 (Sokcho)', subtitle: '青草湖 · 束草アイ観覧車とアバイ村' },
        spots: {
          'sokcho-expotower': { name: '束草エキスポタワー (73.4m)', desc: '青草湖畔から東海と雪岳山を一望する斜張ガラス展望塔です。' },
          'sokcho-eye': { name: '束草アイ大観覧車 · 海岸', desc: '白浜の正面に建ち東海を見下ろすビーチ大観覧車です。' },
          'sokcho-abai': { name: 'アバイ村ケッペ渡し船 · 雪岳/金剛大橋', desc: '赤アーチ双子橋の下をケーブル手漕ぎ船が行き交う名所水路です。' },
          'sokcho-cheongchojeong': { name: '青草亭 (水上六角楼閣)', desc: '自然ラグーン青草湖の桟橋先に佇む伝統東屋です。' },
          'sokcho-lighthouse': { name: '束草灯台展望台 · 東明港', desc: '東海の漁港と防波堤を見守る白亜の八角灯台です。' }
        }
      }
    }
  },
  {
    wave: 'kr1',
    id: 'kr-mokpo-yudal',
    countryId: 'kr',
    city: '목포',
    country: '대한민국',
    name: '목포 유달산 · 해상케이블카 · 목포대교',
    emoji: '🚠',
    lat: 34.7850,
    lon: 126.3700,
    ground: 'harbor',
    desc: '🚠 바위산 유달산과 다도해 관문 목포 — 3.23km 해상케이블카(북항~유달산~고하도)와 155m 해상 철탑, 학이 날아오르는 목포대교, 서산동 시화골목·근대역사거리를 담았어요.',
    realSizeM: 4500,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    tightCable: true,
    nightScenic: true,
    overview: { ox: 640, oy: 275, oz: 860, tx: -180, ty: 48, tz: 40 },
    spots: [
      { id: 'mokpo-cablecar', label: '🚠 유달산·목포 해상케이블카', ox: 810, oy: 245, oz: -110, tx: 451, ty: 165, tz: -319, glow: { paths: [{ p: [[2, -1605], [451, -319], [-848, 1177]], w: 12, cap: 18 }] } },
      { id: 'mokpo-bridge', label: '🌉 목포대교·고하도 해협', ox: -820, oy: 175, oz: 620, tx: -1420, ty: 72, tz: 240, glow: { pick: [[-1420, 240]] } },
      { id: 'mokpo-gohado', label: '⛵ 고하도 판옥선 전망대', ox: -720, oy: 98, oz: 985, tx: -985, ty: 18, tz: 787, glow: { pick: [[-985, 787]] } },
      { id: 'mokpo-modern', label: '🏛️ 근대역사관·서산동 시화골목', ox: 1295, oy: 82, oz: -125, tx: 1106, ty: 18, tz: -280, glow: { pick: [[1106, -280]] } }
    ],
    i18n: {
      ko: {
        city: { title: '목포(Mokpo)', subtitle: '유달산 기암 · 3.23km 해상케이블카' },
        spots: {
          'mokpo-cablecar': { name: '목포 해상케이블카 (북항~유달산~고하도)', desc: '북항에서 깎아지른 유달산 능선을 꺾어 고하도까지 바다를 건너는 3개 정류장 케이블카입니다.' },
          'mokpo-bridge': { name: '목포대교 (167.5m 쌍둥이 주탑)', desc: '목포 북항과 고하도를 두 마리 백학이 날아오르는 모습으로 잇는 사장교입니다.' },
          'mokpo-gohado': { name: '고하도 이충무공 유적 · 판옥선 전망대', desc: '명량대첩 이후 이순신 장군이 수군을 재건한 고하도의 거북·판옥선 형상 전망대입니다.' },
          'mokpo-modern': { name: '목포 근대역사관 · 서산동 시화골목', desc: '1900년 붉은 벽돌 구 일본영사관과 유달산 자락 바다 전망 계단 골목입니다.' }
        }
      },
      en: {
        city: { title: 'Mokpo', subtitle: 'Mt. Yudalsan · 3.23km Marine Cable Car' },
        spots: {
          'mokpo-cablecar': { name: 'Mokpo Marine Cable Car (Bukhang–Yudalsan–Gohado)', desc: '3-station scenic gondola crossing craggy Yudalsan summit and sweeping over the strait.' },
          'mokpo-bridge': { name: 'Mokpo Cable-Stayed Bridge (167.5m)', desc: 'Signature soaring white crane-wing twin pylons spanning Mokpo harbor mouth.' },
          'mokpo-gohado': { name: 'Gohado Panokseon Warship Observatory', desc: 'Stacked wooden Joseon flagship deck honoring Admiral Yi Sun-sin’s naval base.' },
          'mokpo-modern': { name: 'Mokpo Modern History Hall & Seosan-dong Alley', desc: '1900 red-brick neoclassical port landmark and hillside sea-view mural lanes.' }
        }
      },
      ja: {
        city: { title: '木浦 (Mokpo)', subtitle: '儒達山 · 3.23km海上ケーブルカーと木浦大橋' },
        spots: {
          'mokpo-cablecar': { name: '木浦海上ケーブルカー (北港〜儒達山〜高下島)', desc: '奇岩の山・儒達山で屈曲し155m支柱を経て海峡を渡る3駅ロープウェイです。' },
          'mokpo-bridge': { name: '木浦大橋 (白鶴ツインタワー)', desc: '飛翔する鶴の姿を模した主塔が印象的な木浦港の斜張橋です。' },
          'mokpo-gohado': { name: '高下島 板屋船展望台', desc: '李舜臣将軍の古戦場・高下島に建つ伝統軍船型の海岸展望楼です。' },
          'mokpo-modern': { name: '木浦近代歴史館 · 西山洞詩画路地', desc: '1900年築の赤煉瓦建築と港を見渡す山裾の階段路地です。' }
        }
      }
    }
  },
  {
    wave: 'kr1',
    id: 'kr-incheon-wolmi',
    countryId: 'kr',
    city: '인천',
    country: '대한민국',
    name: '인천 월미도 · 차이나타운 · 개항장',
    emoji: '🏮',
    lat: 37.4745,
    lon: 126.6095,
    ground: 'harbor',
    desc: '🏮 한국 근대 개항의 무대 인천 — 월미도 테마파크 대관람차·하이퍼드롭·월미바다열차, 붉은 패루가 늘어선 차이나타운과 송월동 동화마을, 자유공원·제물포구락부까지 생생합니다.',
    realSizeM: 4100,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    wheel: true,
    nightScenic: true,
    overview: { ox: -860, oy: 260, oz: -780, tx: -220, ty: 32, tz: 140 },
    spots: [
      { id: 'wolmi-themepark', label: '🎡 월미테마파크 대관람차·바다열차', ox: -1355, oy: 105, oz: 155, tx: -1150, ty: 40, tz: 344, glow: { pick: [[-1150, 344]] } },
      { id: 'wolmi-observatory', label: '🔭 월미산 전망대·서해 낙조', ox: -160, oy: 185, oz: 740, tx: -370, ty: 115, tz: 545, glow: { pick: [[-370, 545]] } },
      { id: 'incheon-chinatown', label: '🏮 차이나타운 패루·공자계단', ox: 685, oy: 88, oz: 85, tx: 865, ty: 24, tz: -95, glow: { pick: [[774, 13], [885, -112], [901, -139]] } },
      { id: 'incheon-openport', label: '🏛️ 개항장 제물포구락부·자유공원', ox: 1365, oy: 110, oz: 145, tx: 1185, ty: 38, tz: -22, glow: { pick: [[1152, -17], [1233, -31]] } }
    ],
    i18n: {
      ko: {
        city: { title: '인천 월미·개항장(Incheon)', subtitle: '월미도 · 차이나타운 · 근대 개항 역사거리' },
        spots: {
          'wolmi-themepark': { name: '월미테마파크 대관람차 · 하이퍼드롭', desc: '서해 바다 바로 앞 월미 문화의 거리를 수놓는 대관람차와 모노레일 바다열차입니다.' },
          'wolmi-observatory': { name: '월미산 유리 전망대 · 서해', desc: '월미산 정상에서 인천항 갑문과 내항, 영종도 해역을 굽어보는 전망타워입니다.' },
          'incheon-chinatown': { name: '인천 차이나타운 패루 거리', desc: '선린문·중화루 등 화려한 붉은 패루와 계단 골목이 이어지는 대한민국 최대 차이나타운입니다.' },
          'incheon-openport': { name: '인천 개항장 · 제물포구락부 · 자유공원', desc: '1883년 개항 이후의 벽돌 근대 건축물과 홍예문, 응봉산 맥아더 장군 동상입니다.' }
        }
      },
      en: {
        city: { title: 'Incheon Harbor', subtitle: 'Wolmido Island · Chinatown & Opening Port' },
        spots: {
          'wolmi-themepark': { name: 'Wolmi Theme Park Wheel & Monorail', desc: 'Seaside Ferris wheel, 70m drop tower, and elevated Wolmi Sea Train loop.' },
          'wolmi-observatory': { name: 'Mt. Wolmi Glass Observatory', desc: 'Hilltop panoramic lookout tower surveying Incheon Inner Harbor and West Sea islands.' },
          'incheon-chinatown': { name: 'Incheon Chinatown Paifang Gates', desc: 'Vermilion ceremonial Chinese archways crowning hillside terraced streets above the station.' },
          'incheon-openport': { name: 'Opening Port · Jemulpo Club · Jayu Park', desc: 'Preserved 1883 red-brick diplomatic heritage halls beside Hongyemun stone arch.' }
        }
      },
      ja: {
        city: { title: '仁川 月尾・開港場 (Incheon)', subtitle: '月尾島 · 中華街牌楼と近代開港街' },
        spots: {
          'wolmi-themepark': { name: '月尾テーマパーク大観覧車・海列車', desc: '海辺の文化通りを象徴する大観覧車と高架モノレールです。' },
          'wolmi-observatory': { name: '月尾山 ガラス展望台', desc: '月尾島山頂から仁川内港と西海を見晴らす展望塔です。' },
          'incheon-chinatown': { name: '仁川チャイナタウン 牌楼通り', desc: '鮮烈な朱塗りの牌楼門が丘の階段街を飾る中華街です。' },
          'incheon-openport': { name: '仁川開港場 · 済物浦倶楽部', desc: '1883年開港当時の赤煉瓦洋館と自由公園の丘です。' }
        }
      }
    }
  },
  {
    wave: 'kr1',
    id: 'kr-jeju-city',
    countryId: 'kr',
    city: '제주시',
    country: '대한민국',
    name: '제주시 용두암 · 탑동 · 동문시장',
    emoji: '🐉',
    lat: 33.5145,
    lon: 126.5255,
    ground: 'harbor',
    desc: '🐉 현무암 해안과 천년 탐라의 중심 제주시 — 거친 파도 위 용두암과 용연 구름다리, 조선 제주목 관아·관덕정, 탑동 해변광장, 지붕 아케이드가 뻗은 칠성로·동문시장을 만날 수 있어요.',
    realSizeM: 3700,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    skipInfill: true,
    nightScenic: true,
    overview: { ox: -680, oy: 225, oz: -790, tx: -360, ty: 24, tz: 0 },
    spots: [
      { id: 'jeju-yongduam', label: '🐉 용두암·용연 구름다리', ox: -1350, oy: 75, oz: -290, tx: -1160, ty: 14, tz: -115, glow: { pick: [[-1254, -171], [-1032, -42]] } },
      { id: 'jeju-gwandeokjeong', label: '🏯 관덕정·제주목 관아', ox: -255, oy: 72, oz: 195, tx: -348, ty: 22, tz: 98, glow: { pick: [[-372, 128], [-323, 68]] } },
      { id: 'jeju-chilseong', label: '🛍️ 칠성로·동문시장 아케이드', ox: -60, oy: 95, oz: 295, tx: 110, ty: 22, tz: 110, glow: { paths: [{ p: [[10, 0], [272, 277]], w: 10, cap: 16 }] } },
      { id: 'jeju-tapdong', label: '⛵ 탑동 해변광장·공연장', ox: 65, oy: 75, oz: -550, tx: -119, ty: 16, tz: -380, glow: { pick: [[-119, -380]] } }
    ],
    i18n: {
      ko: {
        city: { title: '제주시(Jeju City)', subtitle: '용두암 · 제주목 관아 · 칠성로 & 동문' },
        spots: {
          'jeju-yongduam': { name: '용두암 · 용연 계곡 구름다리', desc: '용암 바위 용두암과 현무암 협곡 위 붉은 빛이 감도는 용연 현수교입니다.' },
          'jeju-gwandeokjeong': { name: '보물 관덕정 · 제주목 관아', desc: '1448년 세워진 제주 최고(最古) 목조건축 관덕정과 탐라 행정 관아 복원지입니다.' },
          'jeju-chilseong': { name: '칠성로 보행자거리 · 동문재래시장', desc: '유리 아케이드 캐노피 아래 상점과 향토 시장이 살아 숨 쉬는 제주 원도심 거리입니다.' },
          'jeju-tapdong': { name: '탑동 해변광장 · 야외공연장', desc: '시원한 방파제 산책로와 돛단배 아치 지붕이 바다와 어우러진 시민 광장입니다.' }
        }
      },
      en: {
        city: { title: 'Jeju City', subtitle: 'Yongduam Rock · Mokgwana & Old Town' },
        spots: {
          'jeju-yongduam': { name: 'Yongduam Dragon Rock · Yongyeon Bridge', desc: 'Volcanic basalt sea stack sculpted by surf beside the canyon suspension bridge.' },
          'jeju-gwandeokjeong': { name: 'Gwandeokjeong Pavilion · Jeju Mokgwana', desc: 'Oldest standing 1448 timber military hall and restored Joseon governor compound.' },
          'jeju-chilseong': { name: 'Chilseong-ro · Dongmun Market Arcade', desc: 'Covered pedestrian shopping streets and traditional island bazaar.' },
          'jeju-tapdong': { name: 'Tapdong Seawall Plaza & Amphitheater', desc: 'Curving basalt coastal esplanade crowned with a bright white sail-arch shell.' }
        }
      },
      ja: {
        city: { title: '済州市 (Jeju City)', subtitle: '龍頭岩 · 済州牧官衙と七星路商店街' },
        spots: {
          'jeju-yongduam': { name: '龍頭岩 · 龍淵吊り橋', desc: '荒波に削られた玄武岩の龍頭岩と渓谷を跨ぐ観光吊り橋です。' },
          'jeju-gwandeokjeong': { name: '観徳亭 · 済州牧官衙', desc: '1448年創建の済州最古の木造亭閣と朝鮮時代の地方官庁群です。' },
          'jeju-chilseong': { name: '七星路アーケード · 東門市場', desc: 'ガラス屋根の歩行者専用通りと活気ある伝統市場です。' },
          'jeju-tapdong': { name: '塔洞海辺広場 · 野外音楽堂', desc: '玄武岩の防波堤遊歩道と帆型の白亜アーチステージが海に映えます。' }
        }
      }
    }
  },

  // =========================================================================
  // KOREA WAVE 2 (kr2): Gunsan, Geoje Geoga, Danyang, Suncheon Bay, Ulleungdo
  // =========================================================================
  {
    wave: 'kr2',
    id: 'kr-gunsan-modern',
    countryId: 'kr',
    city: '군산',
    country: '대한민국',
    name: '군산 시간여행마을 · 진포해양 · 경암철길',
    emoji: '🚂',
    lat: 35.9862,
    lon: 126.7202,
    ground: 'harbor',
    desc: '🚂 1930년대 근대 항구 군산 — 금강 하구 진포해양테마공원 퇴역 군함, 붉은 벽돌 1908 구 군산세관, 일본식 가옥·동국사와 집 사이 기차가 지나는 경암동 철길마을을 재현했어요.',
    realSizeM: 4400,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    trad: true,
    overview: { ox: -420, oy: 240, oz: -280, tx: -580, ty: 20, tz: -460 },
    spots: [
      { id: 'gunsan-jinpo', label: '⚓ 진포해양공원 군함·부잔교', ox: -195, oy: 78, oz: -790, tx: -374, ty: 10, tz: -595, glow: { pick: [[-334, -605], [-416, -616]] } },
      { id: 'gunsan-customs', label: '🏛️ 구 군산세관 본관 (1908)', ox: -640, oy: 65, oz: -730, tx: -794, ty: 10, tz: -585, glow: { pick: [[-794, -585]] } },
      { id: 'gunsan-hirotsu', label: '🏮 신흥동 일본식가옥 · 동국사', ox: -965, oy: 82, oz: -225, tx: -1155, ty: 12, tz: -35, glow: { pick: [[-1252, -4], [-1061, -173], [-1142, 371]] } },
      { id: 'gunsan-gyeongam', label: '🚂 경암동 철길마을', ox: 1170, oy: 52, oz: 585, tx: 1384, ty: 8, tz: 535, glow: { pick: [[1384, 535]] } }
    ],
    i18n: {
      ko: {
        city: { title: '군산(Gunsan)', subtitle: '근대문화유산 · 진포해양공원 & 경암철길' },
        spots: {
          'gunsan-jinpo': { name: '진포해양테마공원 위봉함·부잔교', desc: '고려 말 진포대첩을 기념해 금강 하구 물 위에 전시한 퇴역 상륙함·초계함 공원입니다.' },
          'gunsan-customs': { name: '구 군산세관 본관 (사적)', desc: '1908년 독일인이 설계하고 붉은 벽돌·구리 돔으로 지은 호남 최초의 서양식 근대 건축물입니다.' },
          'gunsan-hirotsu': { name: '신흥동 일본식 가옥 · 초원사진관 · 동국사', desc: '일제강점기 목조 저택과 8월의 크리스마스 촬영지, 국내 유일 일본식 사찰 동국사가 이어집니다.' },
          'gunsan-gyeongam': { name: '경암동 철길마을', desc: '페이퍼코리아 폐철로를 양옆 알록달록 낡은 판잣집들이 바짝 스치며 감싸는 골목 명소입니다.' }
        }
      },
      en: {
        city: { title: 'Gunsan', subtitle: '1930s Modern Heritage · Jinpo Harbor & Rail Alley' },
        spots: {
          'gunsan-jinpo': { name: 'Jinpo Maritime Park Warships', desc: 'Decommissioned landing ship and corvette moored off the Geum River estuary pier.' },
          'gunsan-customs': { name: 'Old Gunsan Customs House (1908)', desc: 'Red-brick Belgian Romanesque customs hall crowned with copper roof turrets.' },
          'gunsan-hirotsu': { name: 'Sinheung-dong Hirotsu House & Dongguksa', desc: 'Preserved colonial timber residence, Chowon Photo Studio, and Japanese-style temple.' },
          'gunsan-gyeongam': { name: 'Gyeongam-dong Railroad Village', desc: 'Colorful trackside cottages hugging a narrow-gauge industrial railway line.' }
        }
      },
      ja: {
        city: { title: '群山 (Gunsan)', subtitle: '近代時間旅行村 · 鎮浦海洋公園と京岩鉄道村' },
        spots: {
          'gunsan-jinpo': { name: '鎮浦海洋テーマ公園 退役軍艦', desc: '錦江河口の水上に展示された退役揚陸艦・哨戒艦と浮桟橋です。' },
          'gunsan-customs': { name: '旧群山税関本館 (1908)', desc: '1908年築の赤煉瓦と銅板ドーム屋根を持つ近代洋風建築です。' },
          'gunsan-hirotsu': { name: '新興洞日本式家屋 · 東国寺', desc: '旧広津家屋・草原写真館・日本曹洞宗様式の大雄殿が残る一帯です。' },
          'gunsan-gyeongam': { name: '京岩洞 鉄道村', desc: '線路の両側に色とりどりの古い家々が密集して並ぶ名所です。' }
        }
      }
    }
  },
  {
    wave: 'kr2',
    id: 'kr-geoje-bridge',
    countryId: 'kr',
    city: '거제',
    country: '대한민국',
    name: '거제 거가대교 · 저도 · 매미성',
    emoji: '🌉',
    lat: 34.9928,
    lon: 128.7303,
    ground: 'harbor',
    desc: '🌉 거제와 부산 가덕도를 잇는 8.2km 거가대교 — 바다 위 3주탑·2주탑 다이아몬드 사장교와 중죽도 해저침매터널 입구, 남해 바위 절벽 위 화강암 성채 매미성을 웅장하게 담았어요.',
    realSizeM: 11200,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    overview: { ox: 1280, oy: 420, oz: -1650, tx: 650, ty: 65, tz: -2590 },
    spots: [
      { id: 'geoje-geoga-west', label: '🌉 거가대교 3주탑 사장교', ox: 340, oy: 195, oz: -2190, tx: -137, ty: 68, tz: -2752, glow: { pick: [[-137, -2752]] } },
      { id: 'geoje-geoga-east', label: '🗼 거가대교 2주탑 · 침매터널', ox: 2540, oy: 225, oz: -1940, tx: 2083, ty: 75, tz: -2498, glow: { pick: [[2083, -2498]] } },
      { id: 'geoje-maemiseong', label: '🏰 장목 매미성 해안 요새', ox: -2060, oy: 85, oz: 2510, tx: -2300, ty: 18, tz: 2736, glow: { pick: [[-2300, 2736]] } }
    ],
    i18n: {
      ko: {
        city: { title: '거제 거가대교(Geoje)', subtitle: '8.2km 해상교량 · 해저침매터널 & 매미성' },
        spots: {
          'geoje-geoga-west': { name: '거가대교 서측 3주탑 사장교', desc: '저도와 대죽도 사이 대한해협을 지탱하는 커브형 3주탑 백색 사장교 구간입니다.' },
          'geoje-geoga-east': { name: '거가대교 2주탑 · 중죽도 침매터널 입구', desc: '158m 거대 다이아몬드 주탑을 지나 해저 침매터널로 내려가는 해상 경관입니다.' },
          'geoje-maemiseong': { name: '거제 장목 매미성', desc: '태풍 매미 피해 뒤 시민 백순삼 씨가 바닷가 화강암 블록을 수십 년간 쌓아 올린 해안 성채입니다.' }
        }
      },
      en: {
        city: { title: 'Geoje (Geoga Bridge)', subtitle: '8.2km Sea Crossing · Submerged Tunnel & Maemiseong' },
        spots: {
          'geoje-geoga-west': { name: 'Geoga Bridge 3-Pylon Cable-Stayed Span', desc: 'Three-tower white diamond cable-stayed bridge arching toward Jeodo Island.' },
          'geoje-geoga-east': { name: 'Geoga 2-Pylon Span & Tunnel Portal', desc: 'Twin 158m diamond towers descending onto the Jungjukdo immersed sea tunnel.' },
          'geoje-maemiseong': { name: 'Maemiseong Seaside Granite Fortress', desc: 'Hand-built coastal granite ramparts terraced over dark rocky coves.' }
        }
      },
      ja: {
        city: { title: '巨済 巨加大橋 (Geoje)', subtitle: '8.2km海上斜張橋 · 海底沈埋トンネル & 蝉城' },
        spots: {
          'geoje-geoga-west': { name: '巨加大橋 3主塔斜張橋', desc: '猪島海峡を横断する3本主塔の白い斜張橋区間です。' },
          'geoje-geoga-east': { name: '巨加大橋 2主塔 · 沈埋トンネル入口', desc: '158mのダイヤモンド主塔を越えて海底トンネルへ潜る絶景です。' },
          'geoje-maemiseong': { name: '巨済 蝉城 (メミソン)', desc: '海辺の岩礁に花崗岩を積み上げて築かれたロマンチックな海岸要塞です。' }
        }
      }
    }
  },
  {
    wave: 'kr2',
    id: 'kr-danyang-dodamsambong',
    countryId: 'kr',
    city: '단양',
    country: '대한민국',
    name: '단양 도담삼봉 · 고수대교 · 만천하스카이워크',
    emoji: '⛰️',
    lat: 36.9900,
    lon: 128.3515,
    ground: 'mountain',
    desc: '⛰️ 남한강 카르스트 명승 단양 — 강 한복판에 솟은 도담삼봉과 삼봉정, 천연 석회암 무지개다리 석문, 90m 절벽 위 만천하 나선형 스카이워크와 붉은 아치 상진대교를 재현했어요.',
    realSizeM: 5000,
    isOcean: false,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    trad: true,
    overview: { ox: -220, oy: 265, oz: -780, tx: -690, ty: 24, tz: -1160 },
    spots: [
      { id: 'danyang-dodamsambong', label: '⛰️ 도담삼봉 · 삼봉정 정자', ox: -450, oy: 78, oz: -910, tx: -682, ty: 16, tz: -1123, glow: { pick: [[-682, -1123]] } },
      { id: 'danyang-seokmun', label: '🪨 석문 천연 석회암 아치', ox: -510, oy: 165, oz: -1330, tx: -711, ty: 108, tz: -1515, glow: { pick: [[-711, -1515]] } },
      { id: 'danyang-skywalk', label: '🔭 만천하 스카이워크 전망대', ox: -790, oy: 245, oz: 820, tx: -1047, ty: 185, tz: 1063, glow: { pick: [[-1047, 1063]] } },
      { id: 'danyang-sangjin', label: '🌉 남한강 상진대교 붉은 아치', ox: -310, oy: 95, oz: 820, tx: -565, ty: 28, tz: 1035, glow: { pick: [[-565, 1035]] } }
    ],
    i18n: {
      ko: {
        city: { title: '단양(Danyang)', subtitle: '도담삼봉 · 석문 & 남한강 만천하 절벽' },
        spots: {
          'danyang-dodamsambong': { name: '명승 도담삼봉 · 삼봉정', desc: '정도전의 호 삼봉에서 유래한 남한강 한가운데 솟은 세 석회암 봉우리와 정자입니다.' },
          'danyang-seokmun': { name: '단양 석문 (명승 제45호)', desc: '카르스트 석회암 동굴이 붕괴하며 강변 절벽에 형성된 동양 최대급 천연 돌다리입니다.' },
          'danyang-skywalk': { name: '만천하 스카이워크 알 전망대', desc: '남한강 수면 90m 절벽 위 나선형 경사로를 따라 강 위로 돌출된 말굽형 유리 전망대입니다.' },
          'danyang-sangjin': { name: '단양 상진대교 아치', desc: '단양읍 강변도로와 남한강 협곡을 붉은 쌍둥이 아치로 가로지르는 교량입니다.' }
        }
      },
      en: {
        city: { title: 'Danyang', subtitle: 'Dodamsambong Peaks · Seokmun & Skywalk' },
        spots: {
          'danyang-dodamsambong': { name: 'Dodamsambong Three Peaks & Pavilion', desc: 'Three karst limestone spires crowned by Sambongjeong emerging directly from the Namhan River.' },
          'danyang-seokmun': { name: 'Seokmun Natural Stone Arch', desc: 'Colossal karst limestone natural cliff archway overlooking the river bend.' },
          'danyang-skywalk': { name: 'Mancheonha Spiral Skywalk', desc: 'Helical steel ramp tower projecting a cantilevered deck over the gorge.' },
          'danyang-sangjin': { name: 'Sangjin Vermilion Arch Bridge', desc: 'Twin red-arch river crossing linking Mancheonha Ridge to Danyang town.' }
        }
      },
      ja: {
        city: { title: '丹陽 (Danyang)', subtitle: '嶋潭三峰 · 石門と満天下スカイウォーク' },
        spots: {
          'danyang-dodamsambong': { name: '嶋潭三峰 · 三峰亭', desc: '南漢江の中流にそびえる三つの石灰岩峰と中央の朝鮮風亭子です。' },
          'danyang-seokmun': { name: '丹陽 石門', desc: '石灰岩洞窟の名残で崖に架かる東洋屈指の天然石アーチ橋です。' },
          'danyang-skywalk': { name: '満天下スカイウォーク', desc: '川面90mの断崖から螺旋スロープとガラス展望デッキが張り出します。' },
          'danyang-sangjin': { name: '上津大橋 赤アーチ', desc: '南漢江の渓谷を渡る鮮やかな朱色の双子アーチ橋です。' }
        }
      }
    }
  },
  {
    wave: 'kr2',
    id: 'kr-suncheon-bay',
    countryId: 'kr',
    city: '순천',
    country: '대한민국',
    name: '순천만 국가정원 · 호수정원 · 꿈의다리',
    emoji: '🌿',
    lat: 34.9285,
    lon: 127.5095,
    ground: 'garden',
    desc: '🌿 대한민국 제1호 국가정원 순천만 — 찰스 젱스가 설계한 봉화언덕 나선형 잔디 조형과 호수정원, 동천을 가로지르는 꿈의 다리 모자이크 터널과 습지센터·식물원 돔을 구현했어요.',
    realSizeM: 3100,
    isOcean: false,
    overseas: false,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipBoat: true,
    overview: { ox: 120, oy: 225, oz: 540, tx: -110, ty: 22, tz: 30 },
    spots: [
      { id: 'suncheon-bonghwa', label: '🌿 봉화언덕·순천 호수정원', ox: -55, oy: 105, oz: 265, tx: -320, ty: 24, tz: 15, glow: { pick: [[-296, -22], [-389, 155]] } },
      { id: 'suncheon-dreambridge', label: '🌈 동천 꿈의다리·야간조명', ox: 430, oy: 68, oz: 260, tx: 251, ty: 14, tz: 91, glow: { pick: [[251, 91]] } },
      { id: 'suncheon-eco', label: '🏛️ 순천만 에코 습지센터', ox: 140, oy: 75, oz: 125, tx: -43, ty: 14, tz: -51, glow: { pick: [[-43, -51]] } },
      { id: 'suncheon-botanical', label: '🪴 국가정원 유리온실 식물원', ox: 855, oy: 78, oz: 155, tx: 1044, ty: 16, tz: -36, glow: { pick: [[1044, -36]] } }
    ],
    i18n: {
      ko: {
        city: { title: '순천(Suncheon)', subtitle: '순천만 국가정원 · 호수정원 & 꿈의다리' },
        spots: {
          'suncheon-bonghwa': { name: '순천 호수정원 · 봉화언덕', desc: '순천을 에워싼 산세를 본떠 세계적 정원가 찰스 젱스가 빚은 나선형 대지 정원입니다.' },
          'suncheon-dreambridge': { name: '순천 꿈의 다리 (강익중 미술관)', desc: '세계 어린이들의 꿈 그림 타일 14만 점이 덮인 동천 횡단 갤러리 다리입니다.' },
          'suncheon-eco': { name: '순천만 에코지오 습지센터', desc: '유선형 지붕이 동천 물결과 어우러지는 국가정원 서측 핵심 방문자 홀입니다.' },
          'suncheon-botanical': { name: '국가정원 식물원 유리돔', desc: '동측 정원의 시크릿가든과 연결된 대형 온실 유리 아치 돔입니다.' }
        }
      },
      en: {
        city: { title: 'Suncheon Bay', subtitle: 'National Garden · Lake Hill & Bridge of Dreams' },
        spots: {
          'suncheon-bonghwa': { name: 'Suncheon Lake Garden & Bonghwa Spiral Hill', desc: 'Charles Jencks’ swirling emerald landform sculpture inspired by surrounding peaks.' },
          'suncheon-dreambridge': { name: 'Bridge of Dreams Mosaic Gallery', desc: 'Enclosed Dongcheon Stream footbridge clad in vibrant illuminated tile artworks.' },
          'suncheon-eco': { name: 'Suncheonman Wetland Eco Center', desc: 'Curved copper-and-glass exhibition pavilion anchoring the west garden plaza.' },
          'suncheon-botanical': { name: 'Botanical Conservatory Dome', desc: 'Grand glazed tropical arboretum in the eastern garden quarter.' }
        }
      },
      ja: {
        city: { title: '順天湾 (Suncheon)', subtitle: '順天湾国家庭園 · 湖水庭園と夢の橋' },
        spots: {
          'suncheon-bonghwa': { name: '烽火の丘 · 順天湖水庭園', desc: '世界的な造園家チャールズ・ジェンクスが手掛けた螺旋状の芝生丘と湖水庭園です。' },
          'suncheon-dreambridge': { name: '順天 夢の橋 (アートギャラリー橋)', desc: '東川を跨ぐ色彩モザイク壁画の歩行者用ギャラリー橋です。' },
          'suncheon-eco': { name: '順天湾湿地エコツーリズム館', desc: '流線型の屋根が特徴の国家庭園の主要パビリオンです。' },
          'suncheon-botanical': { name: '国家庭園 植物園ガラスドーム', desc: '東側エリアにそびえる大型ガラス温室です。' }
        }
      }
    }
  },
  {
    wave: 'kr2',
    id: 'kr-ulleung-dodong',
    countryId: 'kr',
    city: '울릉도',
    country: '대한민국',
    name: '울릉도 도동항 · 촛대바위 · 독도전망대 케이블카',
    emoji: '🚠',
    lat: 37.4885,
    lon: 130.9105,
    ground: 'harbor',
    desc: '🚠 동해의 화산섬 울릉도 — 가파른 화산 협곡을 오르는 독도전망대 케이블카, 기암절벽 행남등대 해안산책로와 도동항 여객선 터미널, 저동 촛대바위와 쌍둥이 방파제 등대를 담았어요.',
    realSizeM: 3100,
    isOcean: true,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    tightCable: true,
    nightScenic: true,
    trad: true,
    overview: { ox: 690, oy: 345, oz: 1090, tx: 100, ty: 85, tz: 540 },
    spots: [
      { id: 'ulleung-cablecar', label: '🚡 독도전망대 케이블카 (망향봉)', ox: -310, oy: 365, oz: 495, tx: -650, ty: 220, tz: 780, glow: { paths: [{ p: [[-809, 621], [-489, 944]], w: 12, cap: 18 }] } },
      { id: 'ulleung-dodong', label: '🚢 도동항 여객선부두·협곡마을', ox: 390, oy: 72, oz: 660, tx: 185, ty: 10, tz: 800, glow: { pick: [[130, 815], [235, 785]] } },
      { id: 'ulleung-haengnam', label: '🚨 행남등대·해안절벽 길', ox: 1060, oy: 135, oz: 320, tx: 877, ty: 76, tz: 164, glow: { pick: [[877, 164]] } },
      { id: 'ulleung-jeodong', label: '🗿 저동항 촛대바위·방파제 등대', ox: 690, oy: 75, oz: -240, tx: 384, ty: 24, tz: -660, glow: { pick: [[384, -456], [347, -901], [413, -1031]] } }
    ],
    i18n: {
      ko: {
        city: { title: '울릉도(Ulleungdo)', subtitle: '도동항 · 촛대바위 & 독도전망대 케이블카' },
        spots: {
          'ulleung-cablecar': { name: '독도전망대 망향봉 케이블카', desc: '약수공원에서 망향봉 정상 능선을 넘어 독도 방향 동해를 굽어보는 산악 케이블카입니다.' },
          'ulleung-dodong': { name: '울릉도 도동항 · 여객선 터미널', desc: '가파른 현무암 V자 협곡 입구에 둥지를 튼 울릉도의 심장부 관문 항구입니다.' },
          'ulleung-haengnam': { name: '행남등대 · 행남 해안산책로', desc: '도동항에서 주상절리 해안 벼랑을 따라 오르는 백색 8각 해안 등대입니다.' },
          'ulleung-jeodong': { name: '저동항 촛대바위 · 쌍둥이 방파제', desc: '파도를 맞는 바위 기둥 촛대바위와 백·적 등대가 어우러진 울릉 최대 어항입니다.' }
        }
      },
      en: {
        city: { title: 'Ulleungdo Island', subtitle: 'Dodong Harbor · Chotdaebawi & Dokdo Cable Car' },
        spots: {
          'ulleung-cablecar': { name: 'Dokdo Observatory Cable Car', desc: 'Mountain gondola ascending steep volcanic canyon cliffs to Manghyangbong Peak.' },
          'ulleung-dodong': { name: 'Dodong Canyon Harbor & Ferry Quay', desc: 'Dramatic volcanic gorge gateway port nestled between precipitous sea cliffs.' },
          'ulleung-haengnam': { name: 'Haengnam Cliffside Lighthouse', desc: 'White octagonal beacon atop basalt coastal cliffs above Dodong Cove.' },
          'ulleung-jeodong': { name: 'Jeodong Chotdaebawi Pinnacle & Breakwater', desc: 'Volcanic candlestick sea stack guarding Ulleungdo’s twin-beacon fishing bay.' }
        }
      },
      ja: {
        city: { title: '鬱陵島 (Ulleungdo)', subtitle: '道洞港 · ろうそく岩と独島展望台ケーブルカー' },
        spots: {
          'ulleung-cablecar': { name: '望郷峰 展望台ケーブルカー', desc: '薬水公園から急峻な火山尾根を登り東海岸を見下ろすロープウェイです。' },
          'ulleung-dodong': { name: '道洞港 フェリーターミナル', desc: '切り立つ玄武岩V字渓谷の玄関口に広がる鬱陵島の中心港です。' },
          'ulleung-haengnam': { name: '杏南灯台 · 海岸散策路', desc: '断崖の柱状節理の上に建つ白亜の八角灯台です。' },
          'ulleung-jeodong': { name: '苧洞港 ろうそく岩 · 防波堤', desc: '波打ち際の奇岩ろうそく岩と紅白の防波堤灯台が並ぶ漁港です。' }
        }
      }
    }
  },

  // =========================================================================
  // EUROPE WAVE (eu): Venice, Prague, Istanbul, Athens, Berlin, Amsterdam
  // =========================================================================
  {
    wave: 'eu',
    id: 'eu-venice-sanmarco',
    countryId: 'it',
    city: '베네치아',
    country: '이탈리아',
    name: '베네치아 산마르코 광장 · 리알토 다리 · 대운하',
    emoji: '🚤',
    lat: 45.4360,
    lon: 12.3375,
    ground: 'harbor',
    desc: '🚤 아드리아해의 수상 도시 베네치아 — 98.6m 산마르코 종탑·황금빛 대성당·두칼레 궁전, 대운하를 가로지르는 대리석 리알토 다리와 살루테 성당, 곤돌라 물길을 3D로 담았어요.',
    realSizeM: 2800,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -220, oy: 220, oz: 680, tx: 60, ty: 24, tz: 180 },
    spots: [
      { id: 'venice-sanmarco', label: '🔔 산마르코 광장·종탑·두칼레', ox: -35, oy: 105, oz: 355, tx: 165, ty: 28, tz: 185, glow: { pick: [[118, 216], [171, 162], [217, 189]] } },
      { id: 'venice-rialto', label: '🌉 대운하 리알토 다리', ox: -290, oy: 78, oz: -65, tx: -123, ty: 14, tz: -229, glow: { pick: [[-123, -229]] } },
      { id: 'venice-salute', label: '⛪ 산타 마리아 델라 살루테', ox: -395, oy: 95, oz: 420, tx: -216, ty: 24, tz: 607, glow: { pick: [[-216, 607]] } },
      { id: 'venice-sangiorgio', label: '🏝️ 산 조르조 마조레 섬', ox: 255, oy: 95, oz: 550, tx: 493, ty: 26, tz: 726, glow: { pick: [[493, 726]] } }
    ],
    i18n: {
      ko: {
        city: { title: '베네치아(Venice)', subtitle: '산마르코 광장 · 리알토 다리 & 아드리아 라군' },
        spots: {
          'venice-sanmarco': { name: '산마르코 광장 · 대성당 · 종탑 (98.6m)', desc: '황금 모자이크 5돔 대성당과 붉은 벽돌 종탑, 분홍빛 대리석 두칼레 궁전이 어우러진 세계에서 가장 아름다운 응접실입니다.' },
          'venice-rialto': { name: '리알토 다리 (Ponte di Rialto)', desc: '베네치아 대운하 S자 곡선을 가로지르는 순백의 이스트리아 대리석 아치교입니다.' },
          'venice-salute': { name: '산타 마리아 델라 살루테 성당', desc: '대운하 어귀에 장엄한 바로크 흰 소용돌이 볼류트와 거대한 돔을 얹은 기념 성당입니다.' },
          'venice-sangiorgio': { name: '산 조르조 마조레 성당 · 종탑', desc: '라군 건너편 팔라디오의 고전 대리석 파사드와 붉은 종탑이 빛나는 수도원 섬입니다.' }
        }
      },
      en: {
        city: { title: 'Venice', subtitle: 'Piazza San Marco · Rialto Bridge & Grand Canal' },
        spots: {
          'venice-sanmarco': { name: 'St. Mark’s Basilica, Campanile & Doge’s Palace', desc: 'Iconic five-domed basilica, 98.6m brick bell tower, and Gothic pink marble palace.' },
          'venice-rialto': { name: 'Rialto Bridge (Grand Canal)', desc: 'Iconic white Istrian-stone single arch spanning the bend of the Grand Canal.' },
          'venice-salute': { name: 'Basilica di Santa Maria della Salute', desc: 'Baroque octagonal crown with sweeping scrolled buttresses at the canal entrance.' },
          'venice-sangiorgio': { name: 'San Giorgio Maggiore Island', desc: 'Palladian white marble church and brick campanile facing the lagoon.' }
        }
      },
      ja: {
        city: { title: 'ヴェネツィア (Venice)', subtitle: 'サン・マルコ広場 · リアルト橋と大運河' },
        spots: {
          'venice-sanmarco': { name: 'サン・マルコ寺院 · 鐘楼 · ドゥカーレ宮殿', desc: '5つの丸屋根と高さ98.6mの鐘楼、桃色大理石の宮殿が水辺に並びます。' },
          'venice-rialto': { name: 'リアルト橋 (大運河)', desc: '白亜の大理石で架けられた大運河の象徴的アーチ橋です。' },
          'venice-salute': { name: 'サンタ・マリア・デッラ・サルーテ聖堂', desc: '大運河の玄関口にそびえる優美なバロック大聖堂です。' },
          'venice-sangiorgio': { name: 'サン・ジョルジョ・マッジョーレ島', desc: 'ラグーン越しに広場を望むパラディオ様式の聖堂と鐘楼の島です。' }
        }
      }
    }
  },
  {
    wave: 'eu',
    id: 'eu-prague-charles',
    countryId: 'cz',
    city: '프라하',
    country: '체코',
    name: '프라하 카를교 · 프라하 성 · 구시가지 광장',
    emoji: '🏰',
    lat: 50.0875,
    lon: 14.4115,
    ground: 'city',
    desc: '🏰 백탑의 도시 프라하 — 블타바강을 건너는 중세 석조 카를교와 양끝 고딕 탑, 언덕 위 프라하 성·성 비투스 대성당, 천문시계·틴 성당 쌍둥이 첨탑이 붉은 지붕 위에 솟아납니다.',
    realSizeM: 3000,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -160, oy: 265, oz: 690, tx: -120, ty: 38, tz: 20 },
    spots: [
      { id: 'prague-charles', label: '🌉 카를교·고딕 교량탑', ox: -210, oy: 88, oz: 345, tx: -63, ty: 14, tz: 101, glow: { pick: [[-63, 101], [145, 146]] } },
      { id: 'prague-oldtown', label: '🕰️ 구시가지 천문시계·틴 성당', ox: 525, oy: 110, oz: 235, tx: 725, ty: 32, tz: 25, glow: { pick: [[658, 58], [796, -22]] } },
      { id: 'prague-castle', label: '🏰 프라하 성·성 비투스 대성당', ox: -480, oy: 195, oz: -140, tx: -740, ty: 98, tz: -380, glow: { pick: [[-782, -373], [-694, -390]] } },
      { id: 'prague-petrin', label: '🗼 페트르진 전망탑', ox: -900, oy: 235, oz: 640, tx: -1168, ty: 155, tz: 442, glow: { pick: [[-1168, 442]] } }
    ],
    i18n: {
      ko: {
        city: { title: '프라하(Prague)', subtitle: '카를교 · 프라하 성 & 구시가지 천문시계' },
        spots: {
          'prague-charles': { name: '카를교 (Karlův most) & 교량탑', desc: '1357년 착공된 16아치 사암 석조 다리와 양 끝을 지키는 고딕 교량탑, 30성인 조각상 열주입니다.' },
          'prague-oldtown': { name: '구시가지 광장 · 천문시계 · 틴 성당', desc: '중세 1410년 천문시계탑과 검은 쌍둥이 첨탑이 솟은 틴 성모마리아 성당 광장입니다.' },
          'prague-castle': { name: '프라하 성 · 성 비투스 대성당', desc: '블타바강 서편 언덕 위 세계 최대 고성 단지와 96m 구리 첨탑의 대성당입니다.' },
          'prague-petrin': { name: '페트르진 전망 타워', desc: '에펠탑을 본떠 페트르진 언덕 정상에 세워진 철골 전망탑입니다.' }
        }
      },
      en: {
        city: { title: 'Prague', subtitle: 'Charles Bridge · Prague Castle & Old Town Square' },
        spots: {
          'prague-charles': { name: 'Charles Bridge & Gothic Towers', desc: '14th-century stone multi-arch bridge guarded by medieval gate towers across the Vltava.' },
          'prague-oldtown': { name: 'Old Town Clock & Týn Twin Spires', desc: 'Medieval astronomical clock tower opposite the soaring black Gothic spires of Týn Church.' },
          'prague-castle': { name: 'Prague Castle & St. Vitus Cathedral', desc: 'Hilltop royal palace fortress crowned by the copper-spired Gothic cathedral.' },
          'prague-petrin': { name: 'Petřín Lookout Tower', desc: 'Steel lattice observation tower rising above Petřín Park ridge.' }
        }
      },
      ja: {
        city: { title: 'プラハ (Prague)', subtitle: 'カレル橋 · プラハ城と旧市街天文時計' },
        spots: {
          'prague-charles': { name: 'カレル橋 · 橋塔', desc: 'ヴルタヴァ川に架かる14世紀の石造アーチ橋とゴシック様式の橋門塔です。' },
          'prague-oldtown': { name: '旧市街広場 · 天文時計 · ティーン教会', desc: '中世から時を刻む天文時計塔と特徴的な黒の双尖塔が向かい合います。' },
          'prague-castle': { name: 'プラハ城 · 聖ヴィート大聖堂', desc: '丘の上に広がる古城群と96mの尖塔を誇る大聖堂です。' },
          'prague-petrin': { name: 'ペトシーン展望台', desc: 'エッフェル塔を模して丘の上に建てられた鉄骨展望塔です。' }
        }
      }
    }
  },
  {
    wave: 'eu',
    id: 'eu-istanbul-bosphorus',
    countryId: 'tr',
    city: '이스탄불',
    country: '튀르키예',
    name: '이스탄불 아야 소피아 · 블루 모스크 · 갈라타 타워',
    emoji: '🕌',
    lat: 41.0155,
    lon: 28.9785,
    ground: 'harbor',
    desc: '🕌 두 대륙을 잇는 이스탄불 — 금각만을 마주한 테라코타 대돔 아야 소피아와 6개 미나렛의 블루 모스크, 톱카프 궁전, 건너편 원통형 갈라타 타워와 갈라타 대교 야경을 구현했어요.',
    realSizeM: 3440,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -690, oy: 285, oz: 450, tx: -80, ty: 45, tz: -120 },
    spots: [
      { id: 'istanbul-hagiasophia', label: '🕌 아야 소피아·블루 모스크', ox: 590, oy: 195, oz: 710, tx: -35, ty: 58, tz: 920, glow: { pick: [[113, 768], [-165, 1065]] } },
      { id: 'istanbul-galata', label: '🗼 갈라타 타워(Galata Kulesi)', ox: -610, oy: 145, oz: -910, tx: -361, ty: 74, tz: -1128, glow: { pick: [[-361, -1128]] } },
      { id: 'istanbul-bridge', label: '🌉 금각만 갈라타 대교', ox: -200, oy: 92, oz: -290, tx: -446, ty: 12, tz: -505, glow: { pick: [[-446, -505]] } },
      { id: 'istanbul-topkapi', label: '🏰 톱카프 궁전 언덕', ox: 660, oy: 145, oz: 120, tx: 433, ty: 68, tz: 342, glow: { pick: [[433, 342]] } }
    ],
    i18n: {
      ko: {
        city: { title: '이스탄불(Istanbul)', subtitle: '아야 소피아 · 술탄아흐메트 & 갈라타 금각만' },
        spots: {
          'istanbul-hagiasophia': { name: '아야 소피아 · 술탄아흐메트(블루) 모스크', desc: '동로마와 오스만의 1,500년 역사가 4개·6개의 미나렛과 거대한 납빛 돔으로 마주 선 성지입니다.' },
          'istanbul-galata': { name: '갈라타 타워 (Galata Kulesi)', desc: '1348년 제노바인들이 금각만 북쪽 언덕에 세운 원통 석탑과 원뿔형 슬레이트 지붕입니다.' },
          'istanbul-bridge': { name: '갈라타 대교 · 금각만 유람선', desc: '구시가지 에미뇌뉘와 신시가지 카라쾨이를 잇는 복층 도개교와 해협 페리입니다.' },
          'istanbul-topkapi': { name: '톱카프 궁전 (Topkapı Sarayı)', desc: '보스포루스 해협과 마르마라해가 합류하는 곶을 굽어보는 오스만 술탄의 정궁입니다.' }
        }
      },
      en: {
        city: { title: 'Istanbul', subtitle: 'Hagia Sophia · Blue Mosque & Golden Horn' },
        spots: {
          'istanbul-hagiasophia': { name: 'Hagia Sophia & Blue Mosque', desc: 'Great Byzantine imperial dome and six-minaret Ottoman mosque crowning the historic peninsula.' },
          'istanbul-galata': { name: 'Galata Tower', desc: '1348 cylindrical stone Genoese watchtower crowned by a conical slate spire.' },
          'istanbul-bridge': { name: 'Galata Bridge · Golden Horn', desc: 'Double-decked Golden Horn crossing lined with waterfront lanterns and ferries.' },
          'istanbul-topkapi': { name: 'Topkapı Imperial Palace', desc: 'Ottoman sultans’ hilltop complex overlooking the confluence of the Bosphorus.' }
        }
      },
      ja: {
        city: { title: 'イスタンブール (Istanbul)', subtitle: 'アヤソフィア · ブルーモスクとガラタ塔' },
        spots: {
          'istanbul-hagiasophia': { name: 'アヤソフィア · ブルーモスク', desc: 'ビザンティンとオスマン帝国の大ドームとミナレットが歴史半島に並び立ちます。' },
          'istanbul-galata': { name: 'ガラタ塔', desc: '金角湾を見下ろす1348年築の円筒石造塔と円錐屋根のランドマークです。' },
          'istanbul-bridge': { name: 'ガラタ橋 · 金角湾', desc: '旧市街と新市街を結ぶ二層構造の跳開橋と連絡船が往来します。' },
          'istanbul-topkapi': { name: 'トプカプ宮殿', desc: 'ボスポラス海峡を望む丘に建つオスマントルコの帝国宮殿です。' }
        }
      }
    }
  },
  {
    wave: 'eu',
    id: 'eu-athens-acropolis',
    countryId: 'gr',
    city: '아테네',
    country: '그리스',
    name: '아테네 아크로폴리스 · 파르테논 신전 · 제우스 신전',
    emoji: '🏛️',
    lat: 37.9735,
    lon: 23.7275,
    ground: 'city',
    desc: '🏛️ 고대 그리스 문명의 심장 아테네 — 석회암 아크로폴리스 정상 위 대리석 파르테논 신전과 에레크테이온·프로필라이아 성문, 남쪽 경사의 헤로데스 아티쿠스 음악당과 제우스 신전까지 재현했어요.',
    realSizeM: 2800,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -360, oy: 245, oz: 620, tx: -70, ty: 95, tz: 210 },
    spots: [
      { id: 'athens-parthenon', label: '🏛️ 아크로폴리스 파르테논 신전', ox: -245, oy: 165, oz: 405, tx: -65, ty: 108, tz: 195, glow: { pick: [[-62, 204], [-69, 148]] } },
      { id: 'athens-odeon', label: '🎭 헤로데스 아티쿠스 음악당', ox: -410, oy: 130, oz: 495, tx: -265, ty: 64, tz: 265, glow: { pick: [[-236, 278], [-324, 230]] } },
      { id: 'athens-museum', label: '🏢 신 아크로폴리스 박물관', ox: -120, oy: 105, oz: 740, tx: 70, ty: 44, tz: 545, glow: { pick: [[70, 545]] } },
      { id: 'athens-zeus', label: '🪨 올림피아 제우스 신전 유적', ox: 685, oy: 98, oz: 645, tx: 499, ty: 42, tz: 462, glow: { pick: [[499, 462]] } }
    ],
    i18n: {
      ko: {
        city: { title: '아테네(Athens)', subtitle: '아크로폴리스 · 파르테논 신전 & 플라카 지구' },
        spots: {
          'athens-parthenon': { name: '파르테논 신전 · 에레크테이온', desc: '기원전 447년 펜텔리콘 대리석 도리아식 열주로 세워진 고대 그리스 최고의 신전입니다.' },
          'athens-odeon': { name: '헤로데스 아티쿠스 음악당 · 프로필라이아', desc: '아크로폴리스 서남쪽 절벽을 파내어 세운 고대 로마 반원형 석조 야외극장입니다.' },
          'athens-museum': { name: '아크로폴리스 박물관', desc: '상층 유리 파르테논 갤러리가 언덕 위 신전과 정확한 각도로 평행을 이루는 현대 박물관입니다.' },
          'athens-zeus': { name: '올림피아 제우스 신전', desc: '높이 17m 코린트식 대리석 원주들이 우뚝 선 아테네 최대 규모 고대 신전 유적입니다.' }
        }
      },
      en: {
        city: { title: 'Athens', subtitle: 'Acropolis · Parthenon & Classical Citadel' },
        spots: {
          'athens-parthenon': { name: 'Parthenon & Erechtheion', desc: 'Fifth-century BC Doric Pentelic marble colonnade crowning the limestone Acropolis plateau.' },
          'athens-odeon': { name: 'Odeon of Herodes Atticus & Propylaea', desc: 'Semicircular Roman stone amphitheater carved into the rocky southwestern Acropolis slope.' },
          'athens-museum': { name: 'Acropolis Museum', desc: 'Cantilevered glass Parthenon gallery aligned with the ancient summit temple.' },
          'athens-zeus': { name: 'Temple of Olympian Zeus', desc: 'Monumental 17-meter Corinthian marble columns rising beside Hadrian’s Gate.' }
        }
      },
      ja: {
        city: { title: 'アテネ (Athens)', subtitle: 'アクロポリス · パルテノン神殿と遺跡群' },
        spots: {
          'athens-parthenon': { name: 'パルテノン神殿 · エレクテイオン', desc: '標高150mの石灰岩の丘に建つドリス式大理石柱列の古代ギリシャ神殿です。' },
          'athens-odeon': { name: 'ヘロデス・アティコス音楽堂 · プロピュライア', desc: 'アクロポリスの岩壁南斜面に築かれた半円形のローマ円形劇場です。' },
          'athens-museum': { name: 'アクロポリス博物館', desc: '山頂の神殿と同角度で最上階ガラスギャラリーを配置した現代博物館です。' },
          'athens-zeus': { name: 'オリンピア・ゼウス神殿', desc: '高さ17mのコリント式巨大円柱がそびえる古代アテネ最大級の神殿遺跡です。' }
        }
      }
    }
  },
  {
    wave: 'eu',
    id: 'eu-berlin-brandenburg',
    countryId: 'de',
    city: '베를린',
    country: '독일',
    name: '베를린 브란덴부르크 문 · 국회의사당 · TV타워',
    emoji: '🦅',
    lat: 52.5180,
    lon: 13.3945,
    ground: 'city',
    desc: '🦅 슈프레강 중심 미테의 베를린 — 승리의 여신 콰드리가가 얹힌 브란덴부르크 문과 빛나는 유리 돔 국회의사당, 청록색 구리 돔 베를린 대성당, 368m TV타워 구체를 생생하게 구현했어요.',
    realSizeM: 3600,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -620, oy: 310, oz: 690, tx: -180, ty: 45, tz: 20 },
    spots: [
      { id: 'berlin-brandenburg', label: '🏛️ 브란덴부르크 문 (Brandenburger Tor)', ox: -905, oy: 78, oz: 280, tx: -1138, ty: 18, tz: 192, glow: { pick: [[-1138, 192]] } },
      { id: 'berlin-reichstag', label: '🌐 독일 연방의회 유리 돔', ox: -1020, oy: 105, oz: 120, tx: -1246, ty: 34, tz: -66, glow: { pick: [[-1246, -66]] } },
      { id: 'berlin-dom', label: '⛪ 베를린 대성당·박물관 섬', ox: 225, oy: 112, oz: 95, tx: 438, ty: 38, tz: -120, glow: { pick: [[438, -120]] } },
      { id: 'berlin-fernsehturm', label: '🗼 베를린 TV타워 (368m)', ox: 1490, oy: 265, oz: -420, tx: 730, ty: 155, tz: -215, glow: { pick: [[1011, -314]] } }
    ],
    i18n: {
      ko: {
        city: { title: '베를린(Berlin)', subtitle: '브란덴부르크 문 · 국회의사당 & TV타워' },
        spots: {
          'berlin-brandenburg': { name: '브란덴부르크 문 · 파리 광장', desc: '12개 도리아식 사암 기둥 위에 4두 마차 콰드리가 청동상이 빛나는 베를린 통일의 상징입니다.' },
          'berlin-reichstag': { name: '독일 연방의사당 (Reichstag)', desc: '노먼 포스터가 설계한 투명 유리 돔 내부 나선형 경사로가 야경에 불을 밝히는 의사당입니다.' },
          'berlin-dom': { name: '베를린 대성당 (Berliner Dom)', desc: '슈프레강 박물관 섬의 웅장한 청록 구리 돔과 4개 코너 첨탑의 바로크 대성당입니다.' },
          'berlin-fernsehturm': { name: '베를린 TV 타워 (Fernsehturm, 368m)', desc: '알렉산더 광장에 우뚝 솟은 은빛 전망 구체와 368m 첨탑의 독일 최고 건축물입니다.' }
        }
      },
      en: {
        city: { title: 'Berlin', subtitle: 'Brandenburg Gate · Reichstag & Fernsehturm' },
        spots: {
          'berlin-brandenburg': { name: 'Brandenburg Gate (Quadriga)', desc: 'Twelve Doric sandstone columns crowned by the bronze four-horse chariot facing Unter den Linden.' },
          'berlin-reichstag': { name: 'Reichstag & Foster Glass Dome', desc: 'Neorenaissance Parliament building topped with a glowing transparent spiral-ramp glass dome.' },
          'berlin-dom': { name: 'Berlin Cathedral (Museum Island)', desc: 'Monumental verdigris-copper central dome flanked by four lantern cupolas beside the Spree.' },
          'berlin-fernsehturm': { name: 'Berliner Fernsehturm (368m)', desc: 'Iconic silver-sphere telecommunications needle overlooking Alexanderplatz.' }
        }
      },
      ja: {
        city: { title: 'ベルリン (Berlin)', subtitle: 'ブランデンブルク門 · 連邦議事堂とテレビ塔' },
        spots: {
          'berlin-brandenburg': { name: 'ブランデンブルク門 (クアドリガ)', desc: '12本の砂岩列柱と4頭立て馬車像がウンター・デン・リンデンに面して建つ統一の象徴です。' },
          'berlin-reichstag': { name: 'ドイツ連邦議事堂 ガラスドーム', desc: '内部の螺旋スロープが夜に浮かび上がる透明なガラスドームを戴く議事堂です。' },
          'berlin-dom': { name: 'ベルリン大聖堂 (博物館島)', desc: '緑青色の大ドームと四隅の小ドームがシュプレー川沿いに堂々とそびえます。' },
          'berlin-fernsehturm': { name: 'ベルリンテレビ塔 (368m)', desc: 'アレクサンダー広場に立つ銀色の展望球体を持つドイツ最高の超高層塔です。' }
        }
      }
    }
  },
  {
    wave: 'eu',
    id: 'eu-amsterdam-canals',
    countryId: 'nl',
    city: '암스테르담',
    country: '네덜란드',
    name: '암스테르담 담 광장 · 운하 지구 · 마허레 다리',
    emoji: '🚲',
    lat: 52.3740,
    lon: 4.8940,
    ground: 'harbor',
    desc: '🚲 북유럽의 베네치아 암스테르담 — 담 광장 왕궁·신교회와 85m 베스테르케르크 황금 왕관 첨탑, 붉은 벽돌 중앙역, 암스텔강 백색 도개교 마허레 다리와 NEMO 구리 선박 박물관을 담았어요.',
    realSizeM: 3400,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -490, oy: 265, oz: 660, tx: -60, ty: 24, tz: -40 },
    spots: [
      { id: 'amsterdam-dam', label: '👑 담 광장 왕궁·신교회·기념탑', ox: 120, oy: 88, oz: 310, tx: -120, ty: 24, tz: 75, glow: { pick: [[-182, 96], [-21, 132]] } },
      { id: 'amsterdam-westerkerk', label: '🔔 베스테르케르크(85m 황금 왕관탑)', ox: -455, oy: 105, oz: 155, tx: -678, ty: 44, tz: -54, glow: { pick: [[-678, -54]] } },
      { id: 'amsterdam-centraal', label: '🚂 암스테르담 중앙역 (Centraal)', ox: 210, oy: 98, oz: -260, tx: 440, ty: 24, tz: -497, glow: { pick: [[440, -497]] } },
      { id: 'amsterdam-magere', label: '🌉 암스텔강 마허레 다리 야경', ox: 380, oy: 72, oz: 960, tx: 568, ty: 12, tz: 1160, glow: { pick: [[568, 1160]] } },
      { id: 'amsterdam-nemo', label: '🚢 NEMO 과학박물관·동쪽 항구', ox: 995, oy: 85, oz: 210, tx: 1231, ty: 22, tz: 16, glow: { pick: [[1231, -16]] } }
    ],
    i18n: {
      ko: {
        city: { title: '암스테르담(Amsterdam)', subtitle: '담 광장 · 반원형 운하 지구 & 중앙역' },
        spots: {
          'amsterdam-dam': { name: '담 광장 암스테르담 왕궁 · 신교회 · 기념탑', desc: '1648년 지어진 사암 왕궁과 고딕 신교회, 22m 자유기념 오벨리스크가 둘러싼 심장부입니다.' },
          'amsterdam-westerkerk': { name: '베스테르케르크 (Westerkerk) · 안네 프랑크의 집', desc: '프린센 운하 변에 우뚝 서서 합스부르크 황금 왕관을 쓴 85m 네덜란드 르네상스 종탑입니다.' },
          'amsterdam-centraal': { name: '암스테르담 중앙역', desc: 'IJ 만을 등진 네오 르네상스 양식 붉은 벽돌 쌍둥이 시계탑과 유리 철도 아치 홀입니다.' },
          'amsterdam-magere': { name: '마허레 다리 (Magere Brug)', desc: '암스텔강 위 수백 개의 조명이 반사되는 백색 목조 이중 도개교입니다.' },
          'amsterdam-nemo': { name: 'NEMO 과학박물관', desc: '렌초 피아노가 설계해 IJ 터널 위에서 뱃머리처럼 솟아오른 청록 구리 선체 건축물입니다.' }
        }
      },
      en: {
        city: { title: 'Amsterdam', subtitle: 'Dam Square · Canal Ring & Centraal Station' },
        spots: {
          'amsterdam-dam': { name: 'Royal Palace · Nieuwe Kerk · National Monument', desc: 'Sandstone Baroque palace, Gothic church spire, and white travertine obelisk framing Dam Square.' },
          'amsterdam-westerkerk': { name: 'Westerkerk Tower (85m) & Prinsengracht', desc: 'Brick-and-stone bell tower crowned by the blue and gold Imperial Crown beside Anne Frank’s house.' },
          'amsterdam-centraal': { name: 'Amsterdam Centraal Station', desc: '1889 Gothic-Renaissance red-brick railway facade with twin clock towers and glazed train shed.' },
          'amsterdam-magere': { name: 'Magere Brug (Skinny Bridge)', desc: 'Slender white-painted double-leaf wooden drawbridge sparkling over the Amstel River.' },
          'amsterdam-nemo': { name: 'NEMO Science Museum', desc: 'Renzo Piano’s inclined green-copper ship prow jutting from the Oosterdok harbor.' }
        }
      },
      ja: {
        city: { title: 'アムステルダム (Amsterdam)', subtitle: 'ダム広場 · 環状運河とマヘレの跳ね橋' },
        spots: {
          'amsterdam-dam': { name: 'ダム広場 王宮 · 新教会 · 戦没者慰霊塔', desc: '17世紀の砂岩王宮と高さ22mの白亜オベリスクが広場を囲みます。' },
          'amsterdam-westerkerk': { name: '西教会 (Westerkerk) · プリンセン運河', desc: '黄金の帝国冠を頂く高さ85mのオランダ・ルネサンス様式の鐘塔です。' },
          'amsterdam-centraal': { name: 'アムステルダム中央駅', desc: '東京駅のモデルともされる赤煉瓦の双塔とガラス屋根の駅舎です。' },
          'amsterdam-magere': { name: 'マヘレの跳ね橋 (アムステル川)', desc: '夜になると無数の電球が川面に映える白い木造の二重跳ね橋です。' },
          'amsterdam-nemo': { name: 'NEMO科学博物館', desc: '港へ迫り出す緑青銅板張りの巨大な船首型建築です。' }
        }
      }
    }
  },

  // =========================================================================
  // ASIA WAVE (asia): Shanghai, Beijing, Bangkok, Hanoi, Kuala Lumpur, Fukuoka
  // =========================================================================
  {
    wave: 'asia',
    id: 'cn-shanghai-bund',
    countryId: 'cn',
    city: '상하이',
    country: '중국',
    name: '상하이 와이탄 · 동방명주 · 상하이타워(632m)',
    emoji: '🏙️',
    lat: 31.2365,
    lon: 121.4985,
    ground: 'city',
    desc: '🏙️ 황푸강을 사이에 두고 동서양이 교차하는 상하이 — 632m 나선형 상하이타워와 SWFC·진마오, 세 개의 진주 구체를 얹은 동방명주, 와이탄 세관 시계탑과 와이바이두 철교 야경을 구현했어요.',
    realSizeM: 3400,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -620, oy: 410, oz: 590, tx: 140, ty: 185, tz: -140 },
    spots: [
      { id: 'shanghai-lujiazui', label: '🏙️ 루자쭈이 3대 마천루 (632m)', ox: -610, oy: 435, oz: 120, tx: 325, ty: 265, tz: 5, glow: { pick: [[267, 107], [428, -10], [275, -85]] } },
      { id: 'shanghai-pearl', label: '🔮 동방명주 TV타워 (468m)', ox: -790, oy: 240, oz: -220, tx: -308, ty: 185, tz: -601, glow: { pick: [[-308, -601]] } },
      { id: 'shanghai-bund', label: '🕰️ 와이탄 세관·와이바이두 철교', ox: -490, oy: 175, oz: -1240, tx: -1225, ty: 38, tz: -660, glow: { pick: [[-1245, -237], [-1215, -981]] } }
    ],
    i18n: {
      ko: {
        city: { title: '상하이(Shanghai)', subtitle: '루자쭈이 마천루 · 동방명주 & 와이탄 야경' },
        spots: {
          'shanghai-lujiazui': { name: '상하이타워 (632m) · SWFC · 진마오타워', desc: '120도 회전 상승하는 632m 상하이타워와 병따개 모양 글로벌금융센터, 아르데코 진마오타워의 초고층 스카이라인입니다.' },
          'shanghai-pearl': { name: '동방명주 방송탑 (468m)', desc: '푸둥 강변 세 개의 붉은 진주 구체가 황푸강에 반사되는 상하이의 상징 타워입니다.' },
          'shanghai-bund': { name: '와이탄 세관 시계탑 · 와이바이두 다리', desc: '황푸강 서안 만국건축박람군과 쑤저우허 입구의 강철 트러스 와이바이두 다리입니다.' }
        }
      },
      en: {
        city: { title: 'Shanghai', subtitle: 'Lujiazui Supertalls · Oriental Pearl & The Bund' },
        spots: {
          'shanghai-lujiazui': { name: 'Shanghai Tower (632m), SWFC & Jin Mao', desc: 'Twisting spiral glass megatall beside the bottle-opener World Financial Center and Art Deco tower.' },
          'shanghai-pearl': { name: 'Oriental Pearl TV Tower (468m)', desc: 'Tripod concrete columns supporting glowing ruby-pink futuristic observation spheres.' },
          'shanghai-bund': { name: 'The Bund Customs House & Waibaidu Bridge', desc: 'Neoclassical clocktower waterfront and riveted 1907 steel truss bridge.' }
        }
      },
      ja: {
        city: { title: '上海 (Shanghai)', subtitle: '陸家嘴超高層群 · 東方明珠塔と外灘' },
        spots: {
          'shanghai-lujiazui': { name: '上海中心 (632m) · 環球金融 · 金茂大厦', desc: '螺旋状にねじれる632m超高層ビルと浦東三大タワーのスカイラインです。' },
          'shanghai-pearl': { name: '東方明珠電視塔 (468m)', desc: '三脚柱と鮮烈な赤い大小の球体が黄浦江に映える上海の象徴です。' },
          'shanghai-bund': { name: '外灘 税関時計台 · 外白渡橋', desc: '重厚な歴史建築群と蘇州河河口の鉄骨トラス橋が並びます。' }
        }
      }
    }
  },
  {
    wave: 'asia',
    id: 'cn-beijing-forbidden',
    countryId: 'cn',
    city: '베이징',
    country: '중국',
    name: '베이징 자금성 · 천안문 광장 · 경산공원',
    emoji: '🏯',
    lat: 39.9145,
    lon: 116.3910,
    ground: 'city',
    desc: '🏯 천년의 황실 중축선 베이징 — 백색 대리석 삼단 월대 위 황금 기와 태화전과 5봉루 오문, 천안문과 인민영웅기념비·정양문, 경산 만춘정까지 황실 도시를 일직선으로 펼쳤어요.',
    realSizeM: 3900,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    trad: true,
    skipInfill: true,
    overview: { ox: -280, oy: 320, oz: 960, tx: 0, ty: 38, tz: -40 },
    spots: [
      { id: 'beijing-taihe', label: '👑 자금성 태화전 (금와 정전)', ox: -180, oy: 95, oz: 75, tx: -18, ty: 24, tz: -147, glow: { pick: [[-18, -147]] } },
      { id: 'beijing-wumen', label: '🏯 자금성 오문(午門)·해자', ox: 140, oy: 82, oz: 455, tx: 0, ty: 20, tz: 246, glow: { pick: [[0, 246]] } },
      { id: 'beijing-tiananmen', label: '🏛️ 천안문·광장·정양문 축선', ox: 290, oy: 115, oz: 1220, tx: 10, ty: 22, tz: 880, glow: { pick: [[0, 610], [0, 1040], [45, 1705]] } },
      { id: 'beijing-jingshan', label: '⛩️ 경산공원 만춘정 조망', ox: 195, oy: 125, oz: -780, tx: -42, ty: 45, tz: -1003, glow: { pick: [[-42, -1003]] } }
    ],
    i18n: {
      ko: {
        city: { title: '베이징(Beijing)', subtitle: '자금성 황금 지붕 · 천안문 & 경산 중축선' },
        spots: {
          'beijing-taihe': { name: '자금성 태화전 (Hall of Supreme Harmony)', desc: '삼층 백옥 기단 위에 황금 유리 기와 지붕을 얹은 세계 최대 목조 황궁 정전입니다.' },
          'beijing-wumen': { name: '자금성 오문 (Meridian Gate)', desc: 'ㄷ자 붉은 성루 위에 5채의 황금 누각 오봉루가 솟은 자금성의 웅장한 정문입니다.' },
          'beijing-tiananmen': { name: '천안문 · 천안문 광장 · 정양문', desc: '창안제 너머 인민영웅기념비와 정양문이 남북 중축선으로 늘어선 광장입니다.' },
          'beijing-jingshan': { name: '경산공원 만춘정', desc: '자금성 북쪽 인공 언덕 정상에 올라 황금 기와 바다를 한눈에 조망하는 정자입니다.' }
        }
      },
      en: {
        city: { title: 'Beijing', subtitle: 'Forbidden City · Tiananmen & Imperial Axis' },
        spots: {
          'beijing-taihe': { name: 'Hall of Supreme Harmony (Taihe Hall)', desc: 'Imperial crimson timber hall crowned with golden glazed roofs atop triple white marble terraces.' },
          'beijing-wumen': { name: 'Meridian Gate (Wumen)', desc: 'Monumental U-shaped crimson bastion bearing five golden-roofed watch pavilions.' },
          'beijing-tiananmen': { name: 'Tiananmen Square & Zhengyangmen', desc: 'Grand civic axis linking Tiananmen Gate, Heroes Obelisk, and southern city gate.' },
          'beijing-jingshan': { name: 'Jingshan Park Wanchunting Pavilion', desc: 'Hilltop imperial pavilion overlooking the entire Forbidden City moat enclosure.' }
        }
      },
      ja: {
        city: { title: '北京 (Beijing)', subtitle: '紫禁城 · 天安門広場と景山万春亭' },
        spots: {
          'beijing-taihe': { name: '紫禁城 太和殿', desc: '白玉の三層基壇と黄金瑠璃瓦が輝く中国王朝最大の正殿です。' },
          'beijing-wumen': { name: '午門 (紫禁城正門)', desc: '朱塗りの城壁上に5つの黄金楼閣が並ぶ壮大な宮殿正門です。' },
          'beijing-tiananmen': { name: '天安門広場 · 正陽門', desc: '天安門から人民英雄紀念碑、正陽門へ南北に伸びる大中軸線です。' },
          'beijing-jingshan': { name: '景山公園 万春亭', desc: '紫禁城の黄金の屋根並みを一望する王宮北側の高台楼閣です。' }
        }
      }
    }
  },
  {
    wave: 'asia',
    id: 'th-bangkok-watarun',
    countryId: 'th',
    city: '방콕',
    country: '태국',
    name: '방콕 왕궁 · 왓아룬 · 짜오프라야강',
    emoji: '🛕',
    lat: 13.7485,
    lon: 100.4935,
    ground: 'city',
    desc: '🛕 짜오프라야강 물결 위 황금과 도자기 탑 방콕 — 82m 순백 도자기 탑 왓아룬(새벽사원), 황금 불탑 왓프라깨우와 왕궁, 왓포와 메모리얼 녹색 철교를 생생히 담았어요.',
    realSizeM: 2900,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    trad: true,
    overview: { ox: -840, oy: 235, oz: 260, tx: -260, ty: 28, tz: 240 },
    spots: [
      { id: 'bangkok-watarun', label: '🛕 왓아룬 (새벽사원 82m 탑)', ox: -195, oy: 95, oz: 310, tx: -498, ty: 38, tz: 534, glow: { pick: [[-498, 534]] } },
      { id: 'bangkok-grandpalace', label: '👑 방콕 왕궁·왓프라깨우 황금탑', ox: -395, oy: 115, oz: -35, tx: -165, ty: 24, tz: -245, glow: { pick: [[-196, -181], [-122, -342]] } },
      { id: 'bangkok-watpho', label: '🙏 왓포 사원 (와불사원)', ox: -410, oy: 92, oz: 45, tx: -196, ty: 20, tz: 220, glow: { pick: [[-196, 220]] } },
      { id: 'bangkok-memorial', label: '🌉 짜오프라야 메모리얼 다리', ox: 145, oy: 85, oz: 860, tx: 430, ty: 16, tz: 1058, glow: { pick: [[430, 1058]] } }
    ],
    i18n: {
      ko: {
        city: { title: '방콕(Bangkok)', subtitle: '왓아룬 · 방콕 왕궁 & 짜오프라야강' },
        spots: {
          'bangkok-watarun': { name: '왓 아룬 (새벽사원 · 프랑 82m)', desc: '짜오프라야강 서안에 5기 크메르 양식 도자기 탑이 황금빛 여명 속에 우뚝 솟은 사원입니다.' },
          'bangkok-grandpalace': { name: '방콕 왕궁 · 왓 프라깨우 (에메랄드 사원)', desc: '순백의 성벽 안에 황금 쩨디 불탑과 다층 주홍 기와 지붕이 찬란한 태국 왕실 성지입니다.' },
          'bangkok-watpho': { name: '왓 포 (Wat Pho) 사원 단지', desc: '왕궁 남쪽에 이어진 방콕 최고(最古) 대형 와불 사원입니다.' },
          'bangkok-memorial': { name: '프라 푸타 요드파 (메모리얼) 다리', desc: '짜오프라야강 남쪽 왕궁 지구를 연결하는 고전 녹색 강철 아치 트러스교입니다.' }
        }
      },
      en: {
        city: { title: 'Bangkok', subtitle: 'Wat Arun · Grand Palace & Chao Phraya' },
        spots: {
          'bangkok-watarun': { name: 'Wat Arun (Temple of Dawn, 82m)', desc: 'Porcelain-crusted central Khmer-style prang flanked by four corner spires along the Chao Phraya.' },
          'bangkok-grandpalace': { name: 'Grand Palace & Wat Phra Kaew', desc: 'Golden bell-shaped stupa and crimson tiered temple roofs inside white Royal battlements.' },
          'bangkok-watpho': { name: 'Wat Pho Temple Complex', desc: 'Historic monastic compound of the Reclining Buddha immediately south of the Grand Palace.' },
          'bangkok-memorial': { name: 'Memorial Bridge (Saphan Phut)', desc: 'Iconic green riveted steel trunnion bridge crossing the river loop.' }
        }
      },
      ja: {
        city: { title: 'バンコク (Bangkok)', subtitle: 'ワット・アルン · 王宮とチャオプラヤー川' },
        spots: {
          'bangkok-watarun': { name: 'ワット・アルン (暁の寺 82m)', desc: '磁器片で装飾された高さ82mの中央大仏塔と四方の小仏塔が川岸にそびえます。' },
          'bangkok-grandpalace': { name: 'バンコク王宮 · ワット・プラケオ', desc: '白い城壁内に黄金の仏塔と多層朱色屋根が輝くタイ王室寺院です。' },
          'bangkok-watpho': { name: 'ワット・ポー', desc: '巨大涅槃仏で知られる王宮南隣の由緒ある王室寺院群です。' },
          'bangkok-memorial': { name: 'メモリアルブリッジ', desc: 'チャオプラヤー川に架かる深緑の鉄骨跳開トラス橋です。' }
        }
      }
    }
  },
  {
    wave: 'asia',
    id: 'vn-hanoi-hoankiem',
    countryId: 'vn',
    city: '하노이',
    country: '베트남',
    name: '하노이 호안끼엠 호수 · 트레인 스트리트 · 롱비엔 다리',
    emoji: '🏮',
    lat: 21.0315,
    lon: 105.8520,
    ground: 'city',
    desc: '🏮 천년 고도 하노이 — 에메랄드빛 호안끼엠 호수 위 거북탑과 붉은 테훅 나무다리·응옥선 사당, 고딕 쌍탑 성 요셉 성당과 오페라 하우스, 홍강 철교 롱비엔까지 구도심을 담았어요.',
    realSizeM: 3100,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    trad: true,
    overview: { ox: 120, oy: 245, oz: 620, tx: 40, ty: 24, tz: 220 },
    spots: [
      { id: 'hanoi-turtletower', label: '🐢 호안끼엠 호수 거북탑 (Tháp Rùa)', ox: 165, oy: 55, oz: 250, tx: 30, ty: 12, tz: 404, glow: { pick: [[30, 404]] } },
      { id: 'hanoi-ngocson', label: '⛩️ 붉은 테훅 다리·응옥선 사당', ox: 205, oy: 64, oz: 230, tx: 58, ty: 12, tz: 83, glow: { pick: [[38, 85], [81, 81]] } },
      { id: 'hanoi-cathedral', label: '⛪ 성 요셉 대성당 고딕 쌍탑', ox: -120, oy: 82, oz: 430, tx: -329, ty: 24, tz: 319, glow: { pick: [[-329, 319]] } },
      { id: 'hanoi-opera', label: '🎭 하노이 오페라 하우스', ox: 488, oy: 64, oz: 795, tx: 606, ty: 22, tz: 815, glow: { pick: [[606, 815]] } },
      { id: 'hanoi-longbien', label: '🌉 홍강 롱비엔 철교 트러스', ox: -150, oy: 115, oz: -840, tx: 180, ty: 18, tz: -1080, glow: { pick: [[180, -1080]] } }
    ],
    i18n: {
      ko: {
        city: { title: '하노이(Hanoi)', subtitle: '호안끼엠 호수 · 구시가지 & 롱비엔 철교' },
        spots: {
          'hanoi-turtletower': { name: '거북탑 (Tháp Rùa · 호안끼엠 호수)', desc: '전설 속 환검의 거북이 깃든 호안끼엠 호수 남쪽 작은 섬의 3층 석탑입니다.' },
          'hanoi-ngocson': { name: '테훅 다리 · 응옥선 사당', desc: '아침 햇살이 내려앉는 주홍빛 곡선 목교를 건너 만나는 호수 섬 사당입니다.' },
          'hanoi-cathedral': { name: '성 요셉 대성당 (Nhà thờ Lớn)', desc: '구시가지 서편에 솟은 중세 고딕풍 이끼 낀 석조 쌍둥이 종탑 성당입니다.' },
          'hanoi-opera': { name: '하노이 오페라 하우스', desc: '프랑스 파리 가르니에 양식을 본뜬 크림·황금빛 보자르 오페라 극장입니다.' },
          'hanoi-longbien': { name: '롱비엔 다리 (Cầu Long Biên)', desc: '1902년 홍강 위에 가설된 역사적 캔틸레버 강철 트러스 철도교입니다.' }
        }
      },
      en: {
        city: { title: 'Hanoi', subtitle: 'Hoan Kiem Lake · Old Quarter & Long Bien' },
        spots: {
          'hanoi-turtletower': { name: 'Turtle Tower (Tháp Rùa)', desc: 'Iconic three-tier weathered stone islet pagoda rising from Hoan Kiem Lake.' },
          'hanoi-ngocson': { name: 'The Huc Red Bridge & Ngoc Son Temple', desc: 'Vermilion curved wooden bridge leading onto Jade Island sanctuary.' },
          'hanoi-cathedral': { name: 'St. Joseph’s Cathedral', desc: 'Twin weathered granite neo-Gothic bell towers bordering Old Quarter lanes.' },
          'hanoi-opera': { name: 'Hanoi Opera House', desc: 'Cream-and-gold Beaux-Arts colonial theater inspired by Palais Garnier.' },
          'hanoi-longbien': { name: 'Long Bien Cantilever Bridge', desc: 'Historic 1902 steel cantilever truss span crossing the Red River.' }
        }
      },
      ja: {
        city: { title: 'ハノイ (Hanoi)', subtitle: 'ホアンキエム湖 · 亀の塔とロンビエン橋' },
        spots: {
          'hanoi-turtletower': { name: '亀の塔 (ホアンキエム湖)', desc: '湖の小島に建つハノイの象徴的な三層石造小塔です。' },
          'hanoi-ngocson': { name: '赤い栖旭橋 · 玉山祠', desc: '朱色の木橋が玉山島の水辺の廟へと続く景勝地です。' },
          'hanoi-cathedral': { name: 'ハノイ大教会 (聖ヨセフ大聖堂)', desc: '旧市街西側に建つ重厚なゴシック様式の双塔教会です。' },
          'hanoi-opera': { name: 'ハノイ市民劇場 (オペラハウス)', desc: 'パリのオペラ座を模したクリーム色のコロニアル名建築です。' },
          'hanoi-longbien': { name: 'ロンビエン橋 (紅河鉄橋)', desc: '1902年完成の紅河を跨ぐ歴史あるカンチレバートラス鉄橋です。' }
        }
      }
    }
  },
  {
    wave: 'asia',
    id: 'my-kl-petronas',
    countryId: 'my',
    city: '쿠알라룸푸르',
    country: '말레이시아',
    name: '쿠알라룸푸르 페트로나스 트윈타워 · 메르데카 118',
    emoji: '🇲🇾',
    lat: 3.1510,
    lon: 101.7070,
    ground: 'city',
    desc: '🇲🇾 동남아 초고층 스카이라인의 성지 쿠알라룸푸르 — 452m 이슬람 별 모양 페트로나스 트윈타워와 하늘다리, 세계 2위 높이 678.9m 메르데카 118, KL 타워와 무지개빛 살로마 다리를 담았어요.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -220, oy: 365, oz: -180, tx: 160, ty: 185, tz: -320 },
    spots: [
      { id: 'kl-petronas', label: '🏙️ 페트로나스 트윈타워 (452m)', ox: 50, oy: 265, oz: -1150, tx: 532, ty: 205, tz: -770, glow: { pick: [[492, -735], [573, -805]] } },
      { id: 'kl-merdeka', label: '💎 메르데카 118 초고층 (678.9m)', ox: -40, oy: 350, oz: 520, tx: -696, ty: 325, tz: 1035, glow: { pick: [[-696, 1035]] } },
      { id: 'kl-tower', label: '🗼 KL 타워 전망탑 (421m)', ox: 90, oy: 270, oz: 85, tx: -360, ty: 215, tz: -207, glow: { pick: [[-360, -207]] } },
      { id: 'kl-saloma', label: '🌈 살로마 링크 야경 인도교', ox: -90, oy: 75, oz: -1005, tx: 86, ty: 18, tz: -1162, glow: { pick: [[86, -1162]] } }
    ],
    i18n: {
      ko: {
        city: { title: '쿠알라룸푸르(Kuala Lumpur)', subtitle: '페트로나스 트윈타워 · 메르데카 118 스카이라인' },
        spots: {
          'kl-petronas': { name: '페트로나스 트윈타워 & 스카이브리지 (452m)', desc: '8각 별 평면의 은빛 스테인리스 쌍둥이 빌딩을 41~42층 스카이브리지가 잇는 KL의 심장입니다.' },
          'kl-merdeka': { name: '메르데카 118 (678.9m)', desc: '다면체 크리스탈 유리 파사드와 초고층 첨탑이 우뚝 솟은 세계 2위 높이 마천루입니다.' },
          'kl-tower': { name: '메나라 KL 타워 (421m)', desc: '부킷 나나스 숲 언덕 위에 우뚝 서 이슬람 무카르나스 왕관 전망대를 얹은 통신타워입니다.' },
          'kl-saloma': { name: '살로마 링크 다리 (Pintasan Saloma)', desc: '캄풍 바루와 KLCC 사이를 다채로운 LED 리브 조명으로 잇는 보도교입니다.' }
        }
      },
      en: {
        city: { title: 'Kuala Lumpur', subtitle: 'Petronas Twin Towers · Merdeka 118 & KL Tower' },
        spots: {
          'kl-petronas': { name: 'Petronas Twin Towers & Skybridge (452m)', desc: 'Eight-pointed Rub-el-Hizb stainless steel megatowers linked at 172 meters by a double skybridge.' },
          'kl-merdeka': { name: 'Merdeka 118 (678.9m)', desc: 'Faceted crystalline glass megatall crowned by an illuminated 160-meter spire.' },
          'kl-tower': { name: 'Menara Kuala Lumpur (421m)', desc: 'Hilltop observation shaft crowned with an illuminated cyan-and-gold Muqarnas pod.' },
          'kl-saloma': { name: 'Saloma Link Pedestrian Bridge', desc: 'Ribbed canopy footbridge linking Kampung Baru toward the Petronas skyline.' }
        }
      },
      ja: {
        city: { title: 'クアラルンプール (Kuala Lumpur)', subtitle: 'ペトロナスツインタワー · ムルデカ118' },
        spots: {
          'kl-petronas': { name: 'ペトロナスツインタワー & スカイブリッジ (452m)', desc: 'イスラム幾何学星型断面の銀色双塔と170m高の空中連絡橋です。' },
          'kl-merdeka': { name: 'ムルデカ118 (678.9m)', desc: '多面体クリスタルガラスのファサードと160m尖塔が輝く超高層ビルです。' },
          'kl-tower': { name: 'KLタワー (メナラ・クアラルンプール 421m)', desc: '丘の上に立ち伝統ムカルナス様式の展望台を頂く通信塔です。' },
          'kl-saloma': { name: 'サロマ・リンク歩道橋', desc: '光のアーチが美しいKLCCそばのランドマーク歩道橋です。' }
        }
      }
    }
  },
  {
    wave: 'asia',
    id: 'jp-fukuoka-momochi',
    countryId: 'jp',
    city: '후쿠오카',
    country: '일본',
    name: '후쿠오카 타워(234m) · 모모치 해변 · PayPay돔',
    emoji: '🗼',
    lat: 33.5940,
    lon: 130.3565,
    ground: 'harbor',
    desc: '🗼 하카타만 해변 도시 후쿠오카 — 8,000장 거울 유리로 빛나는 234m 삼각 기둥 후쿠오카 타워, 바다 위 유럽풍 부두 마리존, 초대형 티타늄 돔 구장 PayPay돔을 재현했어요.',
    realSizeM: 3000,
    isOcean: true,
    overseas: true,
    style: 'japan',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -360, oy: 245, oz: -620, tx: 10, ty: 55, tz: -20 },
    spots: [
      { id: 'fukuoka-tower', label: '🗼 후쿠오카 타워(234m)·마리존', ox: -195, oy: 135, oz: -290, tx: -475, ty: 95, tz: 10, glow: { pick: [[-466, 70], [-501, -168]] } },
      { id: 'fukuoka-dome', label: '🏟️ 미즈호 PayPay돔 후쿠오카', ox: 180, oy: 145, oz: -420, tx: 524, ty: 38, tz: -145, glow: { pick: [[524, -145]] } }
    ],
    i18n: {
      ko: {
        city: { title: '후쿠오카(Fukuoka)', subtitle: '후쿠오카 타워 · 모모치 해변 & PayPay돔' },
        spots: {
          'fukuoka-tower': { name: '후쿠오카 타워 (234m) · 모모치 마리존', desc: '하프 미러 삼각 프리즘 타워와 바다로 뻗은 붉은 지붕 유럽풍 인공섬 마리존입니다.' },
          'fukuoka-dome': { name: '미즈호 PayPay돔 후쿠오카', desc: '하카타만 지교하마 해안을 굽어보는 지름 216m 개폐식 티타늄 돔 야구장입니다.' }
        }
      },
      en: {
        city: { title: 'Fukuoka (Momochi)', subtitle: 'Fukuoka Tower (234m) · Marizon & PayPay Dome' },
        spots: {
          'fukuoka-tower': { name: 'Fukuoka Tower (234m) & Marizon Pier', desc: 'Triangular mirror-clad seaside prism skyscraper overlooking red-roofed Marizon pier.' },
          'fukuoka-dome': { name: 'Mizuho PayPay Dome Fukuoka', desc: 'Giant circular retractable titanium stadium beside Hakata Bay.' }
        }
      },
      ja: {
        city: { title: '福岡 (Fukuoka)', subtitle: '福岡タワー (234m) · 百道浜とPayPayドーム' },
        spots: {
          'fukuoka-tower': { name: '福岡タワー (234m) · マリゾン桟橋', desc: 'ハーフミラーの正三角柱タワーと博多湾に浮かぶ洋風建築マリゾンです。' },
          'fukuoka-dome': { name: 'みずほPayPayドーム福岡', desc: '地行浜に建つ日本有数の全天候型チタン製円形ドーム球場です。' }
        }
      }
    }
  },

  // =========================================================================
  // AMERICAS WAVE (am): Washington D.C., Chicago, Toronto, Mexico City, Cusco
  // =========================================================================
  {
    wave: 'am',
    id: 'us-dc-mall',
    countryId: 'us',
    city: '워싱턴 D.C.',
    country: '미국',
    name: '워싱턴 내셔널 몰 · 국회의사당 · 링컨 기념관',
    emoji: '🏛️',
    lat: 38.8895,
    lon: -77.0300,
    ground: 'city',
    desc: '🏛️ 미합중국의 심장 내셔널 몰 — 순백 돔 국회의사당부터 169m 워싱턴 기념탑, 도리아식 링컨 기념관, 백악관과 제퍼슨 기념관까지 거대한 신고전주의 대축선을 담았어요.',
    realSizeM: 4700,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -250, oy: 480, oz: 980, tx: -100, ty: 45, tz: -40 },
    spots: [
      { id: 'dc-capitol', label: '🏛️ 미국 국회의사당(Capitol)', ox: 1320, oy: 125, oz: -35, tx: 1833, ty: 42, tz: -35, glow: { pick: [[1833, -35]] } },
      { id: 'dc-monument', label: '🗼 워싱턴 기념탑 (169m 오벨리스크)', ox: -820, oy: 145, oz: 260, tx: -450, ty: 78, tz: 2, glow: { pick: [[-450, 2]] } },
      { id: 'dc-lincoln', label: '🏛️ 링컨 기념관 · 리플렉팅 풀', ox: -1350, oy: 85, oz: 120, tx: -1736, ty: 22, tz: 21, glow: { pick: [[-1736, 21]] } },
      { id: 'dc-jefferson', label: '🏛️ 제퍼슨 기념관 (타이달 베이신)', ox: -320, oy: 85, oz: 660, tx: -568, ty: 22, tz: 896, glow: { pick: [[-568, 896]] } },
      { id: 'dc-whitehouse', label: '🏡 백악관 (The White House)', ox: -480, oy: 85, oz: -690, tx: -585, ty: 20, tz: -915, glow: { pick: [[-585, -915]] } }
    ],
    i18n: {
      ko: {
        city: { title: '워싱턴 D.C.(Washington, D.C.)', subtitle: '내셔널 몰 · 국회의사당 & 기념관 대축선' },
        spots: {
          'dc-capitol': { name: '미국 연방 의회의사당', desc: '캐피톨 힐 정상에 주철 백색 대돔과 자유의 여신상을 이고 선 의회 건물입니다.' },
          'dc-monument': { name: '워싱턴 기념탑 (169.3m)', desc: '내셔널 몰 한가운데 우뚝 선 세계 최고 높이의 순백 대리석 오벨리스크입니다.' },
          'dc-lincoln': { name: '링컨 기념관 · 리플렉팅 풀', desc: '36개의 도리아식 대리석 기둥으로 포토맥 강변 서쪽 축을 지키는 성전입니다.' },
          'dc-jefferson': { name: '토머스 제퍼슨 기념관', desc: '벚꽃 핀 타이달 베이신 호수 남쪽에 자리한 로마 판테온풍 원형 돔 기념관입니다.' },
          'dc-whitehouse': { name: '백악관 (The White House)', desc: '내셔널 몰 북쪽 엘립스 공원 너머 남쪽 반원 포티코가 돋보이는 대통령 관저입니다.' }
        }
      },
      en: {
        city: { title: 'Washington, D.C.', subtitle: 'National Mall · U.S. Capitol & Lincoln Memorial' },
        spots: {
          'dc-capitol': { name: 'United States Capitol', desc: 'Neoclassical white cast-iron dome crowning Capitol Hill at the Mall’s eastern anchor.' },
          'dc-monument': { name: 'Washington Monument (169m)', desc: 'Marble tapering obelisk rising between the Capitol and Lincoln Memorial.' },
          'dc-lincoln': { name: 'Lincoln Memorial & Reflecting Pool', desc: 'Greek Doric marble temple gazing east across the Reflecting Pool.' },
          'dc-jefferson': { name: 'Jefferson Memorial (Tidal Basin)', desc: 'Pantheon-inspired lakeside rotunda overlooking the Tidal Basin water.' },
          'dc-whitehouse': { name: 'The White House', desc: 'Historic sandstone executive mansion north of the Washington Monument.' }
        }
      },
      ja: {
        city: { title: 'ワシントンD.C. (Washington, D.C.)', subtitle: 'ナショナル・モール · 国会議事堂と記念碑軸線' },
        spots: {
          'dc-capitol': { name: 'アメリカ合衆国議会議事堂', desc: 'キャピトル・ヒルの頂に白亜の大ドームを戴く新古典主義建築です。' },
          'dc-monument': { name: 'ワシントン記念塔 (169.3m)', desc: 'モールの中心に聳える世界最高峰の大理石オベリスクです。' },
          'dc-lincoln': { name: 'リンカーン記念堂', desc: '36本の大理石ドーリス式列柱が並ぶポトマック河畔の神殿建築です。' },
          'dc-jefferson': { name: 'ジェファーソン記念館', desc: 'タイダル・ベイスン水辺に佇むローマ・パンテオン様式の円形堂です。' },
          'dc-whitehouse': { name: 'ホワイトハウス', desc: 'エリプス公園の北に南正面ポルティコを構える大統領官邸です。' }
        }
      }
    }
  },
  {
    wave: 'am',
    id: 'us-chicago-loop',
    countryId: 'us',
    city: '시카고',
    country: '미국',
    name: '시카고 윌리스 타워(442m) · 마리나 시티 · 밀레니엄 파크',
    emoji: '🌇',
    lat: 41.8835,
    lon: -87.6285,
    ground: 'city',
    desc: '🌇 현대 마천루의 발상지 시카고 루프 — 9개 정사각 튜브가 계단식으로 솟는 527m 윌리스 타워, 옥수수 모양 쌍둥이 마리나 시티, 클라우드 게이트와 미시간 호반 스카이라인을 구현했어요.',
    realSizeM: 3000,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 120, oy: 420, oz: 860, tx: -50, ty: 145, tz: -120 },
    spots: [
      { id: 'chi-willis', label: '🏢 윌리스 타워 (527m 쌍둥이 첨탑)', ox: -85, oy: 295, oz: 1080, tx: -620, ty: 245, tz: 534, glow: { pick: [[-620, 534]] } },
      { id: 'chi-river', label: '🌽 마리나 시티 쌍둥이 · 시카고 리버', ox: -80, oy: 175, oz: -840, tx: -25, ty: 88, tz: -510, glow: { pick: [[-53, -496], [3, -524]] } },
      { id: 'chi-cloudgate', label: '🪞 클라우드 게이트 · 에이온 센터', ox: 560, oy: 48, oz: 510, tx: 465, ty: 102, tz: 10, glow: { pick: [[428, 91], [572, -197]] } }
    ],
    i18n: {
      ko: {
        city: { title: '시카고(Chicago)', subtitle: '루프 스카이라인 · 윌리스 타워 & 밀레니엄 파크' },
        spots: {
          'chi-willis': { name: '윌리스 타워 (구 시어스 타워 · 527m)', desc: '9개의 번들 튜브가 단계적으로 줄어드는 검은 알루미늄 마천루와 쌍둥이 안테나입니다.' },
          'chi-river': { name: '마리나 시티 · 시카고 강 도개교', desc: '옥수수처럼 둥근 발코니가 겹겹이 오른 쌍둥이 주거탑과 강철 리버 브리지입니다.' },
          'chi-cloudgate': { name: '클라우드 게이트 · 에이온 센터 (346m)', desc: '밀레니엄 파크의 은빛 거울 콩 조각 너머 수직 백색 대리석 초고층이 솟아 있습니다.' }
        }
      },
      en: {
        city: { title: 'Chicago', subtitle: 'The Loop · Willis Tower & Millennium Park' },
        spots: {
          'chi-willis': { name: 'Willis Tower (527m)', desc: 'Step-tapered nine-tube bundled black steel skyscraper crowned by twin broadcast spires.' },
          'chi-river': { name: 'Marina City & Chicago River', desc: 'Twin cylindrical corncob towers overlooking Chicago River waterfront trusses.' },
          'chi-cloudgate': { name: 'Cloud Gate & Aon Center (346m)', desc: 'Mirrored stainless Bean sculpture framed beneath white stone vertical towers.' }
        }
      },
      ja: {
        city: { title: 'シカゴ (Chicago)', subtitle: 'ループ超高層群 · ウィリス・タワーとミレニアム公園' },
        spots: {
          'chi-willis': { name: 'ウィリス・タワー (全高527m)', desc: '9本のチューブが階段状に伸びる黒鋼の超高層ビルと双子アンテナです。' },
          'chi-river': { name: 'マリーナ・シティ · シカゴ川', desc: 'トウモロコシ型の円筒ツインタワーがリバーフロントに並びます。' },
          'chi-cloudgate': { name: 'クラウド・ゲート · エーオン・センター', desc: '鏡面の豆型彫刻と白亜の超高層ビルが芝生広場に映えます。' }
        }
      }
    }
  },
  {
    wave: 'am',
    id: 'ca-toronto-cn',
    countryId: 'ca',
    city: '토론토',
    country: '캐나다',
    name: '토론토 CN 타워(553m) · 로저스 센터 · 구더햄 빌딩',
    emoji: '🇨🇦',
    lat: 43.6435,
    lon: -79.3855,
    ground: 'harbor',
    desc: '🇨🇦 온타리오 호수를 굽어보는 캐나다 최대 도시 토론토 — 553.3m CN 타워 스카이포드와 야광 전망 링, 개폐식 돔 구장 로저스 센터, 붉은 벽돌 구더햄 플랫아이언을 구현했어요.',
    realSizeM: 2900,
    isOcean: true,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 420, oy: 380, oz: 720, tx: -110, ty: 185, tz: 80 },
    spots: [
      { id: 'tor-cntower', label: '🗼 CN 타워(553m) · 로저스 센터', ox: 510, oy: 325, oz: 800, tx: -155, ty: 265, tz: 115, glow: { pick: [[-129, 101], [-299, 190]] } },
      { id: 'tor-rogers', label: '🏟️ 로저스 센터 돔 스타디움', ox: -580, oy: 195, oz: 540, tx: -260, ty: 95, tz: 165, glow: { pick: [[-299, 190], [-129, 101]] } },
      { id: 'tor-flatiron', label: '🧱 구더햄 플랫아이언 (Flatiron)', ox: 825, oy: 65, oz: -575, tx: 910, ty: 18, tz: -548, glow: { pick: [[910, -548]] } }
    ],
    i18n: {
      ko: {
        city: { title: '토론토(Toronto)', subtitle: 'CN 타워 (553m) · 하버프론트 & 구더햄' },
        spots: {
          'tor-cntower': { name: 'CN 타워 (553.3m)', desc: 'Y자 콘크리트 기둥 위 야광 시안/루비 링을 밝히고 온타리오호를 굽어보는 캐나다의 상징입니다.' },
          'tor-rogers': { name: '로저스 센터 (스카이돔)', desc: 'CN 타워 바로 옆에 자리한 세계 최초의 완전 개폐식 조개껍데기 돔 구장입니다.' },
          'tor-flatiron': { name: '구더햄 플랫아이언 빌딩', desc: '1892년 붉은 벽돌과 청록빛 원뿔 첨탑으로 다리미처럼 뾰족하게 지은 랜드마크입니다.' }
        }
      },
      en: {
        city: { title: 'Toronto', subtitle: 'CN Tower (553m) · Rogers Centre & Flatiron' },
        spots: {
          'tor-cntower': { name: 'CN Tower (553.3m)', desc: 'Iconic concrete spire with illuminated main observation pod and SkyPod needle.' },
          'tor-rogers': { name: 'Rogers Centre Retractable Dome', desc: 'Lakeside domed baseball and event arena beside the foot of the CN Tower.' },
          'tor-flatiron': { name: 'Gooderham Red-Brick Flatiron', desc: '1892 Romanesque Revival triangular wedge topped with a green copper corner turret.' }
        }
      },
      ja: {
        city: { title: 'トロント (Toronto)', subtitle: 'CNタワー (553m) · ロジャーズセンター' },
        spots: {
          'tor-cntower': { name: 'CNタワー (553.3m)', desc: 'オンタリオ湖畔に聳える光彩展望ポッド付きの巨大電波塔です。' },
          'tor-rogers': { name: 'ロジャーズ・センター', desc: 'CNタワーの麓に広がる世界初の完全開閉式ドーム球場です。' },
          'tor-flatiron': { name: 'グッドハム・フラットアイアン・ビル', desc: '1892年築の赤煉瓦三角形名建築と緑青尖塔のコーナーです。' }
        }
      }
    }
  },
  {
    wave: 'am',
    id: 'mx-cdmx-zocalo',
    countryId: 'mx',
    city: '멕시코시티',
    country: '멕시코',
    name: '멕시코시티 소칼로 광장 · 템플로 마요르 · 독립기념탑',
    emoji: '🇲🇽',
    lat: 19.4310,
    lon: -99.1485,
    ground: 'city',
    desc: '🇲🇽 아즈텍 문명과 스페인 바로크, 현대가 공존하는 멕시코시티 — 소칼로 대성당과 아즈텍 피라미드 템플로 마요르, 황금 돔 예술궁전, 레포르마 독립의 천사탑까지 광역으로 구현했어요.',
    realSizeM: 4900,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 1200, oy: 320, oz: 450, tx: 420, ty: 45, tz: -280 },
    spots: [
      { id: 'cdmx-zocalo', label: '⛪ 소칼로 대성당·아즈텍 템플로 마요르', ox: 1450, oy: 125, oz: -70, tx: 1660, ty: 34, tz: -395, glow: { pick: [[1619, -382], [1767, -437]] } },
      { id: 'cdmx-bellasartes', label: '🎭 예술궁전(황금 돔)·토레 라티노', ox: 440, oy: 145, oz: -640, tx: 785, ty: 78, tz: -410, glow: { pick: [[757, -487], [831, -322]] } },
      { id: 'cdmx-revolucion', label: '🏛️ 멕시코 혁명 기념탑', ox: -515, oy: 96, oz: -515, tx: -642, ty: 42, tz: -576, glow: { pick: [[-642, -576]] } },
      { id: 'cdmx-angel', label: '👼 레포르마 독립의 천사 기념탑', ox: -1780, oy: 92, oz: 620, tx: -2010, ty: 28, tz: 444, glow: { pick: [[-2010, 444]] } }
    ],
    i18n: {
      ko: {
        city: { title: '멕시코시티(Mexico City)', subtitle: '소칼로 대광장 · 예술궁전 & 레포르마 축선' },
        spots: {
          'cdmx-zocalo': { name: '메트로폴리탄 대성당 · 템플로 마요르', desc: '스페인 식민지 시대 사암 쌍탑 대성당 바로 곁에 아즈텍 대신전 피라미드가 맞닿아 있습니다.' },
          'cdmx-bellasartes': { name: '예술궁전 · 토레 라티노아메리카나 (182m)', desc: '황금빛 아르누보 돔의 백색 대리석 예술궁전과 최초의 내진 유리 초고층 타워입니다.' },
          'cdmx-revolucion': { name: '혁명 기념탑 (Monumento a la Revolución)', desc: '네 개의 거대한 아치 교각 위에 구리 돔이 솟은 67m 규모의 멕시코 혁명 상징 건축입니다.' },
          'cdmx-angel': { name: '독립의 천사 기념탑 (Ángel)', desc: '파세오 데 라 레포르마 대로의 원형 로터리 위에 금빛 날개를 펼친 빅토리아 천사 원주입니다.' }
        }
      },
      en: {
        city: { title: 'Mexico City', subtitle: 'Zócalo · Templo Mayor & Paseo de la Reforma' },
        spots: {
          'cdmx-zocalo': { name: 'Metropolitan Cathedral & Templo Mayor', desc: 'Sandstone twin-tower Baroque cathedral beside stepped Aztec twin-shrine ruins.' },
          'cdmx-bellasartes': { name: 'Palacio de Bellas Artes & Torre Latino', desc: 'White marble Art Nouveau golden dome palace facing Mexico’s historic 182m skyscraper.' },
          'cdmx-revolucion': { name: 'Monument to the Revolution', desc: 'Four monumental limestone piers carrying a dramatic copper dome plaza monument.' },
          'cdmx-angel': { name: 'Angel of Independence', desc: 'Gilded winged victory column commanding Paseo de la Reforma boulevard.' }
        }
      },
      ja: {
        city: { title: 'メキシコシティ (Mexico City)', subtitle: 'ソカロ広場 · テンプロ・マヨールと改革通り' },
        spots: {
          'cdmx-zocalo': { name: 'メトロポリタン大聖堂 · テンプロ・マヨール', desc: 'バロック様式の双塔大聖堂の隣にアステカ大神殿のピラミッド遺跡が並びます。' },
          'cdmx-bellasartes': { name: 'ベジャス・アルテス宮殿 · ラテンアメリカ・タワー', desc: '黄金ドームの白亜芸術宮殿と182mの超高層タワーが対峙します。' },
          'cdmx-revolucion': { name: '革命記念塔', desc: '四脚アーチの上に銅製ドームを戴く高さ67mのメキシコ革命の記念碑です。' },
          'cdmx-angel': { name: '独立記念碑 (レフォルマ大通り)', desc: '大通りの円形交差点中央に黄金の天使像が輝きます。' }
        }
      }
    }
  },
  {
    wave: 'am',
    id: 'pe-cusco-plaza',
    countryId: 'pe',
    city: '쿠스코',
    country: '페루',
    name: '쿠스코 아르마스 광장 · 삭사이와만 · 코리칸차',
    emoji: '🦙',
    lat: -13.5145,
    lon: -71.9790,
    ground: 'garden',
    desc: '🦙 해발 3,400m 잉카 제국의 수도 쿠스코 — 붉은 테라코타 지붕이 물결치는 아르마스 광장과 대성당·라 콤파니아 성당, 거석 3중 지그재그 성벽 삭사이와만과 백색 그리스도상을 구현했어요.',
    realSizeM: 2700,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    trad: true,
    skipInfill: true,
    overview: { ox: -280, oy: 290, oz: 620, tx: 60, ty: 75, tz: 120 },
    spots: [
      { id: 'cusco-plaza', label: '⛪ 쿠스코 아르마스 광장 대성당', ox: -140, oy: 88, oz: 290, tx: 115, ty: 26, tz: 260, glow: { pick: [[119, 196], [111, 345]] } },
      { id: 'cusco-sacsayhuaman', label: '🪨 잉카 거석 요새 삭사이와만', ox: -85, oy: 295, oz: -185, tx: -115, ty: 185, tz: -615, glow: { pick: [[-333, -683], [99, -549]] } },
      { id: 'cusco-qorikancha', label: '☀️ 잉카 태양의 신전 코리칸차', ox: 220, oy: 85, oz: 490, tx: 417, ty: 20, tz: 641, glow: { pick: [[417, 641]] } }
    ],
    i18n: {
      ko: {
        city: { title: '쿠스코(Cusco)', subtitle: '아르마스 광장 · 삭사이와만 & 안데스 계곡' },
        spots: {
          'cusco-plaza': { name: '플라자 데 아르마스 대성당 · 라 콤파니아', desc: '안데스 붉은 화산석으로 쌓은 쿠스코 대성당과 바로크 성당이 광장을 감쌉니다.' },
          'cusco-sacsayhuaman': { name: '삭사이와만 거석 성채 · 크리스토 블랑코', desc: '쿠스코 북쪽 가파른 언덕 위 3단 톱니 모양 잉카 거석 성벽과 하얀 예수상입니다.' },
          'cusco-qorikancha': { name: '코리칸차 (태양의 신전)', desc: '잉카의 정교한 곡선 석벽 위에 스페인 산토 도밍고 수도원이 올라선 유적입니다.' }
        }
      },
      en: {
        city: { title: 'Cusco', subtitle: 'Plaza de Armas · Sacsayhuamán & Andes Valley' },
        spots: {
          'cusco-plaza': { name: 'Cusco Cathedral & Plaza de Armas', desc: 'Red-brick and sandstone colonial cathedral facing La Compañía beneath Andean ridges.' },
          'cusco-sacsayhuaman': { name: 'Sacsayhuamán Zigzag Megaliths & Cristo Blanco', desc: 'Triple-tier zigzag Inca fortress stone terraces overlooking the high valley city.' },
          'cusco-qorikancha': { name: 'Qorikancha (Temple of the Sun)', desc: 'Curved polished Inca stone sanctuary foundation supporting Santo Domingo convent.' }
        }
      },
      ja: {
        city: { title: 'クスコ (Cusco)', subtitle: 'アルマス広場 · サクサイワマン遺跡と太陽の神殿' },
        spots: {
          'cusco-plaza': { name: 'アルマス広場 · クスコ大聖堂', desc: '赤いアンデス石造の大聖堂とバロック教会が標高3400mの広場を囲みます。' },
          'cusco-sacsayhuaman': { name: 'サクサイワマン巨石要塞', desc: '市街北側の丘に築かれた三段のジグザグ巨石城壁とキリスト像です。' },
          'cusco-qorikancha': { name: 'コリカンチャ (太陽の神殿)', desc: 'インカ帝国最高の曲線石積み遺構の上に建つ修道院です。' }
        }
      }
    }
  },

  // =========================================================================
  // MEA & OCEANIA WAVE (mea): Cape Town, Doha, Auckland
  // =========================================================================
  {
    wave: 'mea',
    id: 'za-capetown-table',
    countryId: 'za',
    city: '케이프타운',
    country: '남아프리카 공화국',
    name: '케이프타운 테이블 마운틴 · V&A 워터프론트 · 그린포인트',
    emoji: '⛰️',
    lat: -33.9110,
    lon: 18.4110,
    ground: 'harbor',
    desc: '⛰️ 대서양과 거대한 테이블 마운틴 산괴가 만나는 케이프타운 — V&A 워터프론트 자이츠 모카와 시계탑, 케이프타운 스타디움, 홍백 줄무늬 그린포인트 등대와 웅장한 지형을 구현했어요.',
    realSizeM: 4200,
    isOcean: true,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -220, oy: 420, oz: -1650, tx: 140, ty: 95, tz: -280 },
    spots: [
      { id: 'capetown-waterfront', label: '⛵ V&A 워터프론트·자이츠 모카', ox: 690, oy: 125, oz: -720, tx: 1080, ty: 28, tz: -360, glow: { pick: [[1100, -285], [1061, -438]] } },
      { id: 'capetown-stadium', label: '🏟️ 케이프타운 스타디움·등대', ox: 140, oy: 245, oz: -1680, tx: -420, ty: 30, tz: -920, glow: { pick: [[14, -839], [-1024, -1066]] } },
      { id: 'capetown-tablemountain', label: '⛰️ 시그널 힐 · 테이블 마운틴', ox: 260, oy: 240, oz: -720, tx: -520, ty: 195, tz: 540, glow: { pick: [[-800, 789]] } }
    ],
    i18n: {
      ko: {
        city: { title: '케이프타운(Cape Town)', subtitle: 'V&A 워터프론트 · 그린포인트 & 테이블 마운틴' },
        spots: {
          'capetown-waterfront': { name: 'V&A 워터프론트 · 자이츠 MOCAA · 시계탑', desc: '오래된 곡물 사일로를 개조한 현대미술관과 붉은 벽돌 빅토리아 시계탑이 선 항구입니다.' },
          'capetown-stadium': { name: 'DHL 스타디움 · 그린포인트 등대', desc: '대서양 해변의 반투명 유리 지붕 경기장과 붉은 줄무늬 역사적 등대입니다.' },
          'capetown-tablemountain': { name: '시그널 힐 · 테이블 마운틴 북사면', desc: '부두에서 남쪽 시티 볼과 시그널 힐 능선 너머 거대 테이블 마운틴을 바라보는 풍경입니다.' }
        }
      },
      en: {
        city: { title: 'Cape Town', subtitle: 'V&A Waterfront · Stadium & Table Mountain Slope' },
        spots: {
          'capetown-waterfront': { name: 'V&A Waterfront · Zeitz MOCAA', desc: 'Converted concrete grain silos and Victorian red-brick clocktower beside the working basin.' },
          'capetown-stadium': { name: 'Cape Town Stadium & Green Point Lighthouse', desc: 'Illuminated mesh-bowl arena beside South Africa’s oldest red-striped beacon.' },
          'capetown-tablemountain': { name: 'Signal Hill & Table Mountain Backdrop', desc: 'Harbor vista sweeping up the green coastal slope toward Signal Hill.' }
        }
      },
      ja: {
        city: { title: 'ケープタウン (Cape Town)', subtitle: 'V&Aウォーターフロント · シグナルヒル' },
        spots: {
          'capetown-waterfront': { name: 'V&Aウォーターフロント · ツァイツMOCAA', desc: '巨大穀物サイロ美術館と赤煉瓦時計台が港を彩ります。' },
          'capetown-stadium': { name: 'ケープタウン・スタジアム · 灯台', desc: '大西洋沿岸のドーム型競技場と紅白ストライプの灯台です。' },
          'capetown-tablemountain': { name: 'シグナルヒル展望景観', desc: '港から南方の急峻な山麓へと連なる立体地形のパノラマです。' }
        }
      }
    }
  },
  {
    wave: 'mea',
    id: 'qa-doha-westbay',
    countryId: 'qa',
    city: '도하',
    country: '카타르',
    name: '도하 웨스트베이 · 이슬람예술박물관 · 수크 와키프',
    emoji: '🇶🇦',
    lat: 25.3025,
    lon: 51.5315,
    ground: 'harbor',
    desc: '🇶🇦 페르시아만 초승달 만을 두른 도하 — 다이아그리드 부르즈 도하(238m)와 모래시계 토네이도 타워가 빚어내는 웨스트베이 야경, 해상 인공섬 이슬람예술박물관(MIA), 알 파나르 나선 첨탑을 담았어요.',
    realSizeM: 4500,
    isOcean: true,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 1350, oy: 340, oz: -950, tx: -220, ty: 95, tz: -1100 },
    spots: [
      { id: 'doha-westbay', label: '🏙️ 웨스트베이(부르즈 도하·토네이도)', ox: 220, oy: 215, oz: -1540, tx: -400, ty: 120, tz: -1760, glow: { pick: [[-317, -1661], [-354, -1868], [-539, -1754], [-414, -1760]] } },
      { id: 'doha-mia', label: '🕌 이슬람예술박물관 (I.M. 페이)', ox: 1180, oy: 115, oz: 220, tx: 880, ty: 24, tz: 440, glow: { pick: [[880, 440]] } },
      { id: 'doha-souq', label: '🌀 알 파나르 나선 첨탑·수크 와키프', ox: 590, oy: 95, oz: 1320, tx: 300, ty: 20, tz: 1525, glow: { pick: [[355, 1501], [204, 1563]] } }
    ],
    i18n: {
      ko: {
        city: { title: '도하(Doha)', subtitle: '웨스트베이 마천루 · MIA & 알 파나르' },
        spots: {
          'doha-westbay': { name: '웨스트베이 (부르즈 도하 · 토네이도 · 팜 타워)', desc: '이슬람 기하학 총알형 부르즈 도하(238m)와 쌍곡선 토네이도 타워가 도하 만을 비춥니다.' },
          'doha-mia': { name: '이슬람예술박물관 (MIA)', desc: '건축 거장 I.M. 페이가 도하만 인공섬 위에 기하학적 사암 입방체로 쌓아 올린 걸작입니다.' },
          'doha-souq': { name: '알 파나르 나선 미나렛 · 수크 와키프', desc: '황금빛 나선형 첨탑을 두른 이슬람 문화센터와 전통 시장 거리입니다.' }
        }
      },
      en: {
        city: { title: 'Doha', subtitle: 'West Bay Skyline · MIA & Souq Waqif' },
        spots: {
          'doha-westbay': { name: 'West Bay Supertalls (Burj Doha & Tornado)', desc: 'Diagrid cylindrical Doha Tower, hyperboloid Tornado Tower, and twin hexagonal Palm Towers.' },
          'doha-mia': { name: 'Museum of Islamic Art (I.M. Pei)', desc: 'Stepped geometric limestone volumes standing atop a dedicated Persian Gulf peninsula.' },
          'doha-souq': { name: 'Al-Fanar Spiral Minaret & Souq Waqif', desc: 'Distinctive spiraled sandstone minaret anchoring Doha’s historic souq waterfront.' }
        }
      },
      ja: {
        city: { title: 'ドーハ (Doha)', subtitle: 'ウェストベイ超高層群 · イスラム美術館' },
        spots: {
          'doha-westbay': { name: 'ウェストベイ (ブルジュ・ドーハ · トルネード塔)', desc: '格子円筒のブルジュ・ドーハ(238m)と双曲線のトルネードタワーが湾を彩ります。' },
          'doha-mia': { name: 'イスラム美術館 (I.M.ペイ設計)', desc: '人工島に立つ白亜の幾何学建築がドーハ湾の静かな水面に浮かびます。' },
          'doha-souq': { name: 'アル・ファナル螺旋尖塔 · スーク・ワキーフ', desc: '黄金の螺旋ミナレットと伝統市場のスーク地区です。' }
        }
      }
    }
  },
  {
    wave: 'mea',
    id: 'nz-auckland-sky',
    countryId: 'nz',
    city: '오클랜드',
    country: '뉴질랜드',
    name: '오클랜드 스카이타워(328m) · 바이덕트 하버 · 페리 빌딩',
    emoji: '🇳🇿',
    lat: -36.8465,
    lon: 174.7635,
    ground: 'harbor',
    desc: '🇳🇿 돛의 도시 오클랜드 — 남반구 상징 328m 스카이타워와 야광 링, 와이테마타 항만 붉은 벽돌 페리 빌딩과 커머셜 베이(PwC) 마천루를 생생히 재현했어요.',
    realSizeM: 3400,
    isOcean: true,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -220, oy: 310, oz: -720, tx: 10, ty: 110, tz: 60 },
    spots: [
      { id: 'auckland-skytower', label: '🗼 오클랜드 스카이타워 (328m)', ox: -480, oy: 215, oz: -280, tx: -117, ty: 175, tz: 219, glow: { pick: [[-117, 219]] } },
      { id: 'auckland-waterfront', label: '⛵ 페리 빌딩 · 바이덕트 하버', ox: 540, oy: 125, oz: -620, tx: 260, ty: 75, tz: -325, glow: { pick: [[305, -387], [215, -268]] } }
    ],
    i18n: {
      ko: {
        city: { title: '오클랜드(Auckland)', subtitle: '스카이타워 (328m) · 바이덕트 하버' },
        spots: {
          'auckland-skytower': { name: '오클랜드 스카이 타워 (328m)', desc: '남반구 대표 328m 콘크리트 전망 타워와 시안·루비 야간 조명 링입니다.' },
          'auckland-waterfront': { name: '페리 빌딩 · 커머셜 베이 워터프론트', desc: '붉은 벽돌 1912년 에드워드 시대 페리 빌딩과 항만 유리 마천루 PwC 타워입니다.' }
        }
      },
      en: {
        city: { title: 'Auckland', subtitle: 'Sky Tower (328m) · Viaduct Harbour & Ferry' },
        spots: {
          'auckland-skytower': { name: 'Sky Tower (328m)', desc: 'Slim needle concrete spire rising 328m above Waitematā Harbour.' },
          'auckland-waterfront': { name: 'Ferry Building & Commercial Bay Waterfront', desc: '1912 Edwardian brick-and-sandstone ferry terminal backed by harborfront towers.' }
        }
      },
      ja: {
        city: { title: 'オークランド (Auckland)', subtitle: 'スカイタワー (328m) · ヴァイアダクト港' },
        spots: {
          'auckland-skytower': { name: 'スカイタワー (328m)', desc: '南半球を代表する高さ328mの展望タワーと夜間の彩光リングです。' },
          'auckland-waterfront': { name: 'フェリー・ビル · ウォーターフロント', desc: '1912年築の赤煉瓦フェリーターミナルと商業湾超高層ビル群です。' }
        }
      }
    }
  },
  // ==================== WAVE EU2 (Featured Norway + European Capitals) ====================
  {
    id: 'no-oslo-fjord',
    countryId: 'no',
    city: '오슬로',
    country: '노르웨이',
    name: '오슬로 오페라하우스 · 아케르스후스 요새 · 칼 요한 거리',
    emoji: '🎭',
    lat: 59.9110,
    lon: 10.7440,
    ground: 'harbor',
    desc: '🎭 오슬로 피오르드 위에 떠오른 백색 대리석 빙하 오페라하우스와 아케르스후스 요새, 쌍둥이 벽돌 시청사, 칼 요한 거리 왕궁을 구현했어요.',
    realSizeM: 3400,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 40, oy: 270, oz: 720, tx: -30, ty: 28, tz: 120 },
    spots: [
      { id: 'oslo-opera', label: '🎭 오슬로 오페라하우스 빙하 지붕', ox: 140, oy: 110, oz: 620, tx: 485, ty: 16, tz: 388, glow: { pick: [[489, 388]] } },
      { id: 'oslo-akershus', label: '🏰 아케르스후스 요새 · 쌍탑 시청사', ox: -820, oy: 145, oz: 680, tx: -495, ty: 24, tz: 240, glow: { pick: [[-436, 477], [-569, -130]] } },
      { id: 'oslo-palace', label: '👑 칼 요한 거리 · 노르웨이 왕궁', ox: -610, oy: 115, oz: -470, tx: -928, ty: 38, tz: -683, glow: { pick: [[-928, -683]] } }
    ],
    i18n: {
      ko: {
        city: { title: '오슬로(Oslo)', subtitle: '오페라하우스 빙하 지붕 · 피오르드 항구' },
        spots: {
          'oslo-opera': { name: '오슬로 오페라하우스', desc: '오슬로 피오르드 물결로 내려가는 경사 카라라 대리석 지붕과 해상 조각상입니다.' },
          'oslo-akershus': { name: '아케르스후스 요새 · 오슬로 시청사', desc: '해안을 지키는 중세 요새 첨탑과 66m 붉은 벽돌 쌍둥이 타워 시청사입니다.' },
          'oslo-palace': { name: '노르웨이 왕궁 · 칼 요한 거리', desc: '오슬로 중심 대로를 마무리하는 신고전주의 황실 궁전과 정원입니다.' }
        }
      },
      en: {
        city: { title: 'Oslo', subtitle: 'Oslo Opera House · Akershus Fjord' },
        spots: {
          'oslo-opera': { name: 'Oslo Opera House', desc: 'Walkable white Carrara marble glacier roof sloping straight into the fjord.' },
          'oslo-akershus': { name: 'Akershus Fortress & City Hall', desc: 'Medieval headland bastion paired with Oslo’s twin brick civic towers.' },
          'oslo-palace': { name: 'Royal Palace & Karl Johans Gate', desc: 'Neoclassical crown atop Oslo’s central ceremonial promenade.' }
        }
      },
      ja: {
        city: { title: 'オスロ (Oslo)', subtitle: 'オペラハウス · フィヨルド港湾' },
        spots: {
          'oslo-opera': { name: 'オスロ・オペラハウス', desc: 'フィヨルドの水辺へ傾斜する白い大理石の氷山屋根です。' },
          'oslo-akershus': { name: 'アーケシュフース城 · 市庁舎', desc: '湾岸を見守る中世城塞と赤煉瓦の双塔市庁舎です。' },
          'oslo-palace': { name: 'ノルウェー王宮', desc: 'カール・ヨハン通りの突き当たりに建つ新古典主義の宮殿です。' }
        }
      }
    }
  },
  {
    id: 'at-vienna-ring',
    countryId: 'at',
    city: '빈',
    country: '오스트리아',
    name: '빈 슈테판 대성당 · 호프부르크 왕궁 · 링슈트라세',
    emoji: '🎻',
    lat: 48.2075,
    lon: 16.3700,
    ground: 'city',
    desc: '🎻 136m 슈테판 대성당 첨탑과 합스부르크 호프부르크 왕궁, 빈 국립오페라극장, 고딕 시청사 링슈트라세를 구현했어요.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -360, oy: 340, oz: 580, tx: -120, ty: 38, tz: 40 },
    spots: [
      { id: 'vienna-stephans', label: '⛪ 성 슈테판 대성당 (136m)', ox: -60, oy: 165, oz: 120, tx: 227, ty: 65, tz: -110, glow: { pick: [[227, -110]] } },
      { id: 'vienna-hofburg', label: '👑 호프부르크 왕궁 · 영웅광장', ox: -680, oy: 145, oz: 350, tx: -290, ty: 28, tz: 139, glow: { pick: [[-290, 139]] } },
      { id: 'vienna-rathaus', label: '🏛️ 빈 시청사 · 오페라극장', ox: -560, oy: 115, oz: -370, tx: -914, ty: 45, tz: -366, glow: { pick: [[-914, -366]] } }
    ],
    i18n: {
      ko: {
        city: { title: '빈(Vienna)', subtitle: '슈테판 대성당 · 호프부르크 왕궁' },
        spots: {
          'vienna-stephans': { name: '성 슈테판 대성당 (Stephansdom)', desc: '모자이크 지붕과 136m 고딕 남첨탑이 우뚝 솟은 빈 구시가지의 상징입니다.' },
          'vienna-hofburg': { name: '호프부르크 왕궁 (Hofburg)', desc: '합스부르크 제국의 부채꼴 노이에 부르크 날개와 청동 돔 회랑입니다.' },
          'vienna-rathaus': { name: '빈 시청사 (Rathaus)', desc: '링슈트라세 공원 너머 오열 고딕 첨탑이 늘어선 네오고딕 시청사입니다.' }
        }
      },
      en: {
        city: { title: 'Vienna', subtitle: 'Stephansdom · Hofburg & Ringstraße' },
        spots: {
          'vienna-stephans': { name: 'St. Stephen’s Cathedral (136m)', desc: 'Soaring Gothic Steffl needle spire and patterned tile nave in Vienna’s core.' },
          'vienna-hofburg': { name: 'Hofburg Imperial Palace', desc: 'Sweeping Neue Burg limestone crescent and copper cupola facing Heldenplatz.' },
          'vienna-rathaus': { name: 'Wiener Rathaus', desc: 'Five-spire Neo-Gothic City Hall framed across Rathauspark lawns.' }
        }
      },
      ja: {
        city: { title: 'ウィーン (Vienna)', subtitle: 'シュテファン大聖堂 · ホーフブルク王宮' },
        spots: {
          'vienna-stephans': { name: 'シュテファン大聖堂 (136m)', desc: 'モザイク屋根と136mの高さを誇るウィーン旧市街の象徴です。' },
          'vienna-hofburg': { name: 'ホーフブルク王宮', desc: '英雄広場を囲む弧状の新王宮ファサードと銅板ドームです。' },
          'vienna-rathaus': { name: 'ウィーン市庁舎', desc: '5つの尖塔が並ぶネオゴシック様式の壮麗な市庁舎です。' }
        }
      }
    }
  },
  {
    id: 'hu-budapest-danube',
    countryId: 'hu',
    city: '부다페스트',
    country: '헝가리',
    name: '부다페스트 국회의사당 · 세체니 다리 · 부다 성',
    emoji: '🏰',
    lat: 47.5015,
    lon: 19.0420,
    ground: 'harbor',
    desc: '🏰 도나우강을 마주한 96m 헝가리 국회의사당 돔, 세체니 사슬다리, 부다 성 왕궁과 어부의 요새 야경을 구현했어요.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -360, oy: 280, oz: 120, tx: 40, ty: 38, tz: -60 },
    spots: [
      { id: 'budapest-parliament', label: '🏛️ 헝가리 국회의사당 (96m 돔)', ox: -240, oy: 130, oz: -620, tx: 281, ty: 45, tz: -617, glow: { pick: [[281, -617]] } },
      { id: 'budapest-chainbridge', label: '🌉 세체니 사슬다리 · 부다 성', ox: 160, oy: 145, oz: -80, tx: 10, ty: 45, tz: 360, glow: { pick: [[114, 284], [-186, 632]] } },
      { id: 'budapest-bastion', label: '🏰 어부의 요새 · 마차시 성당', ox: 40, oy: 125, oz: -40, tx: -545, ty: 78, tz: -70, glow: { pick: [[-538, -81], [-581, -57]] } }
    ],
    i18n: {
      ko: {
        city: { title: '부다페스트(Budapest)', subtitle: '국회의사당 · 세체니 다리 · 도나우' },
        spots: {
          'budapest-parliament': { name: '헝가리 국회의사당', desc: '도나우 동쪽 강변을 수놓는 268m 길이 네오고딕 날개와 96m 붉은 돔입니다.' },
          'budapest-chainbridge': { name: '세체니 사슬다리 · 부다 성', desc: '부다와 페스트를 잇는 석조 개선문 사슬 현수교와 언덕 위 왕궁입니다.' },
          'budapest-bastion': { name: '어부의 요새 · 마차시 성당', desc: '백색 로마네스크 회랑 첨탑과 부다 언덕 고딕 성당의 파노라마입니다.' }
        }
      },
      en: {
        city: { title: 'Budapest', subtitle: 'Parliament · Chain Bridge & Danube' },
        spots: {
          'budapest-parliament': { name: 'Hungarian Parliament (96m)', desc: '268m Gothic-Revival riverfront wings crowned by a crimson-gold ribbed dome.' },
          'budapest-chainbridge': { name: 'Széchenyi Chain Bridge & Buda Castle', desc: 'Triumphal stone suspension piers linking Pest to hillside Buda Royal Palace.' },
          'budapest-bastion': { name: 'Fisherman’s Bastion & Matthias Church', desc: 'Turreted white limestone terraces overlooking the Danube bend.' }
        }
      },
      ja: {
        city: { title: 'ブダペスト (Budapest)', subtitle: '国会議事堂 · くさり橋 · ドナウ川' },
        spots: {
          'budapest-parliament': { name: 'ハンガリー国会議事堂 (96m)', desc: 'ドナウ東岸に広がるネオゴシック翼棟と深紅の中央ドームです。' },
          'budapest-chainbridge': { name: 'セーチェーニ鎖橋 · ブダ城', desc: '石造凱旋橋脚と丘の上のブダ王宮を結ぶ歴史的吊り橋です。' },
          'budapest-bastion': { name: '漁夫の砦 · マーチャーシュ聖堂', desc: '白亜の小塔群とゴシック尖塔が並ぶブダ丘の展望台です。' }
        }
      }
    }
  },
  {
    id: 'pt-lisbon-tejo',
    countryId: 'pt',
    city: '리스본',
    country: '포르투갈',
    name: '리스본 코메르시우 광장 · 4월 25일 다리 · 알파마',
    emoji: '🚋',
    lat: 38.7060,
    lon: -9.1550,
    ground: 'harbor',
    desc: '🚋 테주 강변 노란 아케이드 코메르시우 광장과 아우구스타 개선문, 4월 25일 붉은 현수교, 산타 주스타 엘리베이터와 상 조르즈 성을 구현했어요.',
    realSizeM: 5300,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 420, oy: 380, oz: 980, tx: 120, ty: 45, tz: -120 },
    spots: [
      { id: 'lisbon-comercio', label: '🏛️ 코메르시우 광장 · 아우구스타 개선문', ox: 1590, oy: 110, oz: 260, tx: 1606, ty: 26, tz: -185, glow: { pick: [[1606, -185]] } },
      { id: 'lisbon-bridge', label: '🌉 4월 25일 현수교 (테주강)', ox: -1280, oy: 190, oz: 550, tx: -2004, ty: 85, tz: 655, glow: { pick: [[-2004, 150], [-2004, 1160]] } },
      { id: 'lisbon-castelo', label: '🏰 산타 주스타 · 상 조르즈 성', ox: 1260, oy: 165, oz: -280, tx: 1620, ty: 65, tz: -780, glow: { pick: [[1355, -681], [1860, -885]] } }
    ],
    i18n: {
      ko: {
        city: { title: '리스본(Lisbon)', subtitle: '코메르시우 광장 · 4월 25일 다리' },
        spots: {
          'lisbon-comercio': { name: '코메르시우 광장 · 아우구스타 아치', desc: '대항해시대 대서양의 관문이었던 테주 강변 황금빛 U자 열주 광장입니다.' },
          'lisbon-bridge': { name: '4월 25일 다리 (Ponte 25 de Abril)', desc: '테주 강구를 가로지르는 높이 190m 주홍색 쌍둥이 강철 현수교입니다.' },
          'lisbon-castelo': { name: '산타 주스타 · 상 조르즈 성', desc: '바익사 시내를 잇는 철제 고딕 엘리베이터와 알파마 언덕 위 중세 성채입니다.' }
        }
      },
      en: {
        city: { title: 'Lisbon', subtitle: 'Praça do Comércio · 25 de Abril Bridge' },
        spots: {
          'lisbon-comercio': { name: 'Praça do Comércio & Augusta Arch', desc: 'Tejo riverfront yellow Pombaline colonnade framed by marble harbor pillars.' },
          'lisbon-bridge': { name: '25 de Abril Suspension Bridge', desc: 'Iconic 190m vermilion steel H-towers and main cables spanning the Tagus.' },
          'lisbon-castelo': { name: 'Santa Justa Lift & São Jorge Castle', desc: 'Neo-Gothic iron elevator tower and hilltop citadel crowning Alfama slopes.' }
        }
      },
      ja: {
        city: { title: 'リスボン (Lisbon)', subtitle: 'コメルシオ広場 · 4月25日橋' },
        spots: {
          'lisbon-comercio': { name: 'コメルシオ広場 · 凱旋門', desc: 'テージョ川に開かれた黄金色の回廊広場と海の玄関口です。' },
          'lisbon-bridge': { name: '4月25日橋', desc: 'テージョ川を跨ぐ高さ190mの朱色の長大吊り橋です。' },
          'lisbon-castelo': { name: 'サンタ・ジュスタ · サン・ジョルジェ城', desc: '鉄製エレベーター塔とアルファマの丘に建つ中世城塞です。' }
        }
      }
    }
  },
  {
    id: 'se-stockholm-gamlastan',
    countryId: 'se',
    city: '스톡홀름',
    country: '스웨덴',
    name: '스톡홀름 감라스탄 · 왕궁 · 시청사 황금탑',
    emoji: '👑',
    lat: 59.3265,
    lon: 18.0660,
    ground: 'harbor',
    desc: '👑 북유럽의 베네치아 스톡홀름 다도해 — 감라스탄 스웨덴 왕궁과 대성당, 리다르홀멘 주철 첨탑, 106m 시청사 황금 세 왕관 탑을 구현했어요.',
    realSizeM: 3300,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -120, oy: 290, oz: 540, tx: -40, ty: 28, tz: -10 },
    spots: [
      { id: 'stockholm-palace', label: '👑 감라스탄 스웨덴 왕궁 · 대성당', ox: 620, oy: 120, oz: -380, tx: 300, ty: 28, tz: -40, glow: { pick: [[308, -59], [246, 85]] } },
      { id: 'stockholm-cityhall', label: '🏛️ 스톡홀름 시청사 (106m 황금탑)', ox: -260, oy: 115, oz: 260, tx: -625, ty: 45, tz: -119, glow: { pick: [[-625, -119]] } },
      { id: 'stockholm-riddar', label: '⛪ 리다르홀멘 교회 주철 첨탑 (87m)', ox: -480, oy: 120, oz: 450, tx: -75, ty: 38, tz: 206, glow: { pick: [[-75, 206]] } }
    ],
    i18n: {
      ko: {
        city: { title: '스톡홀름(Stockholm)', subtitle: '감라스탄 · 왕궁 · 시청사 황금탑' },
        spots: {
          'stockholm-palace': { name: '스톡홀름 왕궁 · 스토르쉬르칸', desc: '섬 위 구시가지 감라스탄에 자리한 바로크 왕궁과 구리 첨탑 대성당입니다.' },
          'stockholm-cityhall': { name: '스톡홀름 시청사 (Stadshuset)', desc: '노벨상 만찬이 열리는 붉은 벽돌 호반 청사와 106m 세 왕관 황금 탑입니다.' },
          'stockholm-riddar': { name: '리다르홀멘 교회 (Riddarholmskyrkan)', desc: '물길 위에 비치는 87m 검은 투조 주철 고딕 첨탑입니다.' }
        }
      },
      en: {
        city: { title: 'Stockholm', subtitle: 'Gamla Stan · Royal Palace & City Hall' },
        spots: {
          'stockholm-palace': { name: 'Royal Palace & Storkyrkan', desc: 'Baroque limestone quadrangle and copper cathedral spire crowning Gamla Stan island.' },
          'stockholm-cityhall': { name: 'Stockholm City Hall (106m)', desc: 'Dark-brick waterfront palazzo topped by gilded Three Crowns spire.' },
          'stockholm-riddar': { name: 'Riddarholmen Church (87m)', desc: 'Openwork cast-iron Gothic spire rising beside Riddarfjärden.' }
        }
      },
      ja: {
        city: { title: 'ストックホルム (Stockholm)', subtitle: 'ガムラスタン · 王宮 · 市庁舎' },
        spots: {
          'stockholm-palace': { name: 'ストックホルム王宮 · 大聖堂', desc: '旧市街ガムラスタンの島に建つバロック宮殿と尖塔です。' },
          'stockholm-cityhall': { name: 'ストックホルム市庁舎 (106m)', desc: 'ノーベル賞晩餐会が開かれる赤煉瓦庁舎と黄金の三王冠の塔です。' },
          'stockholm-riddar': { name: 'リッダーホルメン教会', desc: '水面に映える高さ87mの透かし鋳鉄尖塔です。' }
        }
      }
    }
  },
  {
    id: 'hr-dubrovnik-walls',
    countryId: 'hr',
    city: '두브로브니크',
    country: '크로아티아',
    name: '두브로브니크 성벽 구시가지 · 스트라둔 · 옛 항구',
    emoji: '🧱',
    lat: 42.6415,
    lon: 18.1095,
    ground: 'harbor',
    desc: '🧱 아드리아해 절벽 위 완벽히 보존된 중세 석조 성벽과 민체타 망루, 로브리예나츠 해안 요새, 스트라둔 대리석 거리를 구현했어요.',
    realSizeM: 3000,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 260, oy: 210, oz: 540, tx: -30, ty: 24, tz: 20 },
    spots: [
      { id: 'dubrovnik-walls', label: '🧱 아드리아해 성벽 · 구시가지', ox: 380, oy: 145, oz: 420, tx: -10, ty: 25, tz: 20, glow: { pick: [[-88, -163], [97, 129], [68, 177]] } },
      { id: 'dubrovnik-lovrijenac', label: '🏰 로브리예나츠 해상 절벽 요새', ox: -680, oy: 120, oz: 380, tx: -260, ty: 30, tz: 10, glow: { pick: [[-429, 83], [-278, 63]] } }
    ],
    i18n: {
      ko: {
        city: { title: '두브로브니크(Dubrovnik)', subtitle: '아드리아해 중세 성벽 · 로브리예나츠' },
        spots: {
          'dubrovnik-walls': { name: '두브로브니크 성벽 · 민체타 탑', desc: '주홍빛 지붕 구시가지와 렉터 궁전·대성당 돔을 둘러싼 장대한 석조 성벽입니다.' },
          'dubrovnik-lovrijenac': { name: '로브리예나츠 해상 절벽 요새', desc: '아드리아해 37m 암벽 끝에 우뚝 솟은 필라 만 수호 요새입니다.' }
        }
      },
      en: {
        city: { title: 'Dubrovnik', subtitle: 'Adriatic City Walls & Fort Lovrijenac' },
        spots: {
          'dubrovnik-walls': { name: 'City Walls & Old Town Harbor', desc: 'Intact limestone ramparts, Minčeta keep, Rector’s Palace, and Cathedral dome.' },
          'dubrovnik-lovrijenac': { name: 'Fort Lovrijenac & Bokar', desc: 'Sheer 37m cliffside Adriatic citadel guarding Pile Bay harbor.' }
        }
      },
      ja: {
        city: { title: 'ドブロヴニク (Dubrovnik)', subtitle: 'アドリア海城壁 · ロヴリイェナツ要塞' },
        spots: {
          'dubrovnik-walls': { name: '旧市街城壁 · ミンチェタの塔', desc: 'アドリア海に突き出た半島を囲む石灰岩の重厚な城壁群です。' },
          'dubrovnik-lovrijenac': { name: 'ロヴリイェナツ海上要塞', desc: '切り立った海蝕崖の上に築かれたドゥブロヴニクの守りです。' }
        }
      }
    }
  },
  // ==================== WAVE EU3 (Central, Nordic & Eastern Europe) ====================
  {
    id: 'ch-zurich-limmat',
    countryId: 'ch',
    city: '취리히',
    country: '스위스',
    name: '취리히 그로스뮌스터 · 프라우뮌스터 · 리마트강',
    emoji: '⛪',
    lat: 47.3700,
    lon: 8.5420,
    ground: 'city',
    desc: '⛪ 취리히 호수와 리마트강 양안에 솟은 그로스뮌스터 쌍탑, 프라우뮌스터 청록 첨탑, 유럽 최대 시계탑 성 피터 교회를 구현했어요.',
    realSizeM: 3200,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 80, oy: 240, oz: 580, tx: 30, ty: 35, tz: -20 },
    spots: [
      { id: 'zurich-limmat', label: '⛪ 그로스뮌스터 · 프라우뮌스터', ox: 45, oy: 125, oz: 540, tx: 55, ty: 38, tz: 20, glow: { pick: [[157, -7], [-60, 27]] } },
      { id: 'zurich-stpeter', label: '🕰️ 성 피터 대형 시계탑 · 린덴호프', ox: 110, oy: 105, oz: -240, tx: -85, ty: 35, tz: -115, glow: { pick: [[-95, -124]] } }
    ],
    i18n: {
      ko: {
        city: { title: '취리히(Zurich)', subtitle: '그로스뮌스터 · 프라우뮌스터 · 리마트강' },
        spots: {
          'zurich-limmat': { name: '그로스뮌스터 · 프라우뮌스터', desc: '로마네스크 붉은 지붕 쌍탑과 청록빛 바늘 첨탑이 리마트강을 사이에 두고 마주 봅니다.' },
          'zurich-stpeter': { name: '성 피터 시계탑 · 린덴호프', desc: '유럽에서 가장 큰 교회 시계판을 지닌 첨탑과 강변 언덕 풍경입니다.' }
        }
      },
      en: {
        city: { title: 'Zurich', subtitle: 'Grossmünster · Fraumünster & Limmat' },
        spots: {
          'zurich-limmat': { name: 'Grossmünster & Fraumünster', desc: 'Romanesque twin-tower landmark facing teal copper spire across Quaibrücke.' },
          'zurich-stpeter': { name: 'St. Peter’s Clock Tower', desc: 'Old Town spire holding Europe’s largest church clock face.' }
        }
      },
      ja: {
        city: { title: 'チューリッヒ (Zurich)', subtitle: 'グロスミュンスター · リマト川' },
        spots: {
          'zurich-limmat': { name: 'グロスミュンスター · フラウミュンスター', desc: 'リマト川越しに双塔と緑青の尖塔が向き合うチューリッヒの顔です。' },
          'zurich-stpeter': { name: '聖ペーター教会', desc: 'ヨーロッパ最大の文字盤をもつ時計塔がそびえます。' }
        }
      }
    }
  },
  {
    id: 'be-bruges-belfry',
    countryId: 'be',
    city: '브뤼헤',
    country: '벨기에',
    name: '브뤼헤 마르크트 종루 · 운하 도시 · 사랑의 호수',
    emoji: '🔔',
    lat: 51.2065,
    lon: 3.2255,
    ground: 'city',
    desc: '🔔 플랑드르 중세 무역도시 브뤼헤의 83m 마르크트 광장 종루와 115.5m 성모 교회 벽돌 첨탑, 구불구불한 운하를 구현했어요.',
    realSizeM: 3100,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -220, oy: 210, oz: 450, tx: -30, ty: 42, tz: 0 },
    spots: [
      { id: 'bruges-belfry', label: '🔔 브뤼헤 종루 · 마르크트 광장', ox: -120, oy: 95, oz: -380, tx: -50, ty: 42, tz: -192, glow: { pick: [[-50, -192], [114, -180]] } },
      { id: 'bruges-ourlady', label: '⛪ 성모 교회 (115m 벽돌 첨탑)', ox: -160, oy: 135, oz: 540, tx: -95, ty: 48, tz: 195, glow: { pick: [[-79, 201], [-274, 114]] } }
    ],
    i18n: {
      ko: {
        city: { title: '브뤼헤(Bruges)', subtitle: '마르크트 종루 · 성모 교회 · 운하' },
        spots: {
          'bruges-belfry': { name: '브뤼헤 종루 (Belfort, 83m)', desc: '마르크트 광장을 지배하는 팔각 중세 종탑과 고딕 시청사입니다.' },
          'bruges-ourlady': { name: '브뤼헤 성모 교회 (115.5m)', desc: '미켈란젤로 성모상이 있는 세계 2위 높이 벽돌 첨탑과 운하 지구입니다.' }
        }
      },
      en: {
        city: { title: 'Bruges', subtitle: 'Belfry of Bruges · Canals & Our Lady' },
        spots: {
          'bruges-belfry': { name: 'Belfry of Bruges (83m)', desc: 'Octagonal medieval stone lantern rising over Markt Square and Stadhuis.' },
          'bruges-ourlady': { name: 'Church of Our Lady (115.5m)', desc: 'Soaring brickwork gothic spire framing Bruges’ historic canals.' }
        }
      },
      ja: {
        city: { title: 'ブルージュ (Bruges)', subtitle: 'マルクト広場の鐘楼 · 運河の街' },
        spots: {
          'bruges-belfry': { name: 'ブルージュの鐘楼 (83m)', desc: '中世市場広場を見下ろす八角形の石造鐘楼です。' },
          'bruges-ourlady': { name: '聖母教会 (115.5m)', desc: '世界有数の高さを誇る煉瓦造りのゴシック尖塔です。' }
        }
      }
    }
  },
  {
    id: 'dk-copenhagen-nyhavn',
    countryId: 'dk',
    city: '코펜하겐',
    country: '덴마크',
    name: '코펜하겐 뉘하운 운하 · 아말리엔보르 궁전 · 오페라',
    emoji: '⛵',
    lat: 55.6805,
    lon: 12.5890,
    ground: 'harbor',
    desc: '⛵ 형형색색 뉘하운 운하 가옥과 목조 범선, 아말리엔보르 팔각 궁전과 프레데릭 대리석 돔, 코펜하겐 오페라하우스를 구현했어요.',
    realSizeM: 3400,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 420, oy: 210, oz: 120, tx: 160, ty: 24, tz: -120 },
    spots: [
      { id: 'cph-nyhavn', label: '⛵ 뉘하운 알록달록 운하 · 범선', ox: 460, oy: 68, oz: 95, tx: 105, ty: 12, tz: 35, glow: { pick: [[54, 56]] } },
      { id: 'cph-amalienborg', label: '👑 아말리엔보르 · 프레데릭 돔', ox: 590, oy: 110, oz: -280, tx: 165, ty: 38, tz: -435, glow: { pick: [[255, -383], [34, -498]] } },
      { id: 'cph-opera', label: '🎭 코펜하겐 오페라 · 항만', ox: 350, oy: 85, oz: -130, tx: 738, ty: 16, tz: -148, glow: { pick: [[738, -148]] } }
    ],
    i18n: {
      ko: {
        city: { title: '코펜하겐(Copenhagen)', subtitle: '뉘하운 운하 · 아말리엔보르 궁전' },
        spots: {
          'cph-nyhavn': { name: '뉘하운 운하 (Nyhavn)', desc: '파스텔·적갈색 박공 집과 범선 돛대가 늘어선 안데르센의 운하 항구입니다.' },
          'cph-amalienborg': { name: '아말리엔보르 · 프레데릭 대리석 교회', desc: '네 동 로코코 왕궁과 정면에 맞닿은 46m 청록 구리 돔 성당입니다.' },
          'cph-opera': { name: '코펜하겐 오페라하우스', desc: '운하 건너 왕궁을 마주보며 떠 있는 대형 캔틸레버 지붕 극장입니다.' }
        }
      },
      en: {
        city: { title: 'Copenhagen', subtitle: 'Nyhavn Canal · Amalienborg & Opera' },
        spots: {
          'cph-nyhavn': { name: 'Nyhavn Waterfront Gables', desc: 'Colorful 17th-century merchant townhouses lining historic wooden canal boats.' },
          'cph-amalienborg': { name: 'Amalienborg & Marble Church', desc: 'Octagonal royal palace plaza aligned with Marmorkirken’s green copper dome.' },
          'cph-opera': { name: 'Copenhagen Opera House', desc: 'Cantilevered harborfront maple-roof auditorium on Holmen island.' }
        }
      },
      ja: {
        city: { title: 'コペンハーゲン (Copenhagen)', subtitle: 'ニューハウン · アマリエンボー宮殿' },
        spots: {
          'cph-nyhavn': { name: 'ニューハウン運河', desc: '色とりどりの切妻木造家屋と帆船が並ぶ人気の運河です。' },
          'cph-amalienborg': { name: 'アマリエンボー宮殿 · 大理石教会', desc: '八角広場を囲む王宮翼棟と巨大な緑青のドーム教会です。' },
          'cph-opera': { name: 'コペンハーゲン・オペラハウス', desc: '王宮正面の対岸に張り出す大庇が特徴の歌劇場です。' }
        }
      }
    }
  },
  {
    id: 'is-reykjavik-hallgrim',
    countryId: 'is',
    city: '레이캬비크',
    country: '아이슬란드',
    name: '레이캬비크 할그림스키르캬 · 하르파 · 선 보야저',
    emoji: '🧊',
    lat: 64.1455,
    lon: -21.9310,
    ground: 'harbor',
    desc: '🧊 북위 64도 아이슬란드 수도의 현무암 주상절리 할그림스키르캬 성당(74.5m)과 유리 벌집 하르파 콘서트홀, 해안 선 보야저를 구현했어요.',
    realSizeM: 3300,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 120, oy: 210, oz: -680, tx: 110, ty: 38, tz: 20 },
    spots: [
      { id: 'reyk-hallgrim', label: '⛪ 할그림스키르캬 주상절리 첨탑 (74.5m)', ox: -95, oy: 130, oz: 450, tx: 207, ty: 65, tz: 410, glow: { pick: [[207, 410]] } },
      { id: 'reyk-harpa', label: '🧊 하르파 유리 콘서트홀 · 선 보야저', ox: 140, oy: 85, oz: -860, tx: -88, ty: 24, tz: -542, glow: { pick: [[-88, -542], [424, -235]] } }
    ],
    i18n: {
      ko: {
        city: { title: '레이캬비크(Reykjavik)', subtitle: '할그림스키르캬 · 하르파 · 팍사플로이' },
        spots: {
          'reyk-hallgrim': { name: '할그림스키르캬 (74.5m)', desc: '아이슬란드 화산 현무암 주상절리를 본뜬 좌우 계단식 콘크리트 대성당입니다.' },
          'reyk-harpa': { name: '하르파 콘서트홀 · 선 보야저', desc: '항구 부두 위 반짝이는 현무암 유리 벌집 극장과 바이킹 해안 조형물입니다.' }
        }
      },
      en: {
        city: { title: 'Reykjavik', subtitle: 'Hallgrímskirkja · Harpa & Sun Voyager' },
        spots: {
          'reyk-hallgrim': { name: 'Hallgrímskirkja (74.5m)', desc: 'Expressionist stepped basalt-column spire crowning Reykjavik’s hill.' },
          'reyk-harpa': { name: 'Harpa Concert Hall & Sun Voyager', desc: 'Quayside crystalline basalt glass hall and steel Viking keel sculpture.' }
        }
      },
      ja: {
        city: { title: 'レイキャビク (Reykjavik)', subtitle: 'ハットルグリムス教会 · ハルパ' },
        spots: {
          'reyk-hallgrim': { name: 'ハットルグリムス教会 (74.5m)', desc: '火山の柱状節理を模した階段状の表現主義教会です。' },
          'reyk-harpa': { name: 'ハルパ · サン・ボイジャー', desc: 'ガラスハニカム外観の音楽堂と海辺のヴァイキング船モニュメントです。' }
        }
      }
    }
  },
  {
    id: 'ru-moscow-kremlin',
    countryId: 'ru',
    city: '모스크바',
    country: '러시아',
    name: '모스크바 붉은 광장 · 성 바실리 대성당 · 크렘린',
    emoji: '🕌',
    lat: 55.7505,
    lon: 37.6175,
    ground: 'city',
    desc: '🕌 붉은 광장을 수놓는 성 바실리 대성당 9색 양파 돔, 스파스카야 붉은 별 시계탑과 크렘린 성벽, 구세주 그리스도 대성당 황금 돔을 구현했어요.',
    realSizeM: 3400,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -160, oy: 260, oz: 420, tx: 100, ty: 38, tz: -140 },
    spots: [
      { id: 'moscow-redsquare', label: '🕌 붉은 광장 · 성 바실리 · 스파스카야', ox: 288, oy: 74, oz: -425, tx: 295, ty: 32, tz: -215, glow: { pick: [[346, -220], [245, -228]] } },
      { id: 'moscow-kremlin', label: '🏰 대 크렘린 궁전 · 모스크바강', ox: -290, oy: 115, oz: 390, tx: -80, ty: 42, tz: 20, glow: { pick: [[-107, 1]] } },
      { id: 'moscow-saviour', label: '✨ 구세주 그리스도 대성당 (103m)', ox: -480, oy: 115, oz: 960, tx: -764, ty: 48, tz: 698, glow: { pick: [[-764, 698]] } }
    ],
    i18n: {
      ko: {
        city: { title: '모스크바(Moscow)', subtitle: '붉은 광장 · 성 바실리 · 크렘린' },
        spots: {
          'moscow-redsquare': { name: '붉은 광장 · 성 바실리 대성당', desc: '채색 양파 돔 9개가 모인 성 바실리 대성당과 크렘린 붉은 별 시계탑입니다.' },
          'moscow-kremlin': { name: '모스크바 크렘린 궁전', desc: '모스크바강 제방 위 적벽돌 성벽과 황금빛 궁전 돔 스카이라인입니다.' },
          'moscow-saviour': { name: '구세주 그리스도 대성당 (103m)', desc: '다섯 황금 돔이 눈부신 모스크바강변 백색 대성당입니다.' }
        }
      },
      en: {
        city: { title: 'Moscow', subtitle: 'Red Square · St. Basil’s & Kremlin' },
        spots: {
          'moscow-redsquare': { name: 'Red Square & St. Basil’s', desc: 'Nine polychrome onion domes flanking Spasskaya Kremlin Gate and GUM.' },
          'moscow-kremlin': { name: 'Grand Kremlin Palace', desc: 'Red-brick riverside fortress ramparts and golden cathedral domes.' },
          'moscow-saviour': { name: 'Cathedral of Christ the Saviour', desc: 'Monumental 103m white cathedral crowned by five golden cupolas.' }
        }
      },
      ja: {
        city: { title: 'モスクワ (Moscow)', subtitle: '赤の広場 · 聖ワシリイ大聖堂 · クレムリン' },
        spots: {
          'moscow-redsquare': { name: '赤の広場 · 聖ワシリイ大聖堂', desc: '色鮮やかな玉ねぎ屋根とクレムリン赤い星の時計塔が並ぶ広場です。' },
          'moscow-kremlin': { name: 'クレムリン大宮殿', desc: 'モスクワ川沿いの赤煉瓦城壁と黄金ドーム群です。' },
          'moscow-saviour': { name: '救世主ハリストス大聖堂', desc: '高さ103mの白亜の大聖堂と5つの黄金ドームです。' }
        }
      }
    }
  },
  {
    id: 'pl-krakow-wawel',
    countryId: 'pl',
    city: '크라쿠프',
    country: '폴란드',
    name: '크라쿠프 중앙 광장 · 성 마리아 성당 · 바벨 성',
    emoji: '🐉',
    lat: 50.0575,
    lon: 19.9370,
    ground: 'city',
    desc: '🐉 중세 왕도 크라쿠프의 중앙 광장 직물회관(수키엔니체)과 성 마리아 비대칭 쌍탑, 비스와강 위 바벨 성과 황금 돔을 구현했어요.',
    realSizeM: 3100,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -340, oy: 240, oz: 180, tx: 20, ty: 38, tz: -60 },
    spots: [
      { id: 'krakow-rynek', label: '🏛️ 중앙 광장 수키엔니체 · 성 마리아', ox: -45, oy: 98, oz: -555, tx: 92, ty: 40, tz: -463, glow: { pick: [[25, -466], [176, -461]] } },
      { id: 'krakow-wawel', label: '🏰 바벨 왕궁 · 황금 지그문트 돔', ox: -410, oy: 120, oz: 590, tx: -60, ty: 40, tz: 325, glow: { pick: [[-28, 332], [-107, 315]] } }
    ],
    i18n: {
      ko: {
        city: { title: '크라쿠프(Krakow)', subtitle: '중앙 광장 · 성 마리아 · 바벨 성' },
        spots: {
          'krakow-rynek': { name: '중앙 시장 광장 · 성 마리아 성당', desc: '르네상스 수키엔니체 회관과 황금 왕관을 쓴 비대칭 고딕 쌍탑 성당입니다.' },
          'krakow-wawel': { name: '바벨 왕성 · 대성당 황금 돔', desc: '비스와강 굽이 언덕 위 폴란드 역대 왕조의 석조 요새와 황금 예배당 돔입니다.' }
        }
      },
      en: {
        city: { title: 'Kraków', subtitle: 'Rynek Główny · St. Mary’s & Wawel Castle' },
        spots: {
          'krakow-rynek': { name: 'Cloth Hall & St. Mary’s Basilica', desc: 'Renaissance Sukiennice market arcade and asymmetric golden-crown towers.' },
          'krakow-wawel': { name: 'Wawel Royal Castle & Cathedral', desc: 'Fortified limestone hill palace and golden Sigismund Chapel above the Vistula.' }
        }
      },
      ja: {
        city: { title: 'クラクフ (Krakow)', subtitle: '中央市場広場 · ヴァヴェル城' },
        spots: {
          'krakow-rynek': { name: '織物会館 · 聖マリア聖堂', desc: '広大な市場広場と金の冠を戴く非対称双塔のゴシック聖堂です。' },
          'krakow-wawel': { name: 'ヴァヴェル王宮 · 大聖堂', desc: 'ヴィスワ川の湾曲部を見下ろす古都の王城と黄金ドームです。' }
        }
      }
    }
  },
  // ==================== WAVE WORLD2 (Asia, Silk Road & MENA) ====================
  {
    id: 'kh-siemreap-angkor',
    countryId: 'kh',
    city: '시엠립',
    country: '캄보디아',
    name: '앙코르와트 사원군 · 바이욘 사원 · 대형 해자',
    emoji: '🛕',
    lat: 13.4265,
    lon: 103.8645,
    ground: 'garden',
    desc: '🛕 크메르 제국의 상징 앙코르와트 5연꽃 탑과 서쪽 참배로·해자, 앙코르 톰 바이욘 인면상 사원과 남문을 밀림과 수면 경계 위에 3D로 구현했어요.',
    realSizeM: 4000,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -750, oy: 280, oz: 1250, tx: 60, ty: 25, tz: 1560 },
    spots: [
      { id: 'angkor-wat', label: '🛕 앙코르와트 5연꽃 탑 · 해자 참배로', ox: -640, oy: 145, oz: 1740, tx: 90, ty: 24, tz: 1560, glow: { pick: [[258, 1563], [-292, 1556]] } },
      { id: 'angkor-bayon', label: '🗿 앙코르 톰 바이욘 사원 · 남문', ox: -320, oy: 110, oz: -1350, tx: -609, ty: 26, tz: -1641, glow: { pick: [[-609, -1641], [-540, -118]] } }
    ],
    i18n: {
      ko: {
        city: { title: '시엠립 · 앙코르(Siem Reap)', subtitle: '앙코르와트 · 바이욘 · 대형 해자' },
        spots: {
          'angkor-wat': { name: '앙코르와트 중앙 성소 · 서쪽 해자', desc: '거대한 사각 해자를 건너 서쪽 고푸라와 5개 연꽃 봉우리 사원으로 이어지는 사암 참배로입니다.' },
          'angkor-bayon': { name: '앙코르 톰 바이욘 사원', desc: '열대 수림 한가운데 사방 인면 탑들이 솟은 크메르 왕도 앙코르 톰의 중심 사원입니다.' }
        }
      },
      en: {
        city: { title: 'Siem Reap · Angkor', subtitle: 'Angkor Wat · Bayon & Sacred Moats' },
        spots: {
          'angkor-wat': { name: 'Angkor Wat & West Causeway', desc: 'Moat-spanning sandstone causeway approaching the five lotus-bud sanctuary towers.' },
          'angkor-bayon': { name: 'Bayon Temple · Angkor Thom', desc: 'Multi-towered mountain temple rising inside dense royal citadel forest.' }
        }
      },
      ja: {
        city: { title: 'シェムリアップ · アンコール', subtitle: 'アンコール・ワット · バイヨン寺院' },
        spots: {
          'angkor-wat': { name: 'アンコール・ワット西参道 · 蓮華塔', desc: '広大な環濠を渡り5基の蓮華塔へ続く砂岩の大参道です。' },
          'angkor-bayon': { name: 'バイヨン寺院 · アンコール・トム', desc: '密林の中にそびえるクメール王都中心の四面仏塔群です。' }
        }
      }
    }
  },
  {
    id: 'uz-samarkand-registan',
    countryId: 'uz',
    city: '사마르칸트',
    country: '우즈베키스탄',
    name: '사마르칸트 레기스탄 광장 · 구르 아미르 · 비비하님',
    emoji: '🕌',
    lat: 39.6550,
    lon: 66.9765,
    ground: 'city',
    desc: '🕌 중앙아시아 실크로드의 보석 사마르칸트 — 레기스탄 삼대 마드라사 청록 이완 아치와 구르 아미르 영묘 늑골 돔, 비비하님 모스크를 재현했어요.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -120, oy: 220, oz: 420, tx: -70, ty: 25, tz: 10 },
    spots: [
      { id: 'samarkand-registan', label: '🕌 레기스탄 3대 마드라사 광장', ox: -68, oy: 82, oz: 195, tx: -70, ty: 26, tz: 12, glow: { pick: [[-135, 38], [-1, 9], [-82, -43]] } },
      { id: 'samarkand-gureamir', label: '💠 구르 아미르 티무르 영묘 돔', ox: -480, oy: 82, oz: 540, tx: -635, ty: 24, tz: 701, glow: { pick: [[-635, 701]] } },
      { id: 'samarkand-bibikhanym', label: '🌙 비비하님 모스크 대아치', ox: 190, oy: 90, oz: -370, tx: 378, ty: 26, tz: -548, glow: { pick: [[378, -548]] } }
    ],
    i18n: {
      ko: {
        city: { title: '사마르칸트(Samarkand)', subtitle: '레기스탄 광장 · 실크로드 푸른 돔' },
        spots: {
          'samarkand-registan': { name: '레기스탄 광장 삼대 마드라사', desc: '울루그베그·셰르도르·틸랴코리 마드라사가 광장 삼면을 에워싼 티무르 르네상스 정수입니다.' },
          'samarkand-gureamir': { name: '구르 아미르 영묘 (Gur-e-Amir)', desc: '아미르 티무르가 잠든 깊은 홈의 비취빛 늑골 돔과 금빛 현관입니다.' },
          'samarkand-bibikhanym': { name: '비비하님 모스크', desc: '실크로드 시장을 내려다보던 거대 청색 피슈타크 아치와 대성전입니다.' }
        }
      },
      en: {
        city: { title: 'Samarkand', subtitle: 'Registan Square · Gur-e-Amir Azure Domes' },
        spots: {
          'samarkand-registan': { name: 'Registan Ensemble', desc: 'Ulugh Beg, Sher-Dor, and Tilya-Kori turquoise pishtaq facades framing the square.' },
          'samarkand-gureamir': { name: 'Gur-e-Amir Mausoleum', desc: 'Fluted azure dome and sandstone portal resting over Timur’s burial chamber.' },
          'samarkand-bibikhanym': { name: 'Bibi-Khanym Mosque', desc: 'Monumental blue tiled portal courtyard overlooking old Samarkand.' }
        }
      },
      ja: {
        city: { title: 'サマルカンド (Samarkand)', subtitle: 'レギスタン広場 · 青の都' },
        spots: {
          'samarkand-registan': { name: 'レギスタン広場 3大マドラサ', desc: 'ウルグ・ベク、シェル・ドル、ティリャ・コリの青タイル門が広場を囲みます。' },
          'samarkand-gureamir': { name: 'グーリ・アミール廟', desc: 'ティムール帝国皇帝の霊廟を飾る優美な青磁色の襞ドームです。' },
          'samarkand-bibikhanym': { name: 'ビビハニム・モスク', desc: '壮大な青のイーワーン大門を構えた大モスク複合体です。' }
        }
      }
    }
  },
  {
    id: 'np-kathmandu-durbar',
    countryId: 'np',
    city: '카트만두',
    country: '네팔',
    name: '카트만두 스와얌부나트 · 더르바르 광장 · 다라하라 탑',
    emoji: '🏔️',
    lat: 27.7075,
    lon: 85.3015,
    ground: 'city',
    desc: '🏔️ 히말라야 카트만두 분지의 황금 첨탑 스와얌부나트 불탑과 다층 목조 파고다 더르바르 광장, 백색 72m 다라하라 전망탑을 구현했어요.',
    realSizeM: 3600,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 120, oy: 310, oz: 450, tx: 420, ty: 45, tz: 240 },
    spots: [
      { id: 'kathmandu-durbar', label: '🛕 카트만두 더르바르 광장 파고다', ox: 430, oy: 95, oz: 560, tx: 545, ty: 34, tz: 365, glow: { pick: [[633, 284], [488, 422]] } },
      { id: 'kathmandu-swayambhu', label: '🏔️ 스와얌부나트 황금 스투파 언덕', ox: -790, oy: 215, oz: -560, tx: -1094, ty: 115, tz: -827, glow: { pick: [[-1094, -827]] } },
      { id: 'kathmandu-dharahara', label: '🗼 다라하라 백색 전망탑 (72m)', ox: 840, oy: 115, oz: 620, tx: 1052, ty: 45, tz: 774, glow: { pick: [[1052, 774]] } }
    ],
    i18n: {
      ko: {
        city: { title: '카트만두(Kathmandu)', subtitle: '스와얌부나트 · 더르바르 광장' },
        spots: {
          'kathmandu-durbar': { name: '카트만두 더르바르 광장 (탈레주·쿠마리)', desc: '붉은 벽돌 계단 기단 위 삼층 기와지붕 파고다와 왕궁 광장입니다.' },
          'kathmandu-swayambhu': { name: '스와얌부나트 스투파 (Swayambhunath)', desc: '비슈누마티강 서쪽 숲 언덕 정상에 빛나는 순백 반구 스투파와 황금 첨탑입니다.' },
          'kathmandu-dharahara': { name: '다라하라 탑 (Dharahara)', desc: '카트만두 중심부 순디하라 광장 위로 솟은 백색 원형 역사 전망탑입니다.' }
        }
      },
      en: {
        city: { title: 'Kathmandu', subtitle: 'Swayambhunath · Durbar Square Pagodas' },
        spots: {
          'kathmandu-durbar': { name: 'Durbar Square & Taleju Pagoda', desc: 'Stepped brick plinths and tiered carved timber shrines in the medieval royal square.' },
          'kathmandu-swayambhu': { name: 'Swayambhunath Stupa Hilltop', desc: 'Sacred hilltop white dome and gilded spire rising 100m above Kathmandu Valley.' },
          'kathmandu-dharahara': { name: 'Dharahara White Tower (72m)', desc: 'Iconic white circular minaret-style observation tower in central Kathmandu.' }
        }
      },
      ja: {
        city: { title: 'カトマンズ (Kathmandu)', subtitle: 'スワヤンブナート · ダルバール広場' },
        spots: {
          'kathmandu-durbar': { name: 'ダルバール広場 · 多重パゴダ群', desc: '煉瓦基壇と木彫り三重屋根の伝統寺院が密集する古都の王宮広場です。' },
          'kathmandu-swayambhu': { name: 'スワヤンブナート仏塔', desc: 'カトマンズ盆地を見下ろす丘の白亜ドームと黄金の相輪です。' },
          'kathmandu-dharahara': { name: 'ダラハラ塔 (72m)', desc: '白亜の円筒展望塔が街の中心にそびえます。' }
        }
      }
    }
  },
  {
    id: 'mn-ulaanbaatar-sukh',
    countryId: 'mn',
    city: '울란바토르',
    country: '몽골',
    name: '울란바토르 수흐바타르 광장 · 블루 스카이 · 간단 사원',
    emoji: '🐎',
    lat: 47.9175,
    lon: 106.9150,
    ground: 'city',
    desc: '🐎 칭기즈칸 기마상 열주 회랑이 자리한 울란바토르 정부청사·수흐바타르 광장과 유리 돛 블루 스카이 타워, 간단 사원을 구현했어요.',
    realSizeM: 3600,
    isOcean: false,
    overseas: true,
    style: 'korea',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -80, oy: 260, oz: 460, tx: 190, ty: 32, tz: -120 },
    spots: [
      { id: 'ub-sukhbaatar', label: '🏛️ 수흐바타르 광장 · 정부청사 칭기즈칸', ox: 185, oy: 95, oz: 120, tx: 182, ty: 28, tz: -245, glow: { pick: [[172, -343], [195, -150]] } },
      { id: 'ub-bluesky', label: '⛵ 블루 스카이 유리 돛 타워 (105m)', ox: 50, oy: 120, oz: 280, tx: 277, ty: 52, tz: 127, glow: { pick: [[277, 127]] } },
      { id: 'ub-gandan', label: '🛕 간단 사원 황금 지붕 사찰', ox: -1240, oy: 105, oz: -290, tx: -1450, ty: 38, tz: -465, glow: { pick: [[-1450, -465]] } }
    ],
    i18n: {
      ko: {
        city: { title: '울란바토르(Ulaanbaatar)', subtitle: '수흐바타르 광장 · 블루 스카이' },
        spots: {
          'ub-sukhbaatar': { name: '수흐바타르 광장 · 정부청사', desc: '칭기즈칸 대리석 열주 회랑과 수흐바타르 기마상이 선 몽골의 중심 광장입니다.' },
          'ub-bluesky': { name: '블루 스카이 타워 (105m)', desc: '푸른 하늘을 가르는 곡선 유리 돛 모양 초고층 랜드마크입니다.' },
          'ub-gandan': { name: '간단 테그칠렌 사원', desc: '울란바토르 서쪽 언덕 위 금빛 티베트식 지붕의 몽골 최대 불교 사원입니다.' }
        }
      },
      en: {
        city: { title: 'Ulaanbaatar', subtitle: 'Sukhbaatar Square · Blue Sky Tower' },
        spots: {
          'ub-sukhbaatar': { name: 'Government Palace & Sukhbaatar Square', desc: 'Ceremonial colonnade honoring Chinggis Khan overlooking central civic plaza.' },
          'ub-bluesky': { name: 'Blue Sky Glass Sail (105m)', desc: 'Tapered steel-and-cyan-glass fin tower fronting Peace Avenue.' },
          'ub-gandan': { name: 'Gandan Monastery', desc: 'Gilded-roof Buddhist sanctuary crowning Ulaanbaatar’s western hills.' }
        }
      },
      ja: {
        city: { title: 'ウランバートル (Ulaanbaatar)', subtitle: 'スフバートル広場 · ブルースカイ' },
        spots: {
          'ub-sukhbaatar': { name: '政府庁舎 · チンギスハン広場', desc: 'チンギスハンの列柱と騎馬像が中心を飾るモンゴルの首都広場です。' },
          'ub-bluesky': { name: 'ブルースカイ・タワー (105m)', desc: 'ガラスの帆が青空に映える超高層ランドマークです。' },
          'ub-gandan': { name: 'ガンダン寺', desc: '金色の屋根が輝くモンゴル仏教の総本山です。' }
        }
      }
    }
  },
  {
    id: 'ma-marrakech-koutoubia',
    countryId: 'ma',
    city: '마라케시',
    country: '모로코',
    name: '마라케시 쿠투비아 첨탑 · 제마 엘 프나 · 바히아 궁전',
    emoji: '🕌',
    lat: 31.6245,
    lon: -7.9905,
    ground: 'city',
    desc: '🕌 붉은 사막 도시 마라케시의 77m 쿠투비아 사암 첨탑과 활기찬 제마 엘 프나 대광장, 청록 지붕 바히아 궁전과 엘 바디 궁터를 구현했어요.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 220, oy: 250, oz: 380, tx: -40, ty: 28, tz: 40 },
    spots: [
      { id: 'marrakech-koutoubia', label: '🕌 쿠투비아 첨탑 (77m) · 제마 엘 프나', ox: 60, oy: 98, oz: -110, tx: -299, ty: 35, tz: 88, glow: { pick: [[-299, 88], [145, -158]] } },
      { id: 'marrakech-palaces', label: '🏰 바히아 궁전 · 엘 바디 적벽돌 궁터', ox: 380, oy: 125, oz: 280, tx: 650, ty: 24, tz: 480, glow: { pick: [[794, 326], [475, 692]] } }
    ],
    i18n: {
      ko: {
        city: { title: '마라케시(Marrakech)', subtitle: '쿠투비아 첨탑 · 제마 엘 프나' },
        spots: {
          'marrakech-koutoubia': { name: '쿠투비아 모스크 (77m) · 제마 엘 프나', desc: '황금 구슬 장식을 얹은 77m 사암 미나레트와 옛 시장 대광장입니다.' },
          'marrakech-palaces': { name: '바히아 궁전 · 엘 바디 궁전', desc: '에메랄드 타일 지붕 중정 궁전과 붉은 흙벽돌 성곽 궁터입니다.' }
        }
      },
      en: {
        city: { title: 'Marrakech', subtitle: 'Koutoubia Minaret · Jemaa el-Fnaa' },
        spots: {
          'marrakech-koutoubia': { name: 'Koutoubia Mosque (77m) & Plaza', desc: 'Almohaad sandstone minaret rising above palm gardens and Jemaa el-Fnaa.' },
          'marrakech-palaces': { name: 'Bahia Palace & El Badi Courtyard', desc: 'Green-tiled royal courtyards framed by red rammed-earth Medina walls.' }
        }
      },
      ja: {
        city: { title: 'マラケシュ (Marrakech)', subtitle: 'クトゥビーヤ · ジャマ・エル・フナ広場' },
        spots: {
          'marrakech-koutoubia': { name: 'クトゥビーヤ・モスク (77m)', desc: '赤い城壁都市を見守る砂岩のミナレットと大広場です。' },
          'marrakech-palaces': { name: 'バヒア宮殿 · エル・バディ宮殿跡', desc: '緑瓦の宮殿中庭と巨大な赤土城壁の遺構です。' }
        }
      }
    }
  },
  {
    id: 'jo-amman-citadel',
    countryId: 'jo',
    city: '암만',
    country: '요르단',
    name: '암만 시타델 언덕 · 로마 원형극장 · 킹 압둘라 모스크',
    emoji: '🏛️',
    lat: 31.9535,
    lon: 35.9255,
    ground: 'city',
    desc: '🏛️ 일곱 언덕의 백색 석회암 도시 암만 — 시타델 헤라클레스 신전 6원주와 우마이야 돔, 계단식 로마 원형극장, 푸른 돔 킹 압둘라 모스크를 구현했어요.',
    realSizeM: 3800,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 580, oy: 290, oz: 380, tx: 880, ty: 65, tz: -30 },
    spots: [
      { id: 'amman-citadel', label: '🏛️ 암만 시타델 · 헤라클레스 신전', ox: 1120, oy: 155, oz: -220, tx: 830, ty: 78, tz: -120, glow: { pick: [[887, -27], [762, -259]] } },
      { id: 'amman-theater', label: '🎭 암만 고대 로마 원형극장', ox: 1090, oy: 95, oz: 60, tx: 1309, ty: 20, tz: 216, glow: { pick: [[1309, 216]] } },
      { id: 'amman-abdullah', label: '🕌 킹 압둘라 1세 푸른 모스크', ox: -940, oy: 195, oz: -620, tx: -1182, ty: 128, tz: -842, glow: { pick: [[-1182, -842]] } }
    ],
    i18n: {
      ko: {
        city: { title: '암만(Amman)', subtitle: '시타델 언덕 · 로마 원형극장' },
        spots: {
          'amman-citadel': { name: '암만 시타델 · 헤라클레스 신전', desc: '자발 알칼라 언덕 정상의 로마 대리석 6원주와 우마이야 궁전 돔입니다.' },
          'amman-theater': { name: '암만 로마 원형극장 (6,000석)', desc: '시타델 아래 계곡 비탈에 6단 반원형으로 깎아 만든 2세기 로마 극장입니다.' },
          'amman-abdullah': { name: '킹 압둘라 1세 모스크', desc: '서쪽 언덕 위에 자리한 팔각형 모자이크 푸른 돔과 쌍둥이 첨탑 사원입니다.' }
        }
      },
      en: {
        city: { title: 'Amman', subtitle: 'Citadel Hill · Roman Theater & Blue Mosque' },
        spots: {
          'amman-citadel': { name: 'Citadel Hercules Columns & Umayyad Dome', desc: 'Six Roman marble portico columns and wooden-domed Umayyad hall atop Jabal al-Qal’a.' },
          'amman-theater': { name: 'Amman Roman Amphitheater', desc: 'Tiered 2nd-century hillside stone theater carving the downtown valley.' },
          'amman-abdullah': { name: 'King Abdullah I Mosque', desc: 'Octagonal turquoise-blue mosaic dome flanked by twin white minarets.' }
        }
      },
      ja: {
        city: { title: 'アンマン (Amman)', subtitle: '城塞の丘 · ローマ劇場 · 青のモスク' },
        spots: {
          'amman-citadel': { name: 'アンマン城塞 · ヘラクレス神殿', desc: '七つの丘の頂上に立つローマ神殿列柱とウマイヤ朝ドームです。' },
          'amman-theater': { name: 'アンマン・ローマ劇場', desc: '谷底の斜面を半円段状に切り開いた2世紀の大劇場です。' },
          'amman-abdullah': { name: 'アブドゥッラー国王モスク', desc: '青モザイクの八角形大ドームと白い双塔が印象的な現代モスクです。' }
        }
      }
    }
  },
  // ==================== WAVE AM2_KR3 (Ecuador, Americas & 3 Korea Gems) ====================
  {
    id: 'ec-quito-oldtown',
    countryId: 'ec',
    city: '키토',
    country: '에콰도르',
    name: '키토 구시가지 · 바실리카 성당 · 엘 파네시요',
    emoji: '🕊️',
    lat: -0.2215,
    lon: -78.5125,
    ground: 'mountain',
    desc: '🕊️ 해발 2,850m 안데스 산맥 구름 위 수도 키토 — 115m 바실리카 델 보토 쌍탑과 인데펜덴시아 대성당 광장, 엘 파네시요 날개 달린 성모상을 구현했어요.',
    realSizeM: 3400,
    isOcean: false,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: 220, oy: 280, oz: 280, tx: 40, ty: 55, tz: -180 },
    spots: [
      { id: 'quito-basilica', label: '⛪ 바실리카 델 보토 쌍탑 (115m)', ox: 320, oy: 155, oz: -510, tx: 590, ty: 85, tz: -774, glow: { pick: [[590, -774]] } },
      { id: 'quito-plaza', label: '🏛️ 독립 광장 · 대성당 · 산프란시스코', ox: 45, oy: 92, oz: -280, tx: -15, ty: 32, tz: -145, glow: { pick: [[-5, -123], [-322, -127]] } },
      { id: 'quito-panecillo', label: '🕊️ 엘 파네시요 날개 성모상 (+190m 산정)', ox: -410, oy: 285, oz: 540, tx: -677, ty: 205, tz: 819, glow: { pick: [[-677, 819]] } }
    ],
    i18n: {
      ko: {
        city: { title: '키토(Quito)', subtitle: '안데스 2,850m 구시가지 · 바실리카' },
        spots: {
          'quito-basilica': { name: '바실리카 델 보토 나시오날 (115m)', desc: '키토 언덕 위 우뚝 솟은 아메리카 대륙 최대 네오고딕 쌍둥이 첨탑 대성당입니다.' },
          'quito-plaza': { name: '독립 광장 · 카론델레트 궁 · 대성당', desc: '유네스코 1호 세계문화유산 키토 구시가지의 백색 회랑과 청동 돔 성당입니다.' },
          'quito-panecillo': { name: '엘 파네시요 산정 · 날개 성모상', desc: '시가지 남쪽 190m 원추 봉우리 정상에서 키토를 굽어보는 은빛 날개 조각상입니다.' }
        }
      },
      en: {
        city: { title: 'Quito', subtitle: 'Historic Old Town · Basílica & El Panecillo' },
        spots: {
          'quito-basilica': { name: 'Basílica del Voto Nacional (115m)', desc: 'Neo-Gothic twin cathedral spires towering over Quito’s volcanic Andean ridges.' },
          'quito-plaza': { name: 'Plaza Grande & San Francisco', desc: 'Whitewashed colonial plazas, Carondelet Palace, and three copper-domed churches.' },
          'quito-panecillo': { name: 'Virgen de El Panecillo', desc: 'Winged aluminum Virgin monument crowning the 200m southern hilltop summit.' }
        }
      },
      ja: {
        city: { title: 'キト (Quito)', subtitle: '標高2,850m 世界遺産旧市街 · バシリカ' },
        spots: {
          'quito-basilica': { name: 'バシリカ・デル・ボト (115m)', desc: 'アンデスの尾根にそびえる中南米最大級のネオゴシック双塔大聖堂です。' },
          'quito-plaza': { name: '独立広場 · カロンデレ宮 · 大聖堂', desc: '白亜のコロニアル回廊と緑青ドームが連なる旧市街の中心です。' },
          'quito-panecillo': { name: 'エル・パネシージョの聖母像', desc: '市街南側の山頂からキトを見守る翼のある聖母像です。' }
        }
      }
    }
  },
  {
    id: 'ar-buenosaires-obelisk',
    countryId: 'ar',
    city: '부에노스아이레스',
    country: '아르헨티나',
    name: '부에노스아이레스 오벨리스크 · 카사 로사다 · 푸에르토 마데로',
    emoji: '💃',
    lat: -34.6055,
    lon: -58.3720,
    ground: 'harbor',
    desc: '💃 남미의 파리 부에노스아이레스 — 7월 9일 대로의 67.5m 오벨리스크, 5월 광장 카사 로사다, 푸에르토 마데로 여인의 다리, 테아트로 콜론을 구현했어요.',
    realSizeM: 3900,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    curtainWall: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -320, oy: 290, oz: 540, tx: -260, ty: 34, tz: 60 },
    spots: [
      { id: 'ba-obelisk', label: '🗼 오벨리스크 (67.5m) · 테아트로 콜론', ox: -840, oy: 110, oz: 60, tx: -882, ty: 48, tz: -199, glow: { pick: [[-882, -199], [-1036, -493]] } },
      { id: 'ba-casarosada', label: '🏛️ 5월 광장 카사 로사다 (분홍 궁전)', ox: -75, oy: 95, oz: 285, tx: 154, ty: 36, tz: 302, glow: { pick: [[154, 302]] } },
      { id: 'ba-madero', label: '⛵ 푸에르토 마데로 여인의 다리', ox: 590, oy: 85, oz: 60, tx: 630, ty: 22, tz: 280, glow: { pick: [[630, 280]] } }
    ],
    i18n: {
      ko: {
        city: { title: '부에노스아이레스(Buenos Aires)', subtitle: '오벨리스크 · 카사 로사다 · 푸에르토 마데로' },
        spots: {
          'ba-obelisk': { name: '오벨리스크 · 7월 9일 대로', desc: '14차선 도심 대로를 가르는 67.5m 백색 오벨리스크와 테아트로 콜론 극장입니다.' },
          'ba-casarosada': { name: '카사 로사다 (Casa Rosada)', desc: '5월 광장 동쪽을 지키는 탱고의 고향 아르헨티나 대통령궁 장밋빛 외관입니다.' },
          'ba-madero': { name: '여인의 다리 (Puente de la Mujer)', desc: '옛 항구 부두 수면 위로 흰 하프 모양 사장 주탑이 기울어진 회전 도개교입니다.' }
        }
      },
      en: {
        city: { title: 'Buenos Aires', subtitle: 'Obelisco · Casa Rosada & Puerto Madero' },
        spots: {
          'ba-obelisk': { name: 'Obelisco & Av. 9 de Julio', desc: '67.5m marble obelisk anchoring the grand avenue near Teatro Colón.' },
          'ba-casarosada': { name: 'Casa Rosada · Plaza de Mayo', desc: 'Rose-pink executive palace overlooking Parque Colón and downtown waterfront.' },
          'ba-madero': { name: 'Puente de la Mujer', desc: 'Calatrava’s cantilevered tilted white harp mast spanning Puerto Madero dock.' }
        }
      },
      ja: {
        city: { title: 'ブエノスアイレス (Buenos Aires)', subtitle: 'オベリスコ · カサ・ロサダ · プエルトマデロ' },
        spots: {
          'ba-obelisk': { name: 'オベリスコ (67.5m) · コロン劇場', desc: '壮大な7月9日通りの象徴オベリスコと世界三大歌劇場の一つです。' },
          'ba-casarosada': { name: 'カサ・ロサダ (ピンクハウス)', desc: '五月広場に面した薔薇色のアルゼンチン大統領官邸です。' },
          'ba-madero': { name: '乙女の橋 (プエンテ・デ・ラ・ムヘール)', desc: '運河に斜め主塔が映える近代的な旋回斜張橋です。' }
        }
      }
    }
  },
  {
    id: 'cu-havana-capitol',
    countryId: 'cu',
    city: '아바나',
    country: '쿠바',
    name: '아바나 엘 카피톨리오 · 말레콘 해변대로 · 모로 성',
    emoji: '🎺',
    lat: 23.1415,
    lon: -82.3565,
    ground: 'harbor',
    desc: '🎺 카리브해 항구 도시 아바나 — 92m 황금 돔 엘 카피톨리오와 그란 테아트로·바카르디 빌딩, 아바나 만 입구를 지키는 모로 성 등대를 구현했어요.',
    realSizeM: 3500,
    isOcean: true,
    overseas: true,
    style: 'europe',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -380, oy: 260, oz: 260, tx: -180, ty: 32, tz: 240 },
    spots: [
      { id: 'havana-capitol', label: '🏛️ 엘 카피톨리오 (92m 황금 돔) · 그란 테아트로', ox: -120, oy: 120, oz: 450, tx: -320, ty: 52, tz: 640, glow: { pick: [[-327, 697], [-310, 513]] } },
      { id: 'havana-morro', label: '🚨 카스티요 델 모로 요새 · 해협 등대', ox: -290, oy: 105, oz: -760, tx: -40, ty: 28, tz: -985, glow: { pick: [[-25, -992], [-72, -972]] } }
    ],
    i18n: {
      ko: {
        city: { title: '아바나(Havana)', subtitle: '엘 카피톨리오 · 말레콘 · 모로 성' },
        spots: {
          'havana-capitol': { name: '엘 카피톨리오 · 그란 테아트로', desc: '금빛 92m 로툰다 돔의 국회의사당과 네오바로크 대극장 스카이라인입니다.' },
          'havana-morro': { name: '모로 성 요새 · 아바나 해협 등대', desc: '말레콘 해안도로 건너 아바나 내항 입구 곶을 지키는 스페인 성채와 등대입니다.' }
        }
      },
      en: {
        city: { title: 'Havana', subtitle: 'El Capitolio · Malecón & Morro Castle' },
        spots: {
          'havana-capitol': { name: 'El Capitolio (92m Gold Dome)', desc: 'Neoclassical limestone Capitolio dome beside ornate Gran Teatro corner domes.' },
          'havana-morro': { name: 'Castillo del Morro Lighthouse', desc: 'Colonial sea fortress and stone lighthouse guarding Havana Bay channel.' }
        }
      },
      ja: {
        city: { title: 'ハバナ (Havana)', subtitle: 'エル・カピトリオ · マレコン海岸 · モロ要塞' },
        spots: {
          'havana-capitol': { name: 'エル・カピトリオ (92m黄金ドーム)', desc: '旧市街西側にそびえる壮大な国会議事堂と大劇場です。' },
          'havana-morro': { name: 'モロ要塞 · ハバナ湾灯台', desc: 'カリブ海の玄関口を守る石造城塞と歴史的な灯台です。' }
        }
      }
    }
  },
  {
    id: 'kr-gongju-gongsanseong',
    countryId: 'kr',
    city: '공주',
    country: '대한민국',
    name: '공주 공산성 · 금강교 · 무령왕릉',
    emoji: '🏯',
    lat: 36.4615,
    lon: 127.1210,
    ground: 'mountain',
    desc: '🏯 백제 웅진 도읍의 역사 도시 공주 — 금강 남안 능선을 감싸는 공산성 성곽과 공북루·금서루, 등록문화재 금강철교와 송산리 무령왕릉을 구현했어요.',
    realSizeM: 3700,
    isOcean: false,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: 140, oy: 240, oz: -540, tx: 360, ty: 34, tz: -260 },
    spots: [
      { id: 'gongju-fortress', label: '🏯 공주 공산성 성곽 · 공북루 · 금서루', ox: 340, oy: 115, oz: -590, tx: 460, ty: 36, tz: -280, glow: { pick: [[507, -354], [284, -330]] } },
      { id: 'gongju-geumgang', label: '🌉 금강철교 아치 트러스교', ox: 690, oy: 95, oz: -680, tx: 436, ty: 22, tz: -774, glow: { pick: [[436, -774]] } },
      { id: 'gongju-muryeong', label: '👑 무령왕릉 · 송산리 고분군', ox: -450, oy: 95, oz: 120, tx: -632, ty: 40, tz: -72, glow: { pick: [[-632, -72]] } }
    ],
    i18n: {
      ko: {
        city: { title: '공주(Gongju)', subtitle: '백제 웅진 도읍 · 공산성 & 금강' },
        spots: {
          'gongju-fortress': { name: '공주 공산성 · 공북루 · 금서루', desc: '금강 벼랑을 따라 축조된 백제 산성 능선과 강변 문루 공북루·금서루입니다.' },
          'gongju-geumgang': { name: '공주 금강교 (아치 철교)', desc: '1933년 가설되어 공산성 앞 금강 물결을 가로지르는 근대 아치 트러스 교량입니다.' },
          'gongju-muryeong': { name: '무령왕릉 · 송산리 고분군', desc: '백제 제25대 무령왕과 왕비의 전축분이 자리한 완만한 송산리 고분 언덕입니다.' }
        }
      },
      en: {
        city: { title: 'Gongju', subtitle: 'Baekje Royal Citadel · Gongsanseong & Geumgang' },
        spots: {
          'gongju-fortress': { name: 'Gongsanseong Fortress & Gongbukru Gate', desc: 'Hilltop Baekje stone ramparts and Joseon riverside pavilions overlooking Geumgang.' },
          'gongju-geumgang': { name: 'Geumgang Arch Truss Bridge', desc: '1933 steel through-arch bridge linking Gangbuk to the ancient fortress slope.' },
          'gongju-muryeong': { name: 'Royal Tomb of King Muryeong', desc: 'Grassy Songsan-ri royal burial mounds west of the Baekje citadel.' }
        }
      },
      ja: {
        city: { title: '公州 (Gongju)', subtitle: '百済熊津都城 · 公山城と錦江' },
        spots: {
          'gongju-fortress': { name: '公山城 · 拱北楼 · 錦西楼', desc: '錦江の断崖尾根を巡る百済山城の城壁と楼門です。' },
          'gongju-geumgang': { name: '錦江鉄橋 (アーチトラス橋)', desc: '1933年架設の鋼製アーチ橋が公山城の麓を渡ります。' },
          'gongju-muryeong': { name: '武寧王陵 · 宋山里古墳群', desc: '百済王室の円墳が並ぶ緑の陵墓群です。' }
        }
      }
    }
  },
  {
    id: 'kr-namwon-gwanghallu',
    countryId: 'kr',
    city: '남원',
    country: '대한민국',
    name: '남원 광한루원 · 오작교 · 요천',
    emoji: '🏮',
    lat: 35.4035,
    lon: 127.3810,
    ground: 'garden',
    desc: '🏮 춘향전의 무대 남원 광한루원 — 방장·봉래·영주 삼신산 연못을 가로지르는 4칸 무지개 돌다리 오작교와 광한루, 완월정, 요천 승월교를 구현했어요.',
    realSizeM: 3200,
    isOcean: false,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    overview: { ox: -260, oy: 195, oz: 240, tx: -60, ty: 16, tz: 0 },
    spots: [
      { id: 'namwon-gwanghallu', label: '🏮 광한루 · 오작교 · 완월정 연못', ox: -230, oy: 68, oz: 115, tx: -120, ty: 16, tz: -10, glow: { pick: [[-109, -50], [-129, 63]] } },
      { id: 'namwon-yocheon', label: '🌉 요천 승월교 · 춘향테마파크', ox: 230, oy: 75, oz: 95, tx: 432, ty: 14, tz: -89, glow: { pick: [[432, -89]] } }
    ],
    i18n: {
      ko: {
        city: { title: '남원(Namwon)', subtitle: '광한루원 · 오작교 & 요천' },
        spots: {
          'namwon-gwanghallu': { name: '광한루 · 오작교 · 완월정', desc: '조선 대표 누정 광한루와 은하수 연못 위 돌다리 오작교, 물 위 누각 완월정입니다.' },
          'namwon-yocheon': { name: '요천 승월교 · 춘향테마파크', desc: '지리산 물줄기 요천을 건너는 인도 아치교 승월교와 언덕 위 테마파크입니다.' }
        }
      },
      en: {
        city: { title: 'Namwon', subtitle: 'Gwanghalluwon Garden · Ojakgyo Bridge' },
        spots: {
          'namwon-gwanghallu': { name: 'Gwanghallu · Ojakgyo & Wanwoljeong', desc: 'Joseon pavilion garden with stone arch bridge spanning a lotus pond.' },
          'namwon-yocheon': { name: 'Seungwolgyo & Yocheon Stream', desc: 'Graceful footbridge arching across clear Yocheon waters toward Chunhyang Park.' }
        }
      },
      ja: {
        city: { title: '南原 (Namwon)', subtitle: '広寒楼苑 · 烏鵲橋と蓼川' },
        spots: {
          'namwon-gwanghallu': { name: '広寒楼 · 烏鵲橋 · 玩月亭', desc: '春香伝の舞台となった池泉庭園の楼閣と石橋です。' },
          'namwon-yocheon': { name: '蓼川 昇月橋', desc: '市街を流れる蓼川に架かる優美な人道アーチ橋です。' }
        }
      }
    }
  },
  {
    id: 'kr-damyang-juknokwon',
    countryId: 'kr',
    city: '담양',
    country: '대한민국',
    name: '담양 죽녹원 · 관방제림 · 메타세쿼이아길',
    emoji: '🎋',
    lat: 35.3240,
    lon: 126.9960,
    ground: 'garden',
    desc: '🎋 대나무의 고장 담양 — 울창한 죽녹원 대숲 언덕과 봉황루·한옥촌, 담양천 향교교, 그리고 사열한 메타세쿼이아 가로수길을 구현했어요.',
    realSizeM: 4100,
    isOcean: false,
    overseas: false,
    style: 'korea',
    modernStone: true,
    roadPave: true,
    nightScenic: true,
    skipInfill: true,
    overview: { ox: -360, oy: 240, oz: 320, tx: -760, ty: 28, tz: -260 },
    spots: [
      { id: 'damyang-juknokwon', label: '🎋 죽녹원 대숲 · 봉황루 · 향교교', ox: -740, oy: 105, oz: 80, tx: -865, ty: 24, tz: -280, glow: { pick: [[-842, -160], [-922, -36]] } },
      { id: 'damyang-metasequoia', label: '🌲 메타세쿼이아 가로수길', ox: 640, oy: 85, oz: 45, tx: 1085, ty: 24, tz: -277, glow: { paths: [{ p: [[610, 54], [1560, -608]], w: 18, cap: 24 }] } }
    ],
    i18n: {
      ko: {
        city: { title: '담양(Damyang)', subtitle: '죽녹원 대숲 · 메타세쿼이아길' },
        spots: {
          'damyang-juknokwon': { name: '죽녹원 · 봉황루 · 향교교', desc: '영산강 상류 담양천 향교교 건너 청록 대나무 언덕과 전통 한옥 정원입니다.' },
          'damyang-metasequoia': { name: '담양 메타세쿼이아 랜드 가로수길', desc: '곧게 뻗은 옛 국도 양옆으로 키 큰 메타세쿼이아 가로수가 도열한 산책길입니다.' }
        }
      },
      en: {
        city: { title: 'Damyang', subtitle: 'Juknokwon Bamboo Grove · Metasequoia Avenue' },
        spots: {
          'damyang-juknokwon': { name: 'Juknokwon & Hyanggyogyo Bridge', desc: 'Emerald bamboo slopes, Bonghwangru pavilion, and hanok village across the river.' },
          'damyang-metasequoia': { name: 'Metasequoia Tree Avenue', desc: 'Straight tree-lined promenade flanked evenly along the scenic valley road.' }
        }
      },
      ja: {
        city: { title: '潭陽 (Damyang)', subtitle: '竹緑苑 · メタセコイア並木道' },
        spots: {
          'damyang-juknokwon': { name: '竹緑苑 · 鳳凰楼 · 郷校橋', desc: '川沿いの郷校橋を渡って広がる青竹の森と韓屋庭園です。' },
          'damyang-metasequoia': { name: 'メタセコイア並木道', desc: '真っ直ぐ伸びる街道の両脇を背の高いメタセコイアが彩ります。' }
        }
      }
    }
  },
  {
    id: 'bo-uyuni-salar',
    countryId: 'bo',
    city: '우유니',
    country: '볼리비아',
    name: '우유니 소금사막 (하늘 거울 · 다카르 · 만국기)',
    emoji: '🪩',
    lat: -20.33025,
    lon: -67.04600,
    ground: 'desert',
    desc: '🪩 우유니 소금사막 — 해발 3,656m 안데스 고원의 끝없는 하늘 거울! 낮에는 구름과 하늘이, 밤에는 은하수 별빛이 육각 소금 결정 위로 거울처럼 반사되며 다카르 모뉴먼트·만국기 광장·소금 호텔·선인장 바위섬이 펼쳐집니다.',
    realSizeM: 3720,
    isOcean: false,
    overseas: true,
    style: 'world',
    modernStone: false,
    roadPave: false,
    nightScenic: true,
    skipInfill: true,
    skipBoat: true,
    overview: { ox: -225, oy: 44, oz: 235, tx: 20, ty: 6, tz: -28 },
    spots: [
      { id: 'uyuni-mirror', label: '🪩 우유니 하늘 거울·소금 육각 결정', ox: 330, oy: 19, oz: 410, tx: 120, ty: 3, tz: 170 },
      { id: 'uyuni-dakar', label: '🗿 다카르 모뉴먼트·만국기·소금호텔', ox: -162, oy: 19, oz: 82, tx: 8, ty: 5, tz: -12, glow: { pick: [[105, -23], [-114, -10], [-90, 38]] } },
      { id: 'uyuni-saltmounds', label: '🏔️ 콜차니 소금 피라미드·염수 연못', ox: 488, oy: 30, oz: 295, tx: 612, ty: 4, tz: 180, glow: { pick: [[620, 180]] } },
      { id: 'uyuni-incahuasi', label: '🌵 선인장 바위섬·안데스 지평선', ox: -545, oy: 54, oz: -295, tx: -760, ty: 16, tz: -520, glow: { pick: [[-760, -520]] } }
    ],
    i18n: {
      ko: {
        city: { title: '우유니(Uyuni)', subtitle: '볼리비아 안데스 고원 · 하늘 거울 소금사막' },
        spots: {
          'uyuni-mirror': { name: '우유니 하늘 거울 · 소금 육각 결정', desc: '끝없이 펼쳐진 얕은 염수 막이 하늘의 구름과 은하수, 차량과 지평선을 1:1 거울처럼 비추고 하얀 육각 소금 결정 능선이 반짝입니다.' },
          'uyuni-dakar': { name: '다카르 모뉴먼트 · 만국기 광장 · 소금호텔', desc: '소금 벽돌로 세워진 플라야 블랑카 소금 호텔, 세계 각국 깃발이 나부끼는 만국기 광장, 다카르 랠리 소금 기념비입니다.' },
          'uyuni-saltmounds': { name: '콜차니 소금 피라미드 · 염수 웅덩이', desc: '건조와 수확을 위해 소금 광부들이 쌓아 올린 하얀 원뿔형 소금 피라미드와 오호스 델 살라르(염수의 눈) 웅덩이입니다.' },
          'uyuni-incahuasi': { name: '선인장 바위섬 · 안데스 산맥', desc: '거울 같은 순백 소금 평원 한가운데 솟은 화산 산호초 언덕과 거대 기둥 선인장 군락, 360도 안데스 설산 지평선입니다.' }
        }
      },
      en: {
        city: { title: 'Salar de Uyuni', subtitle: 'Bolivian Altiplano · Endless Sky Mirror' },
        spots: {
          'uyuni-mirror': { name: 'Uyuni Sky Mirror & Hexagonal Salt Crust', desc: 'Mirror-smooth millimeter brine film reflecting sky, clouds, and Milky Way stars atop crystalline polygonal salt ridges.' },
          'uyuni-dakar': { name: 'Dakar Salt Monument · Flag Plaza · Salt Hotel', desc: 'Monumental carved Dakar Rally salt sculpture alongside Plaza de las Banderas and Playa Blanca salt-brick lodge.' },
          'uyuni-saltmounds': { name: 'Salt Harvest Pyramids · Ojos de Sal', desc: 'Hand-stacked conical white salt pyramids and mineral brine pools along the Colchani expedition route.' },
          'uyuni-incahuasi': { name: 'Cactus Coral Outcrop · Andean Horizon', desc: 'Ancient volcanic coral hill dotted with giant Andean Trichocereus cacti rising out of the gleaming white pan.' }
        }
      },
      ja: {
        city: { title: 'ウユニ塩湖 (Uyuni)', subtitle: 'ボリビア アンデス高原 · 天空の鏡' },
        spots: {
          'uyuni-mirror': { name: 'ウユニ天空の鏡 · 六角形塩結晶', desc: '薄く張った塩水が空・雲・天の川と地平線を鏡のように映し出し、白い六角形の塩の紋様が広がります。' },
          'uyuni-dakar': { name: 'ダカール・ラリー記念碑 · 万国旗 · 塩のホテル', desc: '塩のブロックで造られたプラヤ・ブランカの塩のホテル、世界中の旗が翻る万国旗広場とダカール記念碑です。' },
          'uyuni-saltmounds': { name: 'コルチャニ塩ピラミッド · 塩水池', desc: '乾燥と収穫のために積み上げられた純白の円錐形塩ピラミッド群と神秘的なオホス・デ・サル(塩の目)です。' },
          'uyuni-incahuasi': { name: 'サボテン岩島 · アンデス山脈地平線', desc: '鏡のような塩原に浮かぶ古代珊瑚礁の丘と巨大な柱サボテン群生、360度のアンデス峰々です。' }
        }
      }
    }
  },
  {
    id: 'aq-king-sejong',
    countryId: 'aq',
    city: '남극 세종과학기지',
    country: '남극',
    name: '남극 세종과학기지 (킹조지섬 · 오로라 · 아라온호)',
    emoji: '🐧',
    lat: -62.2233,
    lon: -58.7872,
    ground: 'mountain',
    desc: '🐧 남극 세종과학기지 — 킹조지섬 바튼반도 마리안 소만에 세워진 대한민국의 남극 과학기지! 주황색 연구동·세종온실·위성 레이더 돔, 유빙 사이를 가르는 쇄빙선 아라온호와 남극 펭귄, 밤하늘의 오로라(Aurora Australis)까지 만나보세요.',
    realSizeM: 3300,
    isOcean: true,
    overseas: true,
    style: 'world',
    modernStone: false,
    roadPave: false,
    nightScenic: true,
    skipInfill: true,
    skipBoat: true,
    overview: { ox: -340, oy: 68, oz: -290, tx: -35, ty: 14, tz: -45 },
    spots: [
      { id: 'sejong-station', label: '🏢 세종과학기지 본관·세종온실·태극기', ox: -125, oy: 28, oz: -145, tx: -18, ty: 8, tz: -32, glow: { pick: [[-50, -50], [-50, -24], [-10, -2]] } },
      { id: 'sejong-araon', label: '🚢 쇄빙연구선 아라온호·마리안 소만 유빙', ox: -395, oy: 28, oz: -365, tx: -275, ty: 8, tz: -245, glow: { pick: [[-275, -245]] } },
      { id: 'sejong-radome', label: '📡 위성통제 레이더 돔·남극 펭귄 해안', ox: -285, oy: 30, oz: 175, tx: -168, ty: 13, tz: 96, glow: { pick: [[-155, 108]] } },
      { id: 'sejong-glacier', label: '🏔️ 바튼반도 설산 빙하·우주관측동', ox: -85, oy: 120, oz: -420, tx: 290, ty: 44, tz: -180, glow: { pick: [[546, -303]] } }
    ],
    i18n: {
      ko: {
        city: { title: '남극 세종과학기지', subtitle: '킹조지섬 마리안 소만 · 대한민국 극지 기지' },
        spots: {
          'sejong-station': { name: '세종과학기지 연구동 · 세종온실 · 태극기', desc: '영구동토 위 주황색 극지 모듈 연구동과 극야 속 푸른 채소가 자라는 세종온실, 휘날리는 태극기입니다.' },
          'sejong-araon': { name: '쇄빙연구선 아라온호 · 마리안 소만 유빙', desc: '푸른 남극 유빙과 빙산 사이 마리안 소만에 정박해 연구 물자를 보급하는 한국의 쇄빙연구선 아라온호입니다.' },
          'sejong-radome': { name: '극지 위성통제 레이더 돔 · 펭귄 해안', desc: '남극 기상·우주 전파를 수신하는 백색 레이더 돔과 자갈 해안에 모여든 젠투·아델리 펭귄 무리입니다.' },
          'sejong-glacier': { name: '바튼반도 만년설 · 우주관측동 · 오로라', desc: '거친 나래절벽과 만년설 능선 너머 밤이면 에메랄드빛 남극 오로라가 수면 위에 펼쳐집니다.' }
        }
      },
      en: {
        city: { title: 'King Sejong Station', subtitle: 'Barton Peninsula, Antarctica · Korean Polar Research' },
        spots: {
          'sejong-station': { name: 'King Sejong Research Modules & Greenhouse', desc: 'Elevated orange polar research quarters, illuminated indoor hydroponic greenhouse, and fluttering Taegukgi flag.' },
          'sejong-araon': { name: 'RV Araon Icebreaker & Marian Cove Icebergs', desc: 'Korea’s polar research icebreaker anchored amid drifting blue tabular icebergs in Maxwell Bay.' },
          'sejong-radome': { name: 'Satellite Radomes & Antarctic Penguin Beach', desc: 'Geodesic satellite telemetry domes perched above volcanic gravel coves dotted with penguin colonies.' },
          'sejong-glacier': { name: 'Barton Peninsula Glacier & Southern Lights', desc: 'Snow-mantled glacial ridges and Narae Cliff glowing beneath shimmering Aurora Australis curtains at night.' }
        }
      },
      ja: {
        city: { title: '南極世宗科学基地', subtitle: 'キングジョージ島 · 韓国極地研究拠点' },
        spots: {
          'sejong-station': { name: '世宗科学基地 研究棟 · 温室 · 太極旗', desc: '永久凍土の上に建つオレンジ色の極地研究棟と、厳しい寒さの中で緑を育む温室です。' },
          'sejong-araon': { name: '砕氷船アラオン号 · マリアン湾の氷山', desc: '南極の青い流氷とテーブル氷山に囲まれたマリアン湾に停泊する韓国の砕氷研究船です。' },
          'sejong-radome': { name: '極地衛星レドーム · ペンギン海岸', desc: '南極観測データを送信する白い球形レドームと、火山礫の浜に集うペンギンたちです。' },
          'sejong-glacier': { name: 'バートン半島の氷河 · オーロラ展望', desc: '万年雪の斜面と切り立った海食崖の上空に、夜になると南極オーロラが揺らめきます。' }
        }
      }
    }
  },
  {
    id: 'tr-cappadocia-goreme',
    countryId: 'tr',
    city: '카파도키아',
    country: '튀르키예',
    name: '카파도키아 괴레메 계곡 (열기구 · 요정의 굴뚝)',
    emoji: '🎈',
    lat: 38.6431,
    lon: 34.8325,
    ground: 'desert',
    desc: '🎈 카파도키아 괴레메 — 화산 응회암 계곡과 버섯 모양 요정의 굴뚝(페리 바잘라르) 위로 수십 개의 알록달록한 열기구가 떠오르는 절경! 동굴 호텔 마을과 괴레메 야외 박물관 암굴 성당이 계곡을 따라 펼쳐집니다.',
    realSizeM: 3300,
    isOcean: false,
    overseas: true,
    style: 'world',
    modernStone: true,
    roadPave: false,
    nightScenic: true,
    skipInfill: true,
    skipBoat: true,
    overview: { ox: -425, oy: 175, oz: 455, tx: 95, ty: 80, tz: -65 },
    spots: [
      { id: 'cap-balloons', label: '🎈 괴레메 열기구 군무·아이딘 키라으 전망대', ox: -210, oy: 126, oz: 360, tx: 120, ty: 105, tz: -120 },
      { id: 'cap-fairy', label: '🍄 러브밸리 요정의 굴뚝·응회암 협곡', ox: -235, oy: 86, oz: -295, tx: -75, ty: 48, tz: -620, glow: { pick: [[-80, -620]] } },
      { id: 'cap-town', label: '🕌 괴레메 동굴 호텔 마을·첨탑 미나렛', ox: -590, oy: 105, oz: 250, tx: -340, ty: 54, tz: 80, glow: { pick: [[-278, 42], [-580, 180]] } },
      { id: 'cap-museum', label: '⛪ 괴레메 야외 박물관 암굴 성당·로즈밸리', ox: 735, oy: 158, oz: 10, tx: 1095, ty: 102, tz: 345, glow: { pick: [[1058, 222], [1120, 488]] } }
    ],
    i18n: {
      ko: {
        city: { title: '카파도키아(괴레메)', subtitle: '튀르키예 아나톨리아 · 열기구·요정의 굴뚝' },
        spots: {
          'cap-balloons': { name: '괴레메 열기구 군무 · 아이딘 키라으 전망대', desc: '일출·야경 속 계곡 상공을 수십 개의 알록달록한 열기구와 불꽃이 수놓는 카파도키아 대표 파노라마입니다.' },
          'cap-fairy': { name: '러브밸리 요정의 굴뚝 · 기암 계곡', desc: '수백만 년 화산재가 깎여 형성된 버섯 바위 기둥(페리 바잘라르)과 층진 응회암 계곡입니다.' },
          'cap-town': { name: '괴레메 동굴 호텔 마을 · 미나렛', desc: '절벽을 파내 지은 사암 동굴 호텔과 테라코타 지붕 주택, 고도 첨탑이 빚어내는 이색 풍경입니다.' },
          'cap-museum': { name: '괴레메 야외 박물관 암굴 성당', desc: '로즈밸리 암벽에 새겨진 비잔틴 시대 수도원·토칼리 성당 유적과 붉은 협곡 능선입니다.' }
        }
      },
      en: {
        city: { title: 'Cappadocia (Göreme)', subtitle: 'Anatolian Tuff Valleys · Hot Air Balloons' },
        spots: {
          'cap-balloons': { name: 'Göreme Balloon Fleet & Sunset Overlook', desc: 'Dozens of vibrant hot-air balloons ascending across rose-ochre valleys with glowing propane burners.' },
          'cap-fairy': { name: 'Love Valley Fairy Chimneys', desc: 'Basalt-capped conical volcanic tuff spires sculpted over millennia along winding desert canyons.' },
          'cap-town': { name: 'Göreme Cave Hotels & Stone Village', desc: 'Honey-toned sandstone dwellings, cave suites carved into cliffs, and the town minaret.' },
          'cap-museum': { name: 'Göreme Open-Air Museum & Rose Valley', desc: 'Rock-cut Byzantine cave chapels including Tokalı Kilise nestled inside apricot-rose canyon walls.' }
        }
      },
      ja: {
        city: { title: 'カッパドキア (ギョレメ)', subtitle: 'トルコ奇岩群 · 熱気球の谷' },
        spots: {
          'cap-balloons': { name: 'ギョレメ熱気球群 · サンセット展望台', desc: '薔薇色の凝灰岩渓谷の上空を色とりどりの熱気球が炎を灯して舞い上がる絶景パノラマです。' },
          'cap-fairy': { name: 'ラブバレー妖精の煙突 · 奇岩群', desc: '玄武岩の笠を被った無数の火山性キノコ岩柱が並ぶファンタジーのような渓谷です。' },
          'cap-town': { name: 'ギョレメ洞窟ホテル街 · ミナレット', desc: '崖をくり抜いた砂岩の洞窟ホテルとテラス、街のミナレットが織りなす歴史的景観です。' },
          'cap-museum': { name: 'ギョレメ野外博物館 岩窟教会群', desc: 'ローズバレーの断崖に彫られたビザンチン時代の岩窟聖堂群（トカル教会など）です。' }
        }
      }
    }
  }
];

export const WAVE_LANDMARKS = RAW_WAVE_CITIES.map(
  ({ id, countryId, city, country, name, emoji, lat, lon, ground, desc }) => ({
    id, countryId, city, country, name, emoji, lat, lon, ground, desc
  })
);

export const WAVE_REAL_SIZE_M = Object.fromEntries(RAW_WAVE_CITIES.map((c) => [c.id, c.realSizeM]));
export const WAVE_CITY_FAST_SPOTS = Object.fromEntries(RAW_WAVE_CITIES.map((c) => [c.id, c.spots]));
export const WAVE_CAMERA_PRESETS = Object.fromEntries(RAW_WAVE_CITIES.map((c) => [c.id, c.overview]));
export const WAVE_STYLE_MAP = Object.fromEntries(RAW_WAVE_CITIES.map((c) => [c.id, c.style || 'city']));

export const WAVE_OVERSEAS_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.overseas).map((c) => c.id));
export const WAVE_OCEAN_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.isOcean).map((c) => c.id));
export const WAVE_WHEEL_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.wheel).map((c) => c.id));
export const WAVE_TIGHT_CABLE_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.tightCable).map((c) => c.id));
export const WAVE_NIGHT_SCENIC_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.nightScenic).map((c) => c.id));
export const WAVE_TRAD_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.trad).map((c) => c.id));
export const WAVE_CURTAIN_WALL_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.curtainWall).map((c) => c.id));
export const WAVE_ROAD_PAVE_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.roadPave).map((c) => c.id));
export const WAVE_MODERN_STONE_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.modernStone).map((c) => c.id));
export const WAVE_SKIP_INFILL_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.skipInfill).map((c) => c.id));
export const WAVE_SKIP_BOAT_IDS = new Set(RAW_WAVE_CITIES.filter((c) => c.skipBoat).map((c) => c.id));

const buildI18nBucket = (loc, key) =>
  Object.assign({}, ...RAW_WAVE_CITIES.map((c) => (c.i18n?.[loc]?.[key] ? (key === 'city' ? { [c.id]: c.i18n[loc].city } : c.i18n[loc].spots) : {})));

export const WAVE_I18N_CITIES = {
  ko: buildI18nBucket('ko', 'city'),
  en: buildI18nBucket('en', 'city'),
  ja: buildI18nBucket('ja', 'city')
};

export const WAVE_I18N_SPOTS = {
  ko: buildI18nBucket('ko', 'spots'),
  en: buildI18nBucket('en', 'spots'),
  ja: buildI18nBucket('ja', 'spots')
};
