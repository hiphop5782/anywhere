// 유튜브 업로드 키트: 녹화 로그(만난 친구와 시각)로 바다 영상마다 제목·설명·챕터·태그를 만들어
// docs/youtube-channel/uploads.md 에 씀.
//   node tools/record/make-upload-kit.mjs          낱개 영상만
//   node tools/record/make-upload-kit.mjs --long   + 이어 붙인 긴 틀어 두기 영상
// 입력: recordings/logs/meet-order-final.json  { 바다id: { video, meets: [{ t(영상 초), id }] } }
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { DIVE_SITES, SEA_CREATURES } = await import(pathToFileURL(path.join(ROOT, 'src/data/ocean.js')));
const { SEA_FACTS } = await import(pathToFileURL(path.join(ROOT, 'src/data/ocean-facts.js')));
// --rec=폴더 : 녹화 폴더가 다른 작업 폴더에 있을 때
const REC = path.resolve((process.argv.find((a) => a.startsWith('--rec=')) || '').slice(6) || path.join(ROOT, 'recordings'));
const order = JSON.parse(fs.readFileSync(path.join(REC, 'logs/meet-order-final.json'), 'utf8'));

// 바다마다 손으로 고른 제목 앞부분과 대표 친구(신기한 사실에 씀), 바다마다 다른 태그
const PICK = {
  dokdo: { title: '독도 바닷속 탐험 🦑 오징어 떼와 개복치를 만나요!', star: 'sunfish', tags: ['독도', '동해', '오징어', '개복치', '우리 바다'] },
  jeju: { title: '제주 바닷속 탐험 🐬 남방큰돌고래와 해마를 만나요!', star: 'dolphin', tags: ['제주', '제주도', '서귀포', '돌고래', '해마'] },
  hangang: { title: '한강 물속 탐험 🦦 수달과 쏘가리를 만나요!', star: 'riverotter', tags: ['한강', '수달', '민물고기', '쏘가리', '강'] },
  reef: { title: '그레이트배리어리프 산호초 탐험 🐢 바다거북과 흰동가리를 만나요!', star: 'clownfish', tags: ['산호초', '그레이트배리어리프', '바다거북', '흰동가리', '니모'] },
  kerama: { title: '오키나와 게라마 바닷속 탐험 🐋 혹등고래와 바다거북을 만나요!', star: 'humpback', tags: ['오키나와', '게라마', '혹등고래', '고래', '바다거북'] },
  kelp: { title: '다시마 숲 바닷속 탐험 🦦 해달과 바다사자를 만나요!', star: 'otter', tags: ['다시마 숲', '켈프', '해달', '바다사자', '캘리포니아'] },
  maldives: { title: '몰디브 바닷속 탐험 🦈 고래상어와 쥐가오리를 만나요!', star: 'whaleshark', tags: ['몰디브', '고래상어', '쥐가오리', '만타', '라군'] },
  redsea: { title: '홍해 산호 절벽 탐험 🦁 쏠배감펭과 돌고래를 만나요!', star: 'lionfish', tags: ['홍해', '이집트', '쏠배감펭', '라이언피시', '돌고래'] },
  hawaii: { title: '하와이 바닷속 탐험 🐋 혹등고래와 바다거북을 만나요!', star: 'turtle', tags: ['하와이', '혹등고래', '바다거북', '화산', '태평양'] },
  galapagos: { title: '갈라파고스 바닷속 탐험 🦎 바다이구아나와 고래상어를 만나요!', star: 'marineiguana', tags: ['갈라파고스', '바다이구아나', '고래상어', '개복치', '펭귄'] },
  antarctica: { title: '남극 바닷속 탐험 🐧 펭귄과 범고래를 만나요!', star: 'gentoo', tags: ['남극', '펭귄', '젠투펭귄', '범고래', '빙하'] },
  nile: { title: '나일강 물속 탐험 🦛 하마와 나일악어를 만나요!', star: 'hippo', tags: ['나일강', '이집트', '아프리카', '하마', '악어'] },
  amazon: { title: '아마존강 물속 탐험 🩷 분홍 돌고래와 피라냐를 만나요!', star: 'boto', tags: ['아마존', '아마존강', '분홍돌고래', '피라냐', '전기뱀장어'] }
};
const COMMON_TAGS = ['어디든 탐험대', '어린이', '유아', '바다동물', '해양생물', '3D', '탐험', '교육', '아쿠아리움', '어린이집', '유치원'];
const UPLOAD_ORDER = ['dokdo', 'jeju', 'hangang', 'reef', 'kerama', 'antarctica', 'kelp', 'maldives', 'nile', 'hawaii', 'amazon', 'redsea', 'galapagos'];
const RIVER = new Set(['hangang', 'nile', 'amazon']);

