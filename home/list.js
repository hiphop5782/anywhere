// 메인페이지에서 우주·바다·도시를 고르면 나오는 목록. 맨 위 '자동으로 여행하기'에 처음부터 초점이 가 있어 OK 만 눌러도 출발함
// 새 도시·바다는 앱 데이터에서 저절로 들어옴. 그림은 home/list/<space|sea|cities>/<id>.webp (tools/home/thumbs.mjs 로 찍음)
import { TOURIST_LANDMARKS } from '../src/data/landmarks.js?v=351';
import { DIVE_SITES } from '../src/data/ocean.js?v=351';
import { CELESTIAL_BODIES } from '../src/data/planets.js?v=351';

const PLANETS = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const EVENTS = [
  ['solar-eclipse', '개기일식'], ['lunar-eclipse', '개기월식'], ['comet', '혜성과 별똥별'], ['day-night', '해가 뜨고 지는 이유'], ['alignment', '행성 일렬 정렬'],
  ['solar-storm', '태양 폭풍과 오로라'], ['moon-probe', '다누리호 달 탐사'], ['mars-probe', '화성 탐사선 발사'], ['voyager-1', '보이저 1호'], ['dart', '소행성 충돌 실험']
];
const city = (lm) => ({ id: lm.id, name: lm.city, sub: lm.name, q: `m=c&id=${lm.id}` });

const LISTS = {
  space: {
    title: '우주', auto: '/space', autoSub: '행성과 일식, 혜성을 차례로 보여 줘요',
    groups: () => [
      ['태양과 행성', PLANETS.map((id) => ({ id, name: CELESTIAL_BODIES.find((b) => b.id === id).name, q: `m=i&b=${id}` }))],
      ['우주에서 벌어지는 일', EVENTS.map(([id, name]) => ({ id, name, q: `m=e&ev=${id}` }))]
    ]
  },
  sea: {
    title: '바다', auto: '/sea', autoSub: '바다와 강 13곳을 스스로 헤엄쳐 다녀요',
    groups: () => [['바다와 강', DIVE_SITES.map((s) => ({ id: s.id, name: s.shortName, sub: s.name, q: `m=o&id=${s.id}&as=1` }))]]
  },
  cities: {
    title: '도시', auto: '/cities', autoSub: '드론을 타고 세계 도시를 차례로 돌아봐요',
    groups: () => [
      ['한국', TOURIST_LANDMARKS.filter((l) => l.countryId === 'kr').map(city)],
      ['일본', TOURIST_LANDMARKS.filter((l) => l.countryId === 'jp').map(city)],
      ['세계', TOURIST_LANDMARKS.filter((l) => l.countryId !== 'kr' && l.countryId !== 'jp').map(city)]
    ]
  }
};

// 🔒 나중에 유료로 열 때: 여기 적은 곳만 열어 두고 나머지는 자물쇠. 지금은 모두 열림(주소에 ?lock 을 붙이면 모습만 미리 봄)
// 화면에서만 막는 것이라 실제 판매 때는 앱 쪽에서도 구매를 확인해야 함
const FREE = { space: ['earth', 'solar-eclipse'], sea: ['jeju', 'reef'], cities: ['seoul-tower', 'paris-eiffel'] };
const LOCKING = new URLSearchParams(location.search).has('lock');

const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};
function picture(src) {
  const img = make('img');
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = '';
  img.width = 480;
  img.height = 270;
  img.onerror = () => (img.style.visibility = 'hidden'); // 그림이 아직 없는 새 도시는 바탕색만
  img.src = src;
  return img;
}

let root = null;
let keepQuery = '';
export const isOpen = () => !!root;

