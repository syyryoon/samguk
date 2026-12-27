/* =====================================================================
   도트. 캐릭터는 50x48, 발끝이 맨 아래, 오른쪽을 바라보는 자세 (왼쪽은 자동 반전)
   직접 찾은 도트로 바꾸려면 SHEETS에 등록하거나 게임 안 '도트 바꾸기'를 쓰면 됩니다.
   예: guanyu: { src: 'sprites/guanyu.png', cols: 4, rows: 1, row: 0, left: false }
   ===================================================================== */
/* tall: 화면에서의 키(기본 44). 한 장짜리 그림은 살짝 숨 쉬듯 움직임 */
const SHEETS = {
  guanyu: { src: 'sprites/guanyu.png', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65,
    /* layers: 칸이 [전체, 몸, 무기] 순서. grip은 손 위치(칸 안에서의 비율) */
    layers: { grip: [.123, .574], gripBack: [.12, .553], under: 1 } },
  liubei: { src: 'sprites/liubei.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.2,
    layers: { grip: [0.158, 0.552], gripBack: [0.166, 0.581], under: 1 } },
  zhangfei: { src: 'sprites/zhangfei.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.162, 0.553], gripBack: [0.182, 0.576], under: 1 } },
  zhuge: { src: 'sprites/zhuge.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 63.8,
    layers: { grip: [0.162, 0.523], gripBack: [0.162, 0.548], under: 0 } },
  machao: { src: 'sprites/machao.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 67.6,
    layers: { grip: [0.162, 0.548], gripBack: [0.182, 0.572], under: 1 } },
  zhaoyun: { src: 'sprites/zhaoyun.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.162, 0.553], gripBack: [0.166, 0.582], under: 1 } },
  huangzhong: { src: 'sprites/huangzhong.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.8,
    layers: { grip: [0.158, 0.536], gripBack: [0.166, 0.566], under: 1 } },
  yueying: { src: 'sprites/yueying.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.4,
    layers: { grip: [0.228, 0.516], gripBack: [0.221, 0.541], under: 1 } },
  zhangjiao: { src: 'sprites/zhangjiao.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 63.7,
    layers: { grip: [0.162, 0.521], gripBack: [0.178, 0.542], under: 0 } },
  huaxiong: { src: 'sprites/huaxiong.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.162, 0.553], gripBack: [0.182, 0.576], under: 1 } },
  zhangliao: { src: 'sprites/zhangliao.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.162, 0.553], gripBack: [0.182, 0.576], under: 1 } },
  lubu: { src: 'sprites/lubu.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.0,
    layers: { grip: [0.181, 0.558], gripBack: [0.2, 0.581], under: 1 } },
  xiahoudun: { src: 'sprites/xiahoudun.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.0,
    layers: { grip: [0.157, 0.577], gripBack: [0.159, 0.555], under: 1 } },
  wenchou: { src: 'sprites/wenchou.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 64.8,
    layers: { grip: [0.157, 0.578], gripBack: [0.159, 0.553], under: 1 } },
  yanliang: { src: 'sprites/yanliang.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.1,
    layers: { grip: [0.157, 0.578], gripBack: [0.159, 0.555], under: 1 } },
  xuchu: { src: 'sprites/xuchu.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 63.5,
    layers: { grip: [0.206, 0.56], gripBack: [0.208, 0.544], under: 1 } },
  yuanshao: { src: 'sprites/yuanshao.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 70.9,
    layers: { grip: [0.197, 0.504], gripBack: [0.199, 0.522], under: 1 } },
  caocao: { src: 'sprites/caocao.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.5,
    layers: { grip: [0.179, 0.539], gripBack: [0.186, 0.566], under: 1 } },
  caoren: { src: 'sprites/caoren.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 67.7,
    layers: { grip: [0.162, 0.549], gripBack: [0.182, 0.573], under: 1 } },
  xiahouyuan: { src: 'sprites/xiahouyuan.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.1,
    layers: { grip: [0.158, 0.531], gripBack: [0.179, 0.555], under: 1 } },
  pangde: { src: 'sprites/pangde.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.9,
    layers: { grip: [0.155, 0.512], gripBack: [0.162, 0.565], under: 1 } },
  ganning: { src: 'sprites/ganning.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.4,
    layers: { grip: [0.21, 0.54], gripBack: [0.201, 0.555], under: 1 } },
  menghuo: { src: 'sprites/menghuo.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.9,
    layers: { grip: [0.178, 0.522], gripBack: [0.193, 0.55], under: 1 } },
  luxun: { src: 'sprites/luxun.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.7,
    layers: { grip: [0.191, 0.503], gripBack: [0.195, 0.566], under: 1 } },
  zhurong: { src: 'sprites/zhurong.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.6,
    layers: { grip: [0.154, 0.506], gripBack: [0.161, 0.528], under: 1 } },
  simayi: { src: 'sprites/simayi.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.188, 0.53], gripBack: [0.198, 0.526], under: 1 } },
  dongzhuo: { src: 'sprites/dongzhuo.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 70.7,
    layers: { grip: [0.129, 0.515], gripBack: [0.129, 0.537], under: 1 } },
  zhouyu: { src: 'sprites/zhouyu.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.7,
    layers: { grip: [0.171, 0.516], gripBack: [0.171, 0.544], under: 1 } },
  sunquan: { src: 'sprites/sunquan.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.3,
    layers: { grip: [0.177, 0.501], gripBack: [0.177, 0.521], under: 1 } },
  zhanghe: { src: 'sprites/zhanghe.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 67.1,
    layers: { grip: [0.16, 0.527], gripBack: [0.164, 0.535], under: 1 } },
  sunce: { src: 'sprites/sunce.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 69.7,
    layers: { grip: [0.195, 0.51], gripBack: [0.198, 0.539], under: 1 } },
  diaochan: { src: 'sprites/diaochan.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.0,
    layers: { grip: [0.208, 0.489], gripBack: [0.218, 0.51], under: 1 } },
  jiaxu: { src: 'sprites/jiaxu.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.1,
    layers: { grip: [0.173, 0.522], gripBack: [0.181, 0.539], under: 1 } },
  xuhuang: { src: 'sprites/xuhuang.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 65.5,
    layers: { grip: [0.209, 0.507], gripBack: [0.216, 0.525], under: 1 } },
  jiangwei: { src: 'sprites/jiangwei.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 70.3,
    layers: { grip: [0.206, 0.524], gripBack: [0.198, 0.567], under: 1 } },
  dengai: { src: 'sprites/dengai.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 70.3,
    layers: { grip: [0.154, 0.518], gripBack: [0.17, 0.576], under: 1 } },
  guojia: { src: 'sprites/guojia.webp', cols: 3, rows: 2, row: 0, bk: 1, left: true, tall: 68.8,
    layers: { grip: [0.182, 0.512], gripBack: [0.206, 0.551], under: 1 } },
};

const LOOK = {
  liubei:   { arm: '#2f8f5b', trim: '#e9bd4a', cape: '#1f6b45', hat: 'crown', hatc: '#e9bd4a', beard: 'goat', wp: 'sword', wc: '#ffe9a0' },
  guanyu:   { skin: '#c9553f', arm: '#247a4c', trim: '#e9bd4a', cape: '#185c39', hat: 'cap', hatc: '#2f9a5f', beard: 'long', wp: 'glaive', wc: '#7ff0dc', horse: '#a3302a' },
  zhangfei: { skin: '#d99a72', arm: '#3b4454', trim: '#c98f3a', cape: '#a52a2a', hat: 'knot', hatc: '#c22f2f', beard: 'full', wp: 'snake', wc: '#e8eef2' },
  zhaoyun:  { arm: '#dfe6ee', trim: '#5b9be0', cape: '#f4f6fa', hat: 'pony', hatc: '#c9d6e4', wp: 'spear', wc: '#bfe6ff', horse: '#f0ece4' },
  zhuge:    { arm: '#f2f0e8', trim: '#3a5fa8', robe: 1, hat: 'crown', hatc: '#2c3e6e', beard: 'goat', wp: 'fan', wc: '#ffffff' },
  huangzhong: { hair: '#e8e6e0', arm: '#c9962e', trim: '#8f1f26', cape: '#9c2229', hat: 'helm', hatc: '#e2b040', plume: '#d8342c', beard: 'full', wp: 'bow', wc: '#c97a2a' },
  machao:   { arm: '#cfd6de', trim: '#d9a93a', cape: '#2f8a96', hat: 'lion', hatc: '#eef2f6', plume: '#ffffff', wp: 'spear', wc: '#9fe4ff', horse: '#c9a26a' },
  yueying:  { arm: '#2f9a63', trim: '#d9b25a', robe: 1, hat: 'bun', hatc: '#d9b25a', wp: 'xbow', wc: '#8a5a2c' },
  yt_sword: { skin: '#d9a47a', arm: '#8a6a3a', trim: '#5a4426', hat: 'band', hatc: '#f2c62e', beard: 'goat', wp: 'sword', wc: '#d5dade' },
  yt_spear: { skin: '#d9a47a', arm: '#7a5c34', trim: '#f2c62e', hat: 'band', hatc: '#f2c62e', wp: 'spear', wc: '#d5dade' },
  yt_bow:   { skin: '#d9a47a', arm: '#9a7a44', trim: '#5a4426', hat: 'band', hatc: '#f2c62e', wp: 'bow', wc: '#7a4a22' },
  zhangjiao: { arm: '#e0ab2a', trim: '#5a3f22', robe: 1, cape: '#a8781a', hat: 'crown', hatc: '#5a3f22', beard: 'full', wp: 'staff', wc: '#fff27a', eye: '#fff27a' },
  xl_sword: { arm: '#5b5f6b', trim: '#7e2a30', hat: 'helm', hatc: '#70757f', wp: 'sword', wc: '#d5dade' },
  xl_spear: { arm: '#4f5460', trim: '#8a2f35', hat: 'helm', hatc: '#666b76', plume: '#a8323a', wp: 'spear', wc: '#d5dade' },
  xl_bow:   { arm: '#6a5a50', trim: '#7e2a30', hat: 'helm', hatc: '#70757f', wp: 'bow', wc: '#7a4a22' },
  xl_cav:   { arm: '#4f5460', trim: '#8a2f35', hat: 'helm', hatc: '#666b76', plume: '#a8323a', wp: 'spear', wc: '#d5dade', horse: '#6b4a33' },
  huaxiong: { arm: '#59595f', trim: '#a33a34', cape: '#8c2328', hat: 'knot', hatc: '#c9962e', beard: 'full', wp: 'dao', wc: '#dfe5ea' },
  zhangliao: { arm: '#3a3f4c', trim: '#d9a93a', cape: '#b32a2e', hat: 'horn', hatc: '#d9a93a', plume: '#d8342c', beard: 'goat', wp: 'glaive', wc: '#ff9a8a', horse: '#4a3a34' },
  lubu:     { arm: '#7c1f33', trim: '#e9bd4a', cape: '#c4262e', hat: 'pheasant', hatc: '#e9bd4a', plume: '#e23a3a', wp: 'halberd', wc: '#ff8f8f', horse: '#c23a24', eye: '#ff3a3a' },
};

Object.assign(LOOK, {
  xiahoudun: { arm: '#4a4468', trim: '#a8a4c0', cape: '#a52a3a', hat: 'knot', hatc: '#5a3a6a', beard: 'full', patch: 1, wp: 'dao', wc: '#e4e8f2' },
  xuchu: { skin: '#d99a72', arm: '#8a5a3a', trim: '#8a8a92', cape: '#8a7458', hat: 'knot', hatc: '#6b4426', beard: 'full', wp: 'mace', wc: '#8c8f9a' },
  yanliang: { arm: '#c08a2a', trim: '#6a2a2a', cape: '#8a4a1c', hat: 'helm', hatc: '#d9a93a', plume: '#d8342c', beard: 'full', wp: 'glaive', wc: '#ffd890', horse: '#5a4030' },
  wenchou: { arm: '#3f5a86', trim: '#d9a93a', cape: '#2c4270', hat: 'horn', hatc: '#5a78a8', beard: 'full', wp: 'spear', wc: '#cfe0ff' },
  yuanshao: { arm: '#e0b040', trim: '#8a2a30', cape: '#c89020', hat: 'crown', hatc: '#ffd860', beard: 'goat', wp: 'sword', wc: '#fff0a0' },
  caocao: { arm: '#54407c', trim: '#e9bd4a', cape: '#8c1f33', hat: 'crown', hatc: '#3a2a5c', beard: 'goat', wp: 'sword', wc: '#ff8a80' },
  xiahouyuan: { arm: '#46507a', trim: '#c8a04a', cape: '#6a2a4a', hat: 'helm', hatc: '#7a86b0', plume: '#c23a4a', beard: 'goat', wp: 'bow', wc: '#c97a2a' },
  caoren: { arm: '#6a7488', trim: '#3a4a80', cape: '#2c3a70', hat: 'helm', hatc: '#8c98b0', plume: '#4a62b0', beard: 'full', wp: 'spear', wc: '#cfe0ff' },
  pangde: { arm: '#d8d4c8', trim: '#4a5a7a', cape: '#50607c', hat: 'helm', hatc: '#e4e0d4', plume: '#3a4a6a', beard: 'full', wp: 'glaive', wc: '#cfd8e8', horse: '#e8e4dc' },
  luxun: { arm: '#c8403a', trim: '#f0d080', robe: 1, hat: 'crown', hatc: '#8a1f24', wp: 'fan', wc: '#ff9a4a' },
  ganning: { skin: '#d99a72', arm: '#a8342e', trim: '#e9bd4a', cape: '#2a7a80', hat: 'pheasant', hatc: '#c8a040', plume: '#3ab0a8', wp: 'dao', wc: '#ffb0a0' },
  menghuo: { skin: '#b87850', arm: '#7a5a2e', trim: '#d8b060', cape: '#a8803a', hat: 'horn', hatc: '#c8a868', beard: 'full', wp: 'snake', wc: '#ffc070' },
  zhurong: { skin: '#d0946a', arm: '#c04a2a', trim: '#f0c050', hat: 'pony', hatc: '#f0a030', hair: '#7a2a1c', wp: 'bow', wc: '#d8602a' },
  zhanghe: { arm: '#38506e', trim: '#b8c8dc', cape: '#4a78a0', hat: 'pony', hatc: '#a8c0dc', beard: 'goat', wp: 'spear', wc: '#9fd0ff' },
  jiangwei: { arm: '#c8d0d8', trim: '#3a8a4a', cape: '#2f7a44', hat: 'helm', hatc: '#d4dce4', plume: '#2f8a4a', wp: 'spear', wc: '#7ff0a8' },
  diaochan: { arm: '#d86a7a', trim: '#f0c050', robe: 1, hat: 'bun', hatc: '#f0c050', wp: 'sword', wc: '#ff9ac0' },
  sunce: { arm: '#d8a030', trim: '#c8302a', cape: '#c8302a', hat: 'lion', hatc: '#e9bd4a', plume: '#e0482a', beard: 'goat', wp: 'spear', wc: '#ff8a4a' },
  jiaxu: { arm: '#3a2c44', trim: '#a88a3a', robe: 1, cape: '#2a2038', hat: 'crown', hatc: '#241c30', beard: 'goat', wp: 'staff', wc: '#6af0a0' },
  xuhuang: { arm: '#4a5668', trim: '#c8a04a', cape: '#24384e', hat: 'helm', hatc: '#e8e8ec', plume: '#f0f0f0', beard: 'full', wp: 'glaive', wc: '#cfe0ff' },
  guojia: { arm: '#6a4a9a', trim: '#e9bd4a', cape: '#5a2f7a', hat: 'crown', hatc: '#d0d8e4', wp: 'fan', wc: '#a8b8ff' },
  dongzhuo: { arm: '#4a3038', trim: '#e9bd4a', cape: '#6a1f33', hat: 'crown', hatc: '#5a2a4a', beard: 'full', wp: 'dao', wc: '#ff8a5a' },
  zhouyu: { arm: '#d8dce4', trim: '#c8302a', cape: '#a8241f', hat: 'crown', hatc: '#c8d0dc', wp: 'sword', wc: '#ff9a4a' },
  sunquan: { arm: '#c8962e', trim: '#a8241f', cape: '#a8241f', hat: 'crown', hatc: '#e9bd4a', hair: '#6a2420', beard: 'full', wp: 'sword', wc: '#5fe0c0' },
  dengai: { arm: '#4e5a48', trim: '#b09a60', cape: '#36485a', hat: 'helm', hatc: '#6e7a68', plume: '#4a6a9a', beard: 'goat', wp: 'spear', wc: '#cfe0ff' },
  simayi: { arm: '#3a2c54', trim: '#a88ae0', robe: 1, cape: '#241a3a', hat: 'crown', hatc: '#1e1630', beard: 'goat', wp: 'fan', wc: '#b48aff', eye: '#c8a0ff' },
});
for (const [k, arm, trim, hat, hatc, plume, skin] of [['yc', '#b08a3a', '#6a3a24', 'helm', '#c8a04a', '#8a5a1c'], ['we', '#46587e', '#a8b4c8', 'helm', '#6a7ca0', '#3a5ab0'], ['wu', '#b0483a', '#e8c878', 'helm', '#c8685a', '#e8d8b0'], ['nm', '#6a7a3a', '#c89a4a', 'band', '#d8602a', null, '#b87850']]) for (const c of ['sword', 'spear', 'bow', 'cav'])
  LOOK[k + '_' + c] = { arm, trim, hat, hatc, ...(plume && c !== 'sword' ? { plume } : {}), ...(skin ? { skin } : {}), wp: c === 'cav' ? 'spear' : c, wc: c === 'bow' ? '#7a4a22' : '#d5dade', ...(c === 'cav' ? { horse: '#5a4436' } : {}) };

for (const c of ['sword', 'spear', 'bow', 'cav']) LOOK['sh_' + c] = { ...LOOK['we_' + c], arm: '#3f7a4c', trim: '#e8d088', hatc: '#6a9a70', ...(c === 'sword' ? {} : { plume: '#e8d088' }) };
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* back=true면 뒷모습. part: 'body' 무기 빼고, 'wep' 무기만 */
function drawBody(L, f, back, part) {
  const c = mk(50, 48), g = c.getContext('2d'); g.translate(4, 9);
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  /* 덩어리: 왼쪽·아래는 어둡게, 위는 밝게 */
  const R = (x, y, w, h, col) => { P(x, y, w, h, col); P(x, y, 1, h, shade(col, -.28)); P(x, y + h - 1, w, 1, shade(col, -.28)); if (h > 2) P(x + 1, y, w - 1, 1, shade(col, .28)); };
  const D = (x0, y0, x1, y1, col, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) P(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, col); };
  const skin = L.skin || '#f0c29a', hair = L.hair || '#2a2024', u = (L.horse ? -5 : 0) + (f ? 1 : 0), o = L.horse ? -2 : 0;
  /* 망토 */
  if (L.cape) { R(10 + o - f, 20 + u, 6, 12, L.cape); P(9 + o - f, 27 + u, 2, 6, shade(L.cape, -.2)); }
  /* 말 */
  if (L.horse) {
    const h = L.horse, d = shade(h, -.3), m = shade(h, -.6);
    P(4, 24 + f, 3, 8, m); P(5, 22 + f, 3, 3, m);
    for (const [x, k] of [[9, f], [13, 0], [22, 0], [26, f]]) { R(x, 31, 3, 6 - k, x === 13 || x === 22 ? d : h); P(x, 36 - k, 3, 2, m); }
    R(7, 23 + f, 21, 9, h); R(26, 15 + f, 7, 12, h); R(29, 12 + f, 11, 7, h);
    P(38, 16 + f, 2, 2, shade(h, -.45)); P(33, 14 + f, 2, 2, '#181014'); P(29, 9 + f, 2, 4, h); P(32, 9 + f, 2, 4, h); P(26, 11 + f, 3, 11, m);
    P(12, 23 + f, 9, 8, L.trim); P(13, 24 + f, 7, 6, shade(L.arm, -.2)); P(32, 18 + f, 8, 1, L.trim); P(36, 12 + f, 1, 7, L.trim);
  }
  /* 다리 */
  if (L.horse) { R(16, 26 + f, 5, 6, shade(L.arm, -.35)); P(16, 31 + f, 6, 2, '#2b1c1c'); }
  else if (L.robe) { R(13, 27, 13, 10, L.arm); P(18, 27, 3, 10, L.trim); P(13, 35, 13, 2, L.trim); P(15, 37, 4, 1, '#2b1c1c'); P(21, 37, 4, 1, '#2b1c1c'); }
  else { R(15, 29, 4, 6, '#3a2e38'); R(21, 29, 4, 6, '#3a2e38'); R(14, 34, 5, 4, shade(L.trim, -.4)); R(21, 34, 5, 4, shade(L.trim, -.4)); }
  /* 몸통 */
  R(14 + o, 19 + u, 12, 11, L.arm);
  if (!back) { P(16 + o, 21 + u, 8, 1, shade(L.arm, .35)); P(19 + o, 20 + u, 2, 5, L.trim); } P(14 + o, 26 + u, 12, 2, L.trim); P(19 + o, 26 + u, 2, 2, '#fff4c0');
  if (!L.robe) { P(15 + o, 28 + u, 3, 3, shade(L.arm, -.15)); P(22 + o, 28 + u, 3, 3, shade(L.arm, -.15)); }
  R(11 + o, 18 + u, 5, 5, L.robe ? L.arm : L.trim); R(24 + o, 18 + u, 5, 5, L.robe ? L.arm : L.trim);
  if (back && L.cape) { R(13 + o, 20 + u, 14, L.horse ? 11 : 14, L.cape); P(17 + o, 22 + u, 1, 9, shade(L.cape, -.2)); P(22 + o, 22 + u, 1, 9, shade(L.cape, -.2)); }
  /* 머리 */
  const hx = 14 + o, hy = 6 + u;
  R(hx, hy, 13, 13, hair); if (back) { P(hx + 3, hy + 3, 1, 9, shade(hair, .18)); P(hx + 8, hy + 3, 1, 9, shade(hair, .18)); P(hx + 12, hy + 7, 1, 4, skin); } else {
  P(hx + 3, hy + 4, 10, 8, skin); P(hx + 3, hy + 11, 9, 1, shade(skin, -.25)); P(hx + 4, hy + 4, 8, 1, shade(skin, .3));
  P(hx + 6, hy + 6, 2, 3, L.eye || '#241820'); P(hx + 10, hy + 6, 2, 3, L.eye || '#241820'); if (!L.eye) { P(hx + 7, hy + 6, 1, 1, '#fff'); P(hx + 11, hy + 6, 1, 1, '#fff'); }
  if (L.patch) { P(hx + 9, hy + 5, 4, 4, '#1a1016'); P(hx + 3, hy + 4, 7, 1, '#1a1016'); }
  P(hx + 5, hy + 5, 3, 1, hair); P(hx + 10, hy + 5, 3, 1, hair);
  if (L.beard === 'long') { R(hx + 5, hy + 10, 8, 4, hair); R(hx + 7, hy + 13, 5, 6, hair); P(hx + 8, hy + 19, 3, 2, hair); }
  if (L.beard === 'full') { P(hx + 3, hy + 9, 2, 4, hair); R(hx + 4, hy + 10, 9, 4, hair); P(hx + 6, hy + 14, 5, 1, hair); P(hx + 8, hy + 10, 2, 1, '#8c3a34'); }
  if (L.beard === 'goat') { P(hx + 7, hy + 9, 5, 1, hair); P(hx + 8, hy + 12, 3, 2, hair); }
  }
  /* 머리 장식 */
  const H = L.hatc;
  if (L.hat === 'crown') { R(hx + 3, hy - 4, 7, 5, H); P(hx + 5, hy - 5, 3, 1, H); P(hx + 6, hy - 2, 1, 2, '#7ff0dc'); P(hx, hy - 1, 13, 1, shade(H, .2)); }
  if (L.hat === 'cap') { R(hx, hy - 2, 13, 6, H); R(hx + 3, hy - 5, 6, 4, H); P(hx, hy + 3, 13, 1, L.trim); P(hx + 8, hy + 1, 2, 2, '#fff4c0'); P(hx - 4, hy + 2 + f, 4, 2, H); P(hx - 6, hy + 4 + f, 3, 2, H); }
  if (L.hat === 'knot') { R(hx + 4, hy - 4, 5, 5, hair); P(hx + 4, hy - 1, 5, 1, H); P(hx - 2, hy + f, 5, 1, H); P(hx - 4, hy + 1 + f, 3, 2, H); }
  if (L.hat === 'pony') { P(hx, hy + 3, 13, 1, H); R(hx + 4, hy - 3, 5, 3, H); R(hx - 3, hy - 2 + f, 5, 4, hair); R(hx - 6, hy + 1 + f, 4, 9, hair); P(hx + 8, hy + 3, 2, 1, '#5b9be0'); }
  if (L.hat === 'bun') { R(hx + 2, hy - 4, 8, 5, hair); P(hx - 1, hy - 2, 13, 1, H); P(hx + 10, hy - 3, 2, 3, H); R(hx - 2, hy + 6, 4, 13, hair); P(hx + 11, hy + 9, 1, 2, '#e88a8a'); }
  if (L.hat === 'band') { R(hx, hy + 1, 13, 4, H); P(hx - 4, hy + 3 + f, 4, 2, H); P(hx - 5, hy + 5 + f, 2, 4, shade(H, -.2)); }
  if (/helm|horn|lion/.test(L.hat)) {
    R(hx - 1, hy - 2, 15, 6, H); R(hx - 1, hy + 3, 4, 9, H); P(hx - 1, hy + 3, 15, 1, shade(H, -.35)); P(hx + 6, hy - 4, 3, 3, shade(H, .25));
    if (L.plume) { R(hx - 1, hy - 5 + f, 8, 3, L.plume); R(hx - 5, hy - 3 + f, 6, 4, L.plume); P(hx - 6, hy + 1 + f, 3, 4, L.plume); }
    if (L.hat === 'horn') { P(hx + 12, hy - 5, 2, 5, '#fff0c0'); P(hx + 13, hy - 7, 2, 3, '#fff0c0'); P(hx + 2, hy - 5, 2, 4, '#fff0c0'); P(hx + 1, hy - 7, 2, 3, '#fff0c0'); }
    if (back) P(hx - 1, hy + 4, 14, 7, shade(H, -.12)); if (L.hat === 'lion' && !back) { P(hx + 9, hy, 2, 2, '#3a4a5a'); P(hx + 13, hy + 1, 3, 3, H); P(hx + 4, hy - 4, 2, 2, H); P(hx + 10, hy - 4, 2, 2, H); }
  }
  if (L.hat === 'pheasant') { R(hx + 3, hy - 3, 7, 4, H); P(hx, hy, 13, 1, H); for (let i = 0; i < 13; i++) { const y = hy - 3 - Math.round(Math.sin(i / 5) * 5); P(hx + 4 - i, y + f, 2, 2, i % 4 ? L.plume : '#ffb0a0'); } for (let i = 0; i < 9; i++) P(hx + 9 + i, hy - 3 - Math.round(Math.sin(i / 3.4) * 5) + f, 2, 2, i % 4 ? L.plume : '#ffb0a0'); }
  /* 무기 */
  if (L.wp === 'bow') { R(8 + o, 17 + u, 4, 9, '#7a4a22'); P(8 + o, 14 + u, 1, 3, '#fff'); P(10 + o, 14 + u, 1, 3, '#fff'); }
  if (part === 'body') return outline(c, '#1a0d14'); if (part === 'wep') g.clearRect(-4, -9, 50, 48);
  const wx = 30 + o, wy = u, W = L.wc, pole = '#5a3424', hand = () => { P(wx - 2, 23 + wy, 4, 3, skin); P(wx - 4, 21 + wy, 3, 4, shade(L.arm, -.1)); };
  const bot = L.horse ? 32 : 37;
  if (L.wp === 'spear') { P(wx, 8 + wy, 1, bot - 8 - wy, pole); P(wx + 1, 8 + wy, 1, bot - 8 - wy, shade(pole, .3)); P(wx - 1, 5 + wy, 4, 4, W); P(wx, 2 + wy, 2, 3, W); P(wx - 1, 9 + wy, 4, 2, '#c22f2f'); hand(); }
  if (L.wp === 'snake') { P(wx, 10 + wy, 2, 27 - wy, '#8a3a2a'); for (let i = 0; i < 9; i++) P(wx + [0, 1, 1, 0, -1, -1, 0, 1, 0][i], 1 + i + wy, 2, 1, i % 3 ? W : shade(W, -.25)); P(wx - 2, 10 + wy, 6, 1, '#e9bd4a'); hand(); }
  if (L.wp === 'glaive') { P(wx, 11 + wy, 2, bot - 11 - wy, pole); P(wx, 2 + wy, 3, 9, W); P(wx + 2, 1 + wy, 3, 8, W); P(wx + 4, 3 + wy, 2, 5, shade(W, .5)); P(wx + 2, wy, 2, 1, W); P(wx - 1, 5 + wy, 1, 3, W); P(wx - 1, 10 + wy, 5, 2, '#e9bd4a'); hand(); }
  if (L.wp === 'halberd') { P(wx, 8 + wy, 2, bot - 8 - wy, pole); P(wx, 1 + wy, 2, 7, W); P(wx - 1, 3 + wy, 4, 3, W); P(wx + 4, 5 + wy, 2, 7, W); P(wx + 5, 6 + wy, 2, 5, shade(W, .5)); P(wx + 2, 8 + wy, 2, 1, '#e9bd4a'); P(wx - 3, 6 + wy, 2, 5, W); P(wx - 1, 8 + wy, 1, 1, '#e9bd4a'); hand(); }
  if (L.wp === 'sword') { D(wx, 21 + wy, wx + 6, 9 + wy, W, 2); D(wx + 1, 21 + wy, wx + 7, 9 + wy, '#fff'); D(wx - 2, 20 + wy, wx + 3, 23 + wy, '#e9bd4a'); hand(); }
  if (L.wp === 'dao') { D(wx - 1, 22 + wy, wx + 3, 12 + wy, W, 4); D(wx + 3, 12 + wy, wx + 4, 5 + wy, W, 4); D(wx + 3, 20 + wy, wx + 7, 6 + wy, '#fff'); P(wx - 2, 22 + wy, 7, 2, '#e9bd4a'); hand(); }
  if (L.wp === 'mace') { P(wx, 14 + wy, 2, 20, pole); R(wx - 3, 3 + wy, 8, 11, W); for (const [a, b] of [[-5, 4], [-5, 9], [5, 4], [5, 9], [0, 1]]) P(wx + a, b + wy, 2, 2, '#dfe5ea'); P(wx - 1, 5 + wy, 2, 7, shade(W, .3)); hand(); }
  if (L.wp === 'bow') { for (let i = -9; i <= 9; i++) P(wx + 3 - Math.round(i * i / 14), 23 + i + wy, 2, 1, Math.abs(i) < 2 ? '#e9bd4a' : W); P(wx - 3, 15 + wy, 1, 17, '#f4ead0'); P(wx - 4, 23 + wy, 10, 1, '#e8dcc0'); P(wx + 6, 22 + wy, 2, 3, '#dfe5ea'); hand(); }
  if (L.wp === 'xbow') { P(wx - 4, 22 + wy, 11, 2, W); P(wx + 4, 17 + wy, 2, 12, shade(W, -.2)); P(wx + 3, 16 + wy, 1, 2, '#d9b25a'); P(wx + 3, 28 + wy, 1, 2, '#d9b25a'); P(wx + 6, 22 + wy, 2, 1, '#dfe5ea'); P(wx - 2, 24 + wy, 3, 3, skin); }
  if (L.wp === 'fan') { hand(); P(wx, 19 + wy, 2, 5, '#d9b25a'); R(wx - 1, 11 + wy, 8, 8, W); P(wx, 9 + wy, 6, 2, W); for (const k of [1, 3, 5]) P(wx - 1 + k, 11 + wy, 1, 8, '#c5cedd'); P(wx + 1, 18 + wy, 3, 2, '#4aa8e0'); }
  if (L.wp === 'staff') { P(wx, 10 + wy, 2, 27 - wy, '#6a4a2c'); P(wx - 2, 5 + wy, 2, 6, '#6a4a2c'); P(wx + 3, 4 + wy, 2, 7, '#6a4a2c'); P(wx, 4 + wy, 3, 4, W); P(wx + 1, 3 + wy, 1, 6, '#fff'); hand(); }
  return outline(c, '#1a0d14');
}
function outline(c, col) {
  const w = c.width, h = c.height, o = mk(w, h), g = o.getContext('2d'), s = mk(w, h), q = s.getContext('2d');
  q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, w, h);
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(s, x, y);
  g.drawImage(c, 0, 0); return o;
}

/* 유닛 키 → {frames:[canvas], w, h, left} */
const SPR = {};
const baseSprite = k => ({ frames: [drawBody(LOOK[k], 0), drawBody(LOOK[k], 1)], back: [drawBody(LOOK[k], 0, 1), drawBody(LOOK[k], 1, 1)], w: 50, h: 48, left: false, ...(() => { const h = LOOK[k].horse, grip = [(h ? 33 : 35) / 50, (h ? 28.5 : 33.5) / 48]; return { lf: { body: drawBody(LOOK[k], 0, 0, 'body'), wep: drawBody(LOOK[k], 0, 0, 'wep'), grip }, lb: { body: drawBody(LOOK[k], 0, 1, 'body'), wep: drawBody(LOOK[k], 0, 1, 'wep'), grip } }; })() });
function buildSprites() { for (const k in LOOK) SPR[k] = baseSprite(k); }
/* 병사: 그림 4장을 세력마다 색만 바꿔 씀. cloth 남색 옷, trim 붉은 테두리와 술, metal 쇠 갑옷을 [색상, 채도배율, 밝기배율]로 바꿈 */
const TINT = {
  we: { cloth: [218, 1.05, 1.5], metal: [216, .3, 1.08] },
  yt: { cloth: [30, .8, 1.9], trim: [48, 1.15, 1.6], metal: [32, .52, .95] },
  xl: { cloth: [345, .95, 1.5], trim: [32, .85, 1.1], metal: [330, .2, .72] },
  yc: { cloth: [40, 1.15, 2.4], trim: [214, 1, 1.05], metal: [43, .5, 1.3] },
  wu: { cloth: [2, 1.35, 2.1], trim: [44, 1, 1.45], metal: [4, .52, 1.25] },
  sh: { cloth: [146, 1.05, 1.75], trim: [44, 1, 1.4], metal: [150, .3, 1.1] },
  nm: { cloth: [105, .95, 1.9], trim: [26, 1.1, 1.4], metal: [84, .36, 1] },
};
for (const [c, v] of Object.entries({"sword": {"tall": 64.8, "layers": {"grip": [0.151, 0.502], "gripBack": [0.159, 0.514], "under": 1}}, "spear": {"tall": 66.0, "layers": {"grip": [0.096, 0.51], "gripBack": [0.106, 0.523], "under": 1}}, "bow": {"tall": 65.1, "layers": {"grip": [0.126, 0.503], "gripBack": [0.093, 0.522], "under": 1}}, "cav": {"tall": 80.6, "layers": {"grip": [0.258, 0.415], "gripBack": [0.814, 0.432], "under": 1, "push": 20}}})) for (const f in TINT) if (!(f === 'yt' && c === 'cav')) SHEETS[f + '_' + c] = { src: `sprites/s_${c}.webp`, cols: 3, rows: 2, row: 0, bk: 1, left: true, ...v, tint: TINT[f] };
function recolor(img, t) {
  if (!Object.keys(t).length) return img; const c = mk(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  let D; try { D = g.getImageData(0, 0, c.width, c.height); } catch { return img; }
  const d = D.data, W = c.width, cw = Math.floor(W / 3);
  const set = (i, h, s, v) => { s = Math.min(1, s); v = Math.min(1, v); const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }; d[i] = f(5); d[i + 1] = f(3); d[i + 2] = f(1); };
  /* 무기 칸을 먼저 읽어 두어 날붙이는 색을 바꾸지 않음 */
  const wep = new Uint8Array(cw * c.height); for (let y = 0, n = 0; y < c.height; y++) for (let x = 0; x < cw; x++, n++) wep[n] = d[(y * W + x + cw * 2) * 4 + 3] > 110;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const r = d[i], a = d[i + 1], b = d[i + 2], mx = Math.max(r, a, b), mn = Math.min(r, a, b), v = mx / 255, df = mx - mn, s = mx ? df / mx : 0; if (v < .07) continue;
    let h = 0; if (df) h = mx === r ? ((a - b) / df + 6) % 6 : mx === a ? (b - r) / df + 2 : (r - a) / df + 4; h *= 60;
    if (h > 198 && h < 245 && s > .36) { if (t.cloth) set(i, t.cloth[0], s * t.cloth[1], v * t.cloth[2]); }
    else if ((h > 344 || h < 9.5) && s > .5 && v > .3) { if (t.trim) set(i, t.trim[0], s * t.trim[1], v * t.trim[2]); }
    else if (t.metal && v < .82 && (s < .13 || h > 180 && h < 260)) { const n = i / 4, x = n % W, y = (n / W) | 0; if (x >= cw * 2 || wep[y * cw + x % cw]) continue; set(i, t.metal[0], t.metal[1], v * t.metal[2]); }
  }
  g.putImageData(D, 0, 0); return c;
}
/* 이번 관문에 나오는 병사만 그림을 올리고 나머지는 내려서 메모리를 아낌 */
async function needSoldiers(keys, cust) { for (const k in SHEETS) if (SHEETS[k].tint && !cust[k] && !keys.has(k) && SPR[k]?.custom) SPR[k] = baseSprite(k); for (const k of keys) if (SHEETS[k]?.tint && !cust[k] && !SPR[k]?.custom) { await loadSheet(k, SHEETS[k]); await new Promise(r => setTimeout(r)); } }
function sheetToSprite(img, o) {
  if (o.tint) img = recolor(img, o.tint);
  const cw = Math.floor(img.width / o.cols), ch = Math.floor(img.height / o.rows);
  const cut = row => Array.from({ length: o.cols }, (_, i) => { const c = mk(cw, ch); c.getContext('2d').drawImage(img, i * cw, Math.min(row, o.rows - 1) * ch, cw, ch, 0, 0, cw, ch); return c; });
  /* 화면에서는 키 44 안에 들어오게 맞춤. bk: 뒷모습 줄(없으면 -1) */
  const k = o.tall ? o.tall / ch : Math.min(44 / ch, 46 / cw), L = o.layers, one = a => L ? a.slice(0, 1) : a, a = cut(o.row), b = o.bk >= 0 ? cut(o.bk) : a, fr = one(a);
  return { frames: fr, back: one(b), ...(L ? { lf: { body: a[1], wep: a[2], grip: L.grip }, lb: { body: b[1], wep: b[2], grip: L.gripBack || L.grip, under: L.under, push: L.push || 0 } } : {}), w: cw * k, h: ch * k, left: !!o.left, custom: 1, fine: ch > 100 };
}
const loadSheet = (key, o) => new Promise(ok => { const i = new Image(); i.onload = () => { SPR[key] = sheetToSprite(i, o); ok(true); }; i.onerror = () => ok(false); i.src = o.src; });

/* ---------- 지형 타일 (32x32) ---------- */
const PAL = {
  dry:   { g: ['#9a9a4a', '#a8a653', '#8b8c42', '#b7b05f'], road: ['#c9a468', '#d8b67a', '#b48f56'], leaf: ['#3f7a3c', '#57984a', '#2b5a30'], rock: '#8d8377' },
  ochre: { g: ['#c09a55', '#cba764', '#b08a49', '#d8b878'], road: ['#a98a5e', '#b99b70', '#94774e'], leaf: ['#7a7a34', '#949243', '#5b5c28'], rock: '#9b7d5e' },
  dusk:  { g: ['#7d6a52', '#8a765c', '#6e5c47', '#9a866a'], road: ['#a28a6e', '#b39b7e', '#8c755b'], leaf: ['#4d6a4a', '#64835c', '#374f38'], rock: '#726a72' },
  night: { g: ['#5a6a5c', '#66786a', '#4c5a50', '#76887a'], road: ['#8a8276', '#9a9286', '#746c62'], leaf: ['#33584e', '#467064', '#24423c'], rock: '#686c80', soil: '#54504e' },
  jungle: { g: ['#5f8f42', '#6fa04e', '#4e7a38', '#86b45e'], road: ['#a88a58', '#b89a68', '#92764a'], leaf: ['#2a7040', '#46944e', '#1c5030'], rock: '#7a8068', soil: '#6e5434' },
  autumn: { g: ['#a89a54', '#b8aa62', '#948748', '#d0c27c'], road: ['#b89a6a', '#c8aa7a', '#a0845a'], leaf: ['#b0622a', '#d08a3a', '#844420'], rock: '#7f8088', soil: '#7a5c3c' },
};
function rng(s) { return () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296); }
/* 윗면 그림만. 키가 있는 것은 view.js에서 입체로 세움 */
function drawMap(st, f) {
  const H = st.map.length, W = st.map[0].length, c = mk(W * 32, H * 32), g = c.getContext('2d'), pal = PAL[st.pal];
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const at = (x, y) => (st.map[y] || '')[x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = at(x, y), X = x * 32, Y = y * 32, r = rng(x * 97 + y * 389 + 7), I = n => Math.floor(r() * n);
    P(X, Y, 32, 32, (x + y) % 2 ? pal.g[0] : shade(pal.g[0], .05));
    for (let i = 0; i < 16; i++) P(X + I(30), Y + I(31), 1 + I(3), 1, pal.g[1 + I(3)]);
    for (let i = 0; i < 3; i++) { const a = X + 3 + I(25), b = Y + 5 + I(24); P(a, b - 2, 1, 3, pal.g[2]); P(a + 2, b - 3, 1, 4, pal.g[3]); P(a + 4, b - 1, 1, 2, pal.g[2]); }
    if (t === ',' || t === 'g') {
      P(X, Y, 32, 32, pal.road[0]); for (let i = 0; i < 14; i++) P(X + I(29), Y + I(31), 1 + I(4), 1, pal.road[1 + I(2)]);
      for (let i = 0; i < 2; i++) { const a = X + 3 + I(24), b = Y + 3 + I(24); P(a, b, 3, 2, pal.road[2]); P(a, b, 3, 1, pal.road[1]); }
      for (const [dx, ex] of [[-1, 0], [1, 30]]) if (!',gb'.includes(at(x + dx, y) || ',')) for (let i = 0; i < 32; i += 3) P(X + ex + (dx < 0 ? 0 : -I(3)), Y + i, 2 + I(3), 3, pal.g[I(3)]);
    }
    if (t === 'w' || t === 's' || t === 'b' || t === 'o') {
      const a = t === 's' ? '#5fa3a8' : '#3b7f9c'; P(X, Y, 32, 32, a);
      for (let i = 0; i < 9; i++) { const px = (I(32) + f * 4) % 28; P(X + px, Y + 2 + I(28), 3 + I(5), 1, i % 3 ? shade(a, .22) : shade(a, .55)); }
      if (t === 's') for (let i = 0; i < 5; i++) { const px = X + 2 + I(24), py = Y + 3 + I(23); P(px, py, 6, 4, pal.rock); P(px, py, 6, 1, shade(pal.rock, .35)); P(px, py + 4, 6, 1, '#dff4f4'); }
      for (const [dy, ey] of [[-1, 0], [1, 29]]) if (!'wsbd'.includes(at(x, y + dy) || 'w')) { P(X, Y + ey, 32, 3, shade(pal.g[2], -.25)); P(X, Y + (dy < 0 ? 3 : 28), 32, 1, '#cfeaea'); }
      for (const [dx, ex] of [[-1, 0], [1, 29]]) if (!'wsbd'.includes(at(x + dx, y) || 'w')) P(X + ex, Y, 3, 32, shade(pal.g[2], -.25));
    }
    if (t === 'b') { for (let i = 0; i < 32; i += 5) { P(X, Y + i, 32, 4, i % 2 ? '#a8743f' : '#b9834a'); P(X, Y + i, 32, 1, '#d19d60'); P(X, Y + i + 4, 32, 1, '#5a3820'); } if (at(x - 1, y) !== 'b') P(X, Y, 3, 32, '#6b4426'); if (at(x + 1, y) !== 'b') P(X + 29, Y, 3, 32, '#6b4426'); }
    if (t === 'd') { for (let i = 0; i < 32; i += 6) { P(X, Y + i, 32, 6, i % 4 ? '#8f6238' : '#9c6d40'); P(X, Y + i, 32, 1, '#b98a58'); P(X, Y + i + 5, 32, 1, '#4a2e1a'); P(X + 3 + I(24), Y + i + 2, 1, 1, '#3a2214'); } if (at(x - 1, y) === 'w') P(X, Y, 3, 32, '#5c3a20'); if (at(x + 1, y) === 'w') P(X + 29, Y, 3, 32, '#5c3a20'); if (at(x, y - 1) === 'w') P(X, Y, 32, 3, '#5c3a20'); if (at(x, y + 1) === 'w') P(X, Y + 29, 32, 3, '#5c3a20'); }
    if (t === 'x') { P(X, Y, 32, 32, '#3a2620'); for (let i = 0; i < 24; i++) P(X + I(29), Y + I(30), 2 + I(3), 2, ['#e8602a', '#5a3224', '#8a3a20', '#ffb040'][I(4)]); }
    if (t === '#') { P(X, Y, 32, 32, '#8f8995'); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { P(X + i * 16 + 1, Y + j * 8 + 1, 14, 6, r() < .4 ? '#a59fac' : '#99939f'); P(X + i * 16 + 1, Y + j * 8 + 1, 14, 1, '#bdb7c4'); } }
    if (t === 'm') { const k = pal.rock; P(X, Y, 32, 32, shade(k, .08)); for (let i = 0; i < 11; i++) { const a = I(25), b = I(27), w = 4 + I(6); P(X + a, Y + b, Math.min(w, 32 - a), 4, shade(k, r() * .3 - .1)); P(X + a, Y + b, Math.min(w, 32 - a), 1, shade(k, .4)); P(X + a, Y + b + 4, Math.min(w, 32 - a), 1, shade(k, -.3)); } }
    /* 왼쪽 위에서 비치는 빛: 높은 이웃이 드리우는 그늘 */
    const h = (a, b) => +(st.h[b] || '')[a] || 0, dl = h(x - 1, y) - h(x, y), du = h(x, y - 1) - h(x, y);
    if (x && dl > 0) { P(X, Y, 3 + dl * 3, 32, 'rgba(30,12,40,.26)'); } if (y && du > 0) { P(X, Y, 32, 3 + du * 3, 'rgba(30,12,40,.22)'); }
    P(X, Y, 32, 1, 'rgba(255,255,230,.16)'); P(X, Y, 1, 32, 'rgba(255,255,230,.12)'); P(X, Y + 31, 32, 1, 'rgba(30,10,30,.2)'); P(X + 31, Y, 1, 32, 'rgba(30,10,30,.2)');
  }
  return c;
}
/* 옆면 32x100, 한 단이 10px. kind: 지형 글자 */
function drawSide(st, kind, dark) {
  const c = mk(32, 100), g = c.getContext('2d'), pal = PAL[st.pal], r = rng(kind.charCodeAt(0) * 31), I = n => Math.floor(r() * n), P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === '#') { P(0, 0, 32, 100, '#5c5762'); for (let j = 0; j < 17; j++) for (let i = -1; i < 3; i++) { const x = i * 14 + (j % 2) * 7; P(x, j * 6, 13, 5, r() < .3 ? '#8b8690' : '#7b7681'); P(x, j * 6, 13, 1, '#a29ca8'); } }
  else if (kind === 'w' || kind === 's') { P(0, 0, 32, 100, '#2f6c8c'); P(0, 0, 32, 2, '#bfe6ea'); for (let i = 0; i < 40; i++) P(I(31), 3 + I(90), 1, 4 + I(8), i % 3 ? '#4b8fae' : '#7fc0d2'); }
  else if (kind === 'b') { P(0, 0, 32, 100, '#23404f'); P(0, 0, 32, 5, '#a8743f'); P(0, 0, 32, 1, '#d19d60'); P(0, 5, 32, 2, '#4d2f1a'); P(3, 7, 4, 93, '#7a5230'); P(25, 7, 4, 93, '#7a5230'); }
  else if (kind === 'd') { P(0, 0, 32, 100, '#6b4426'); for (let y = 0; y < 100; y += 7) { P(0, y, 32, 6, y % 2 ? '#7a5030' : '#855a36'); P(0, y, 32, 1, '#a87545'); } P(0, 0, 32, 3, '#c39059'); P(7, 10, 5, 5, '#2a1810'); P(21, 10, 5, 5, '#2a1810'); }
  else if (kind === 'p') { P(0, 0, 32, 100, '#5c3a20'); for (let i = 0; i < 32; i += 6) { P(i, 0, 5, 100, '#8a5c34'); P(i + 2, 0, 1, 100, '#b07c4a'); P(i + 4, 0, 1, 100, '#6b4426'); } P(0, 9, 32, 3, '#4d2f1a'); P(0, 9, 32, 1, '#c39059'); }
  else {
    const e = kind === 'm' ? pal.rock : { dry: '#8a6238', ochre: '#a87a45', dusk: '#6b5444' }[st.pal] || pal.soil; P(0, 0, 32, 100, e);
    for (let y = 0; y < 100; y += 5) for (let x = -I(6); x < 32; x += 6 + I(6)) { const w = 4 + I(6), k = shade(e, r() * .26 - .16); P(x, y, w, 4, k); P(x, y, w, 1, shade(k, .18)); }
    for (let y = 9; y < 100; y += 10) P(0, y, 32, 1, shade(e, -.34));
    if (kind === '.') { P(0, 0, 32, 3, pal.g[0]); P(0, 0, 32, 1, pal.g[3]); for (let i = 0; i < 32; i += 2) P(i, 3, 2, I(4), pal.g[i % 4 ? 0 : 2]); }
    if (kind === ',') { P(0, 0, 32, 2, pal.road[0]); P(0, 2, 32, 1, pal.road[2]); }
  }
  P(0, 0, 32, 100, dark ? 'rgba(28,8,40,.42)' : 'rgba(28,8,40,.12)'); return c;
}
/* 세워 두는 그림: 나무, 바위 */
function drawProp(st, kind, v) {
  const c = mk(44, 48), g = c.getContext('2d'), pal = PAL[st.pal], r = rng(v * 77 + 5), P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 'f') for (const [a, b] of v % 2 ? [[2, 2], [22, 6]] : [[20, 1], [1, 7]]) { P(a + 9, b + 26, 4, 14, '#5a3a24'); P(a + 9, b + 26, 1, 14, '#3c2418'); for (const [x, y, w, h, k] of [[1, 12, 20, 16, 2], [3, 8, 16, 18, 2], [1, 11, 18, 13, 0], [4, 4, 14, 14, 0], [7, 1, 8, 8, 0], [7, 2, 7, 4, 1], [4, 9, 6, 4, 1], [12, 12, 6, 3, 1], [3, 17, 5, 3, 1], [11, 19, 5, 2, 1], [16, 17, 4, 6, 2]]) P(a + x, b + y, w, h, pal.leaf[k]); }
  if (kind === 'm') for (const [cx, by, hh] of [[17, 40, 24], [31, 41, 14]]) for (let i = 0; i < hh; i++) { const w = Math.floor(i * .75) + 5, y = by - hh + i, k = pal.rock; P(cx - (w >> 1), y, w, 1, k); P(cx - (w >> 1), y, (w >> 1) - Math.floor(r() * 2), 1, shade(k, .25)); P(cx + (w >> 2), y, (w >> 2) + 1, 1, shade(k, -.35)); if (i < 3) P(cx - (w >> 1), y, w, 1, shade(k, .5)); }
  return outline(c, 'rgba(26,13,20,.85)');
}

