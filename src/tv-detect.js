// 📺 지금 화면이 TV(셋톱박스 포함)인지 알아봄. TV 면 3D 대신 영상 화면(home/tv.html)으로 보냄 (클로드)
// 홈(index.html)과 앱(tv-remote.js)이 같이 씀. 오래된 TV 브라우저에서도 돌게 옛 문법만 씀
// 결과: window.__TV = { tv: TV 인가, lite: 가볍게 그릴까 }   주소의 lite=1 은 어디서나 켜기, lite=0 은 TV 에서도 끄기(영상 대신 3D)
(function () {
  if (window.__TV) return;
  var ua = navigator.userAgent;
  var KEY = 'tv-lite';
  var q = (/[?&]lite=([^&]*)/.exec(location.search) || [])[1];
  var touch = navigator.maxTouchPoints > 0;
  // 컴퓨터·아이폰·VR 은 아래 어림짐작에서 뺌
  var other = /Windows|Macintosh|CrOS|iPhone|iPad|Quest|OculusBrowser/i.test(ua);
  var store = function (v) {
    try {
      if (v === undefined) return localStorage.getItem(KEY) === '1';
      if (v) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
      return true;
    } catch (e) {
      return false;
    }
  };
  // 휴대폰용 그래픽 칩인데 터치가 없으면 TV
  function mobileGpu() {
    try {
      var gl = document.createElement('canvas').getContext('webgl');
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return /Mali|Immortalis|PowerVR|Adreno|VideoCore|Vivante/i.test(name);
    } catch (e) {
      return false;
    }
  }
  if (q === '0') store(false);
  var tv =
    /Web0S|webOS|Tizen|SMART-?TV|NetCast|HbbTV|BRAVIA|Google ?TV|Android ?TV|AppleTV|\bTV\b|VIDAA|Viera|NETTV|Roku|CrKey|Large Screen/i.test(ua) ||
    /\bAFT[A-Z]/.test(ua) ||
    store() ||
    (!other && !touch && ((/Android/i.test(ua) && !/Mobile/i.test(ua)) || mobileGpu()));
  // 바다 여행 주소의 tv=1: 컴퓨터·휴대폰이 확실하지 않으면 TV 로 보고 가볍게 (컴퓨터로 /sea 를 열어도 tv=1 이 붙어서 그건 뺌)
  if (!tv && !other && !touch && /[?&]tv=1/.test(location.search)) tv = true;
  // 보려던 곳에 맞는 영상으로. 주소는 바꿔치기라 리모컨 뒤로 가기가 막히지 않음
  function toVideo() {
    var s = location.search;
    var kind = /[?&]m=o/.test(s) ? 'sea' : /[?&]tour=space/.test(s) ? 'space' : /[?&](tour=(cities|landmark)|m=c)/.test(s) ? 'cities' : location.hash.slice(1);
    location.replace('/home/tv.html' + (/^(sea|space|cities)$/.test(kind) ? '#' + kind : ''));
  }
  var state = (window.__TV = { tv: tv, lite: q === '0' ? false : q === '1' || tv });

  if (tv && q !== '0') return toVideo();

  // 그래도 못 알아본 TV: 리모컨을 처음 누르는 순간 알아채고 기억함 (리모컨 키는 e.code 가 비어 있거나 TV 에만 있는 키)
  if (!tv && !other && !touch && q !== '0') {
    window.addEventListener('keydown', function found(e) {
      var c = e.keyCode;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (!(c === 461 || c === 10009 || (c >= 403 && c <= 406) || (!e.code && (c === 13 || (c >= 37 && c <= 40))))) return;
      window.removeEventListener('keydown', found, true);
      state.tv = true;
      store(true);
      toVideo();
    }, true);
  }
})();