const ffprobe = (() => {
  const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base).filter((n) => n.startsWith('Gyan.FFmpeg')) : [])
    for (const v of fs.readdirSync(path.join(base, d))) {
      const f = path.join(base, d, v, 'bin/ffprobe.exe');
      if (fs.existsSync(f)) return f;
    }
  return 'ffprobe';
})();
const duration = (file) => Number(spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const firstSentence = (s) => (s.match(/^.*?[.!?](?=\s|$)/) || [s])[0];

// 유튜브 챕터 규칙: 0:00 부터, 3개 이상, 하나가 10초 이상. 10초 안에 이어서 만난 친구는 한 챕터로 묶음
function chapters(site, meets, total) {
  const list = [{ t: 0, names: [`${site.emoji} ${site.shortName}에 풍덩!`] }];
  for (const m of meets) {
    const c = SEA_CREATURES[m.id];
    const label = `${c.emoji} ${c.name}`;
    const last = list[list.length - 1];
    if (m.t - last.t < 10) last.names.push(label);
    else list.push({ t: Math.floor(m.t), names: [label] });
  }
  while (list.length > 1 && total - list[list.length - 1].t < 10) {
    const tail = list.pop();
    list[list.length - 1].names.push(...tail.names);
  }
  return list.map((c) => `${mmss(c.t)} ${c.names.join(' · ')}`);
}

const PLAYLIST_NAME = '🐠 바다 여행 | 바다 친구를 모두 만날 때까지';
const PLAYLIST_DESC =
  [
    '바다와 강을 한 곳씩 3D로 헤엄치며, 그곳에 사는 친구를 모두 만날 때까지 찾아가요 🫧',
    '',
    '🇰🇷 우리나라: 독도 바다 · 제주 바다 · 한강',
    '🌏 세계: 그레이트배리어리프 · 오키나와 게라마 · 남극 · 다시마 숲 · 몰디브 · 하와이 · 홍해 · 갈라파고스',
    '🌿 세계의 강: 나일강 · 아마존강',
    '',
    '영상마다 만나는 친구 목록과 신기한 사실이 설명란에 있어요. 친구를 만나는 순간으로 바로 갈 수도 있어요.',
    '어린이집·유치원·교실 TV에 차례로 틀어 두기 좋아요.',
    '',
    '👉 직접 헤엄쳐 보기: https://anywhere.sysout.co.kr/sea'
  ].join('\n');
const out = ['# 바다 영상 업로드 키트', '', '`node tools/record/make-upload-kit.mjs` 로 만든 파일. 영상은 `recordings/`, 썸네일은 `thumbnails/`.', '',
  '공통 설정: 시청자층 **아동용** · 카테고리 **교육** · 언어 **한국어** · 재생목록 **🐠 바다 여행**. 처음 1–2개는 일부 공개로 확인한 뒤 공개.', '',
  '## 재생목록', '', '- 이름·설명은 아래 그대로. 공개 범위 **공개**, 정렬 **수동**(아래 올리는 순서대로), 새 영상은 **맨 아래에 추가**.',
  '- 유튜브 스튜디오 → 콘텐츠 → 재생목록 → 새 재생목록. 영상 올릴 때 "재생목록" 칸에서 골라 넣으면 됨.', '',
  '**이름**', '', '```', PLAYLIST_NAME, '```', '', '**설명**', '', '```',
  PLAYLIST_DESC, '```', '',
  '## 올리는 순서 (이틀에 하나 예약 공개)', '', '| 순서 | 바다 | 길이 | 영상 파일 | 썸네일 |', '|---|---|---|---|---|'];
const sections = [];
const kit = []; // 업로드 폴더에 쓸 영상별 정보
UPLOAD_ORDER.forEach((sid, i) => {
  const site = DIVE_SITES.find((s) => s.id === sid);
  const o = order[sid];
  const p = PICK[sid];
  const total = duration(path.join(REC, o.video));
  out.push(`| ${i + 1} | ${site.emoji} ${site.shortName} | ${mmss(total)} | \`${o.video}\` | \`thumbnails/ocean-${sid}.jpg\` |`);
  const title = `${p.title} | 어디든 탐험대`;
  if (title.length > 100) throw new Error(`${sid} 제목이 100자를 넘음`);
  const where = RIVER.has(sid) ? '물속' : '바닷속';
  const friends = o.meets.map((m) => `- ${SEA_CREATURES[m.id].emoji} ${SEA_CREATURES[m.id].name} — ${firstSentence(SEA_CREATURES[m.id].desc)}`);
  const fact = SEA_FACTS[p.star]?.fact || firstSentence(SEA_CREATURES[p.star].desc);
  const desc = [
    `🫧 ${/바다$/.test(site.name) ? `${site.name} 속` : `${site.name.replace(/\s*\(.*?\)/, '')} ${where}`} 3D 탐험! 친구 ${o.meets.length}마리를 모두 만날 때까지 함께 찾아봐요.`,
    '',
    site.intro,
    '',
    `🐟 이 영상에서 만나는 친구들 (${o.meets.length}마리)`,
    ...friends,
    '',
    `💡 오늘의 신기한 사실 — ${SEA_CREATURES[p.star].emoji} ${SEA_CREATURES[p.star].name}`,
    fact,
    '',
    '⏱️ 친구를 만나는 순간',
    ...chapters(site, o.meets, total),
    '',
    '👉 직접 헤엄쳐 보기: https://anywhere.sysout.co.kr/sea',
    '',
    ['#어린이', RIVER.has(sid) ? '#민물고기' : '#바다동물', '#3D탐험', '#어디든탐험대', `#${p.tags[0].replace(/\s/g, '')}`].join(' ')
  ].join('\n');
  if (desc.length > 5000) throw new Error(`${sid} 설명이 5000자를 넘음`);
  const tags = [...p.tags, ...COMMON_TAGS].join(', ');
  kit.push({ sid, n: String(i + 1).padStart(2, '0'), site, title, desc, tags, total, video: o.video });
  sections.push(['', `## ${i + 1}. ${site.emoji} ${site.shortName}`, '', `- 영상: \`recordings/${o.video}\` (${mmss(total)})`, `- 썸네일: \`docs/youtube-channel/thumbnails/ocean-${sid}.jpg\``, '',
    '**제목**', '', '```', title, '```', '', '**설명**', '', '```', desc, '```', '', '**태그**', '', '```', tags, '```'].join('\n'));
});
// ---------- 📁 recordings/upload: 올리는 순서대로 영상(하드 링크)·썸네일·정보 글을 나란히 ----------
const UP = path.join(REC, 'upload');
fs.mkdirSync(UP, { recursive: true });
const THUMBS = path.join(ROOT, 'docs/youtube-channel/thumbnails');
for (const k of kit) {
  const base = path.join(UP, `${k.n}-${k.sid}`);
  const vid = `${base}-영상.mp4`;
  try { fs.unlinkSync(vid); } catch {}
  fs.linkSync(path.join(REC, k.video), vid); // 같은 디스크라 용량이 안 늘어남
  const thumb = path.join(THUMBS, `ocean-${k.sid}.jpg`);
  if (fs.existsSync(thumb)) fs.copyFileSync(thumb, `${base}-썸네일.jpg`);
  fs.writeFileSync(`${base}-정보.txt`, [
    `${k.n}. ${k.site.emoji} ${k.site.shortName} (${mmss(k.total)})`,
    `영상: ${path.basename(vid)}   썸네일: ${path.basename(base)}-썸네일.jpg`,
    '',
    '■ 제목', k.title, '',
    '■ 설명', k.desc, '',
    '■ 태그', k.tags, '',
    '■ 설정',
    '- 재생목록: ' + PLAYLIST_NAME,
    '- 시청자층: 예, 아동용입니다',
    '- 카테고리: 교육 / 동영상 언어: 한국어',
    `- 공개: 예약 (${k.n === '01' ? '첫 영상은 일부 공개로 먼저 확인한 뒤 공개' : `앞 영상 이틀 뒤, 같은 시각`})`,
    ''
  ].join('\r\n'));
}
fs.writeFileSync(path.join(UP, '00-재생목록.txt'), ['■ 재생목록 이름', PLAYLIST_NAME, '', '■ 설명', PLAYLIST_DESC, '', '■ 설정', '- 공개 범위: 공개', '- 정렬: 수동 (01부터 13 순서)', '- 새 영상 추가 위치: 맨 아래', ''].join('\r\n'));
console.log(`recordings/upload 에 ${kit.length}개 영상 폴더 정리`);
// ---------- 📺 틀어 두기: 13개를 올리는 순서대로 이어 붙인 긴 영상 (다시 인코딩 없이 그대로 이음) ----------
//   --long 을 줄 때만 만듦 (지금은 낱개만 올리는 중)
if (process.argv.includes('--long')) {
const ALL = path.join(REC, 'ocean-all-13-youtube.mp4');
const parts = UPLOAD_ORDER.map((sid) => path.join(REC, order[sid].video));
const ffmpeg = ffprobe.replace(/ffprobe(\.exe)?$/, (m, e) => `ffmpeg${e || ''}`);
if (!fs.existsSync(ALL) || parts.some((f) => fs.statSync(f).mtimeMs > fs.statSync(ALL).mtimeMs)) {
  const list = path.join(REC, 'logs/concat.txt');
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
  console.log('긴 영상 이어 붙이는 중…');
  spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', ALL], { stdio: 'inherit' });
}
const hms = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : mmss(s));
let at = 0;
const allChapters = [];
const allPlaces = [];
for (const sid of UPLOAD_ORDER) {
  const site = DIVE_SITES.find((s) => s.id === sid);
  const n = order[sid].meets.length;
  allChapters.push(`${hms(at)} ${site.emoji} ${site.shortName} — 친구 ${n}마리`);
  allPlaces.push(`- ${site.emoji} ${site.name} — ${firstSentence(site.intro)}`);
  at += duration(parts[UPLOAD_ORDER.indexOf(sid)]);
}
const allTotal = duration(ALL);
const kinds = new Set(UPLOAD_ORDER.flatMap((sid) => order[sid].meets.map((m) => m.id))).size;
const hourText = `${Math.floor(allTotal / 3600) ? `${Math.floor(allTotal / 3600)}시간 ` : ''}${Math.round((allTotal % 3600) / 60)}분`;
const allTitle = `바다 여행 13곳 한 번에 🐠 ${hourText} 틀어 두기 | 바다 친구 ${kinds}종 | 어디든 탐험대`;
if (allTitle.length > 100) throw new Error('긴 영상 제목이 100자를 넘음');
const allDesc = [
  `🫧 독도에서 남극, 아마존강까지! 바다와 강 13곳을 차례로 헤엄치며 친구 ${kinds}종을 만나요.`,
  `${hourText} 동안 저절로 이어져서 어린이집·유치원·교실 TV나 잠들기 전에 틀어 두기 좋아요.`,
  '',
  '🗺️ 이 영상에서 가는 곳',
  ...allPlaces,
  '',
  '⏱️ 바다 바로 가기',
  ...allChapters,
  '',
  '바다마다 따로 보기는 🐠 바다 여행 재생목록에 있어요.',
  '👉 직접 헤엄쳐 보기: https://anywhere.sysout.co.kr/sea',
  '',
  '#어린이 #바다동물 #3D탐험 #어디든탐험대 #틀어두기'
].join('\n');
if (allDesc.length > 5000) throw new Error('긴 영상 설명이 5000자를 넘음');
out.push('', '## 📺 틀어 두기 (긴 영상)', '', `- 영상: \`recordings/${path.basename(ALL)}\` (${hms(allTotal)}, ${(fs.statSync(ALL).size / 1e9).toFixed(1)}GB)`,
  '- 썸네일: `docs/youtube-channel/thumbnails/ocean-all-13.jpg`', '- 재생목록: **📺 틀어 두기 모음** (+ 🐠 바다 여행)',
  '- 15분 넘는 영상이라 채널 전화번호 인증이 되어 있어야 올라감. 용량이 커서 업로드에 시간이 꽤 걸림.',
  '- 언제 올리나: 낱개 영상 몇 개가 먼저 올라간 뒤(예: 3–4번째 사이)가 좋음. 시청 시간이 가장 많이 쌓이는 영상.', '',
  '**제목**', '', '```', allTitle, '```', '', '**설명**', '', '```', allDesc, '```', '', '**태그**', '', '```',
  ['틀어두기', '바다 여행', '1시간', '잠자기 전', '어린이집 영상', '유치원 영상', ...COMMON_TAGS].join(', '), '```');
}
fs.writeFileSync(path.join(ROOT, 'docs/youtube-channel/uploads.md'), [...out, ...sections, ''].join('\n'));
console.log('docs/youtube-channel/uploads.md 만듦');