/* ---------- 그림 지형 ---------- */
const artCache = {};
function loadArt(id) {
  return artCache[id] ||= Promise.all(['g', 'p'].map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `art/${id}_${k}.webp`; }))).then(([g, p]) => {
    const A = ART[id], T = g.width / 2;
    const tile = Array.from({ length: g.height / T * 2 }, (_, i) => { const c = mk(T, T), x = c.getContext('2d'); x.drawImage(g, i % 2 * T, (i >> 1) * T, T, T, 0, 0, T, T); const l = A.lum[i] - 1; if (l > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, l); x.drawImage(g, i % 2 * T, (i >> 1) * T, T, T, 0, 0, T, T); } if (A.wash?.[i]) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = A.wash[i]; x.fillRect(0, 0, T, T); } return c; });
    const prop = A.box.map(([w, h], i) => { const c = mk(w, h); c.getContext('2d').drawImage(p, i % 3 * 250, (i / 3 | 0) * 250, w, h, 0, 0, w, h); return c; });
    /* 비스듬한 난간을 반듯하게 펴서 칸 모서리에 붙임 */
    let rail = null; if (A.rail) { const s = prop[A.rail[0]], k = A.rail[1], H = Math.round(s.height - s.width * k), x0 = A.rail[3], n = A.rail[4]; rail = mk(n, H); const x = rail.getContext('2d'); for (let i = 0; i < n; i++) x.drawImage(s, i + x0, 0, 1, s.height, i, Math.round((i + x0 - s.width) * k), 1, s.height); }
    /* 비스듬한 벽과 문 그림을 반듯하게 폄 */
    const flat = ([i, k, pad, H]) => { const s = prop[i], c = mk(s.width, H), x = c.getContext('2d'); for (let j = 0; j < s.width; j++) x.drawImage(s, j, 0, 1, s.height, j, Math.round((j - s.width) * k) + pad, 1, s.height); return c; };
    return { A, T, tile, prop, wall: A.wall && flat(A.wall.p), gate: A.gate && flat(A.gate.p), rail, sea: tile[A.top.w ?? 3] };
  }).catch(() => { delete artCache[id]; return null; });
}
/* 윗면: 한 칸 96px. 무늬 한 장이 2칸, 물은 4칸을 거울처럼 이어 붙임 */
const ACELL = 96;
function drawMapArt(st, f, R) {
  const N = ACELL, H = st.map.length, W = st.map[0].length, c = mk(W * N, H * N), g = c.getContext('2d'), at = (x, y) => (st.map[y] || '')[x], h = (x, y) => +(st.h[y] || '')[x] || 0, T = R.T, wet = t => t === 'w' || t === 's' || t === 'o';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = at(x, y), i = R.A.top[t] ?? 0, X = x * N, Y = y * N;
    if (wet(t)) { const n = 4, q = T / n, a = x % (2 * n), b = y % (2 * n), mx = a >= n, my = b >= n, sx = (mx ? 2 * n - 1 - a : a) * q, sy = (my ? 2 * n - 1 - b : b) * q; g.save(); g.beginPath(); g.rect(X, Y, N, N); g.clip(); g.translate(X + (mx ? N : 0), Y + (my ? N : 0)); g.scale(mx ? -1 : 1, my ? -1 : 1); g.drawImage(R.tile[i], sx, sy, q, q, 0, 0, N, N); if (f) { g.globalAlpha = .45; g.drawImage(R.tile[i], Math.max(0, sx - 9), sy, q, q, 0, 0, N, N); } g.restore(); }
    else { const q = T / 2; g.drawImage(R.tile[i], (x % 2) * q, (y % 2) * q, q, q, X, Y, N, N); }
    if (t === 'x') { g.fillStyle = 'rgba(20,6,4,.55)'; g.fillRect(X, Y, N, N); const r = rng(x * 31 + y * 7 + f); for (let k = 0; k < 26; k++) { g.fillStyle = ['#e8602a', '#8a3a20', '#ffb040', '#3a1410'][Math.floor(r() * 4)]; g.fillRect(X + r() * (N - 8), Y + r() * (N - 5), 4 + r() * 7, 4); } }
    /* 물가와 배 가장자리 */
    if (!wet(t)) for (const [dx, dy, a, b, w, e] of [[-1, 0, 0, 0, 7, N], [1, 0, N - 7, 0, 7, N], [0, -1, 0, 0, N, 7], [0, 1, 0, N - 7, N, 7]]) { const o = at(x + dx, y + dy); if (!o || wet(o) && t !== 'b') { g.fillStyle = 'rgba(16,8,8,.55)'; g.fillRect(X + a, Y + b, w, e); g.fillStyle = 'rgba(255,210,150,.28)'; g.fillRect(X + a, Y + b, w > e ? w : 2, w > e ? 2 : e); } }
    const dl = h(x - 1, y) - h(x, y), du = h(x, y - 1) - h(x, y); g.fillStyle = 'rgba(12,4,24,.34)'; if (x && dl > 0) g.fillRect(X, Y, Math.min(N * .6, 9 + dl * 10), N); if (y && du > 0) g.fillRect(X, Y, N, Math.min(N * .6, 9 + du * 10));
    if (!wet(t)) { g.fillStyle = 'rgba(255,225,180,.2)'; g.fillRect(X, Y, N, 2); g.fillRect(X, Y, 2, N); g.fillStyle = 'rgba(10,4,12,.5)'; g.fillRect(X, Y + N - 2, N, 2); g.fillRect(X + N - 2, Y, 2, N); }
  }
  return c;
}
/* 옆면: 너비 96, 한 단 30px. par는 무늬의 왼쪽·오른쪽 반 */
function drawSideArt(R, kind, dark, par) {
  const c = mk(96, 300), g = c.getContext('2d'), i = R.A.side[kind] ?? R.A.sideAll, q = R.T / 2; for (let y = 0; y < 300; y += 192) g.drawImage(R.tile[i], par * q, 0, q, R.T, 0, y, 96, 192);
  if (R.A.side[kind] === undefined) { const l = g.createLinearGradient(0, 0, 0, 300); l.addColorStop(0, 'rgba(8,4,16,0)'); l.addColorStop(1, 'rgba(8,4,16,.6)'); g.fillStyle = l; g.fillRect(0, 0, 96, 300); g.fillStyle = 'rgba(255,215,160,.4)'; g.fillRect(0, 0, 96, 4); }
  g.fillStyle = dark ? 'rgba(10,4,26,.5)' : 'rgba(10,4,26,.1)'; g.fillRect(0, 0, 96, 300); return c;
}
