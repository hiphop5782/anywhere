// 🔒 무료로 열어 둘 곳을 정하는 파일. 첫 화면 목록(home/list.js)과 우주·바다·도시 자동 여행이 모두 여기를 봄
// 유료로 바꿀 때 SELLING 을 true 로. 그 전에는 모두 열려 있고, 주소에 ?lock 을 붙이면 잠근 모습을 미리 볼 수 있음
// ⚠️ 화면에서만 막는 것이라, 실제로 팔 때는 구매 확인과 앱 안 메뉴·주소로 바로 들어오는 길도 막아야 함
const SELLING = false;

export const FREE = {
  space: ['earth', 'solar-eclipse'],
  sea: ['jeju', 'reef'],
  cities: ['seoul-tower', 'paris-eiffel']
};

export const LOCK_PREVIEW = new URLSearchParams(location.search).has('lock');
export const LOCKING = SELLING || LOCK_PREVIEW;
export const isOpenPlace = (kind, id) => !LOCKING || FREE[kind].includes(id);
