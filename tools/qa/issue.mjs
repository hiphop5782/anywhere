// 검사 도구 공통: 찾은 문제를 한 줄(JSON)씩 $QA_OUT 파일에 남김 (run_all.mjs 가 모아서 보고서로 만듦)
import fs from 'node:fs';
const OUT = process.env.QA_OUT;
/** sev: 'P0' 바로 보임 · 'P1' 가까이 가면 보임 · 'P2' 사소함 */
export function issue(city, glb, type, x, z, value, sev, note = '') {
  if (OUT) fs.appendFileSync(OUT, JSON.stringify({ city, glb: glb ? `${glb}.glb` : '', type, x: Math.round(x), z: Math.round(z), value, sev, note }) + '\n');
}