export function openList(kind, keep = '') {
  closeList();
  const L = LISTS[kind];
  if (!L) return false;
  keepQuery = keep;
  root = make('main', `list ${kind}`);
  const top = make('div', 'list-top');
  const back = make('button', 'list-back', '← 처음으로');
  back.type = 'button';
  back.onclick = () => dispatchEvent(new Event('list:back'));
  top.append(back, make('h2', '', L.title));

  const auto = make('a', 'list-auto');
  auto.href = L.auto + (keep ? `?${keep}` : '');
  const words = make('span', 'list-auto-words');
  words.append(make('strong', '', '자동으로 여행하기'), make('span', '', L.autoSub));
  const hero = picture(`/home/list/${kind}/auto.webp`);
  hero.loading = 'eager';
  hero.width = 1280;
  hero.height = 480;
  auto.append(hero, words);
  root.append(top, auto);

  const note = make('p', 'list-note');
  note.setAttribute('role', 'status');
  for (const [name, items] of L.groups()) {
    const grid = make('div', 'list-grid');
    for (const it of items) {
      const locked = LOCKING && !FREE[kind].includes(it.id);
      const a = make(locked ? 'button' : 'a', locked ? 'tile locked' : 'tile');
      if (locked) {
        a.type = 'button';
        a.onclick = () => {
          note.textContent = `${it.name}: 아직 잠겨 있어요`;
          note.classList.add('show');
          clearTimeout(note.timer);
          note.timer = setTimeout(() => note.classList.remove('show'), 2500);
        };
      } else a.href = `/app.html?${it.q}${keep ? `&${keep}` : ''}`;
      const shot = make('span', 'shot');
      shot.append(picture(`/home/list/${kind}/${it.id}.webp`));
      if (locked) shot.append(make('i', 'lock'));
      a.append(shot, make('strong', '', it.name));
      if (it.sub && it.sub !== it.name) a.append(make('small', '', it.sub));
      if (locked) a.append(make('span', 'sr', '잠겨 있음'));
      grid.append(a);
    }
    root.append(make('h3', '', name), grid);
  }
  root.append(note);
  // 고른 칸 표시. 오래된 TV 브라우저는 :focus-visible 이 들쭉날쭉해서 직접 붙임. 마우스를 움직이면 지움
  const mark = (el) => {
    root?.querySelector('.now')?.classList.remove('now');
    el?.classList.add('now');
  };
  root.addEventListener('focusin', (e) => mark(e.target.closest('a, button')));
  root.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && mark(null));
  document.body.append(root);
  document.body.classList.add('listing');
  document.getElementById('scene').inert = true;
  auto.focus({ focusVisible: true, preventScroll: true });
  mark(auto); // 창이 아직 초점을 못 받았어도 테두리는 보이게
  return true;
}

export function closeList() {
  if (!root) return;
  root.remove();
  root = null;
  document.body.classList.remove('listing');
  document.getElementById('scene').inert = false;
}

// 방향키(리모컨): 그 방향에서 가장 가까운 칸으로
export function moveFocus(dir) {
  const all = [...root.querySelectorAll('a, button')];
  const now = document.activeElement;
  if (!all.includes(now)) return root.querySelector('.list-auto').focus({ focusVisible: true });
  const r = now.getBoundingClientRect();
  const across = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  let best = null;
  let score = Infinity;
  for (const el of all) {
    if (el === now) continue;
    const b = el.getBoundingClientRect();
    let far;
    let off;
    if (across) {
      if (Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) < 8) continue; // 좌우는 같은 줄에서만
      far = sign * (b.left + b.width / 2 - r.left - r.width / 2);
      off = 0;
    } else {
      far = sign > 0 ? b.top - r.bottom : r.top - b.bottom;
      far += 1;
      off = Math.max(0, b.left - r.right, r.left - b.right) * 3 + Math.abs(b.left - r.left) * 0.01;
      if (far < -4) continue;
    }
    if (across && far <= 4) continue;
    if (far + off < score) {
      score = far + off;
      best = el;
    }
  }
  if (!best) return;
  best.focus({ focusVisible: true, preventScroll: true });
  if (best.closest('.list-grid')) best.scrollIntoView({ block: 'center', behavior: 'auto' });
  else root.scrollTo({ top: 0 });
}
