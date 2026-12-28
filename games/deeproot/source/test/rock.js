// Paste into the console of a page opened with #dev. Sets the stage for looking at what is buried.
window.STEP = (n) => { for (let i = 0; i < n; i++) DR.frame(1 / 60); DR.stage.render(); };
/* everything that can be dug up, on show in the clearing */
window.gallery = () => {
  DR.freshWorld(4242); DR.startPlay(); document.getElementById('load').hidden = true;
  DR.P.hp = DR.P.mhp = 9999;
  for (let j = 138; j < 152; j++) for (let i = 156; i < 174; i++) DR.setTile(i, j, 0);
  for (let k = 0; k < 4; k++) DR.setTile(158 + k * 4, 141 + k, 78 + k);
  for (let k = 0; k < 8; k++) DR.setTile(157 + k * 2, 147 + (k >> 1), 82 + k);
  DR.P.x = 162; DR.P.z = 151; DR.CA.snap = true; STEP(200);
};
/* stand in a small cave dug beside the nth buried thing of that kind in that country */
window.dug = (b, t, n = 0) => {
  const T = DR.tl;
  for (let q = 0; q < T.length; q++) {
    const i = q % 300, j = Math.floor(q / 300);
    if (T[q] !== t || DR.bioAt(i, j) !== b || n--) continue;
    for (let c = 1; c < 5; c++) for (let a = -2; a < 4; a++) { DR.lq[(j + c) * 300 + i + a] = 0; DR.setTile(i + a, j + c, 0); }
    DR.setTile(i + 3, j + 2, 31);
    DR.P.x = i + 0.5; DR.P.z = j + 2.6; DR.P.aim = Math.PI; DR.CA.snap = true;
    DR.P.hp = DR.P.mhp = 9999; STEP(90);
    return [i, j];
  }
};
