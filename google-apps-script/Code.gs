/**
 * Sanofrance - Doanh số TDV (máy chủ Google Apps Script)
 * Dữ liệu lưu trong chính Google Sheet chứa đoạn mã này.
 * Các trang tính: DoanhSo, CauHinh, Avatar, MatKhau (tự tạo khi chạy lần đầu).
 */
const DEF = [
  {id:'quang',short:'Quang',name:'Trịnh Minh Quang',region:'Lâm Đồng 1',target:120,phone:'',color:'#0b5cab',areas:[['Bảo Lộc',24],['Bảo Lâm',18],['Di Linh',16],['Cát Tiên',15],['Đạ Huoai',14],['Đạ Tẻh',13]]},
  {id:'luu',short:'Lưu',name:'Đậu Thị Lưu',region:'Lâm Đồng 2',target:130,phone:'',color:'#2e9e4f',areas:[['Lâm Hà',56],['Đức Trọng',20],['Đơn Dương',10],['Đà Lạt',5],['Đam Rông',5],['Lạc Dương',4]]},
  {id:'huong',short:'Hương',name:'Nguyễn Thị Diệu Hương',region:'Đắk Nông',target:100,phone:'',color:'#e8a317',areas:[['Đắk Mil',35],['Tuy Đức',15],["Đắk R'lấp",15],['Đắk Song',13],['Gia Nghĩa',9],['Cư Jút',5],['Krông Nô',5],['Đắk Glong',3]]},
  {id:'quyen',short:'Quyền',name:'Nguyễn Văn Quyền',region:'Đắk Lắk',target:150,phone:'',color:'#7b3fb3',areas:[['Ea Kar',20],["Ea H'leo",14],['Buôn Hồ',10],['Krông Ana',10],['Buôn Mê Thuột',7],['Krông Bông',6],['Krông Pắc',5],["Cư M'gar",5],['Ea Súp',5],['Cư Kuin',4],['Buôn Đôn',4],['Krông Búk',3],['Krông Năng',3],['Lắk',2],["M'Drắk",2]]},
  {id:'luong',short:'Lượng',name:'Trương Văn Lượng',region:'Gia Lai',target:300,phone:'',color:'#d7261e',areas:[['Ayun Pa',12],['Pleiku',11],['An Khê',10],['Ia Grai',8],['Krông Pa',7],['Kông Chro',6],['Kbang',6],['Đức Cơ',6],['Chư Prông',5],['Đăk Đoa',5],['Chư Sê',5],['Đắk Pơ',4],['Ia Pa',4],['Mang Yang',3],['Phú Thiện',3],['Chư Păh',3],['Chư Pưh',2]]},
  {id:'ha',short:'Hà',name:'Nguyễn Thanh Hà',region:'Kon Tum',target:90,phone:'',color:'#0e9aa7',areas:[['Ngọc Hồi',30],['TP. Kon Tum',22],['Sa Thầy',14],['Đắk Glei',10],['Đắk Tô',8],['Đắk Hà',5],["Ia H'drai",4],['Kon Rẫy',3],['Kon Plông',2],['Tu Mơ Rông',2]]}
];
const SEED_ACT = {'2026-10-10':{luong:38.05,ha:4.005,quyen:18.83,huong:39.765,quang:18.045,luu:22.6},
  '2026-11-07':{luong:39.435,ha:16.21,quyen:43.625,huong:28.978,quang:9.88,luu:14.803},
  '2026-11-14':{luong:81.71,ha:2.86,quyen:18.81,huong:41.57,quang:40.93,luu:27.12},
  '2026-11-21':{luong:39,ha:50.969,quyen:43.28,huong:25.725,quang:11.355,luu:9.79}};
const SEED_WT = {'2026-10':{luong:[null,35,100,85,70],ha:[null,15,20,20,50],quyen:[null,20,30,20,20],huong:[null,35,20,20,10],quang:[null,20,25,50,20],luu:[null,30,20,40,20]},
  '2026-11':{luong:[110,100,70,50],ha:[20,50,20,20],quyen:[80,50,30,20],huong:[30,20,15,50],quang:[30,60,50,30],luu:[30,50,20,20]}};
const HEAD = ['ID','Ngày','TDV','Địa bàn','Doanh số (triệu)','Loại','Ghi chú','Người nhập','Thời gian'];

function doGet() {
  setup();
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Doanh số TDV Sanofrance')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sh_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

/** Chạy 1 lần (hoặc tự chạy khi mở web): tạo trang tính và dữ liệu ban đầu */
function setup() {
  const ds = sh_('DoanhSo');
  if (ds.getLastRow() === 0) {
    ds.appendRow(HEAD);
    ds.getRange('B:B').setNumberFormat('@');
    ds.setFrozenRows(1);
    const rows = [];
    Object.keys(SEED_ACT).forEach(d => Object.keys(SEED_ACT[d]).forEach(t =>
      rows.push([Utilities.getUuid().slice(0, 8), d, t, '', SEED_ACT[d][t], 'tuan', 'Tổng tuần theo file KPI', 'admin', new Date()])));
    ds.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
  }
  const ch = sh_('CauHinh');
  if (!ch.getRange('A1').getValue()) {
    ch.getRange('A1').setValue(JSON.stringify({tdv: DEF, wt: SEED_WT}));
  }
  const av = sh_('Avatar'); if (av.getLastRow() === 0) av.appendRow(['TDV', 'Ảnh (base64)']);
  const mk = sh_('MatKhau'); if (mk.getLastRow() === 0) mk.appendRow(['Tài khoản', 'Mã băm mật khẩu']);
}

function cfg_() { return JSON.parse(sh_('CauHinh').getRange('A1').getValue()); }
function saveCfg_(c) { sh_('CauHinh').getRange('A1').setValue(JSON.stringify(c)); }
function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sanofrance|' + s, Utilities.Charset.UTF_8));
}
function digits_(s) { return String(s || '').replace(/\D/g, ''); }
function pw_() {
  const v = sh_('MatKhau').getDataRange().getValues(); const o = {};
  v.slice(1).forEach(r => { if (r[0]) o[r[0]] = r[1]; });
  return o;
}
function setPw_(user, h) {
  const s = sh_('MatKhau'), v = s.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === user) {
    if (h == null) s.deleteRow(i + 1); else s.getRange(i + 1, 2).setValue(h);
    return;
  }
  if (h != null) s.appendRow([user, h]);
}
function sess_(token) {
  const v = CacheService.getScriptCache().get('t_' + token);
  if (!v) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  return JSON.parse(v);
}
function canEdit_(s, tdv) { if (s.role !== 'admin' && s.tdv !== tdv) throw new Error('Bạn chỉ được nhập doanh số của chính mình.'); }
function admin_(s) { if (s.role !== 'admin') throw new Error('Chỉ tài khoản quản trị được làm thao tác này.'); }

/** Đăng nhập: role 'admin' chỉ cần mật khẩu; role 'tdv' dùng số điện thoại */
function login(role, user, pass) {
  setup();
  const pw = pw_();
  let s;
  if (role === 'admin') {
    if (hash_(pass) !== (pw.admin || hash_('123'))) throw new Error('Sai mật khẩu quản trị.');
    s = {role: 'admin', tdv: ''};
  } else {
    const ph = digits_(user);
    const t = cfg_().tdv.find(x => ph && digits_(x.phone) === ph);
    if (!t) throw new Error('Số điện thoại này chưa được quản trị đăng ký.');
    if (hash_(pass) !== (pw[t.id] || hash_(ph))) throw new Error('Sai mật khẩu.');
    s = {role: 'tdv', tdv: t.id};
  }
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('t_' + token, JSON.stringify(s), 21600);
  s.token = token;
  return s;
}

function getAll(token) {
  const s = sess_(token);
  const c = cfg_();
  const tz = Session.getScriptTimeZone();
  const v = sh_('DoanhSo').getDataRange().getValues().slice(1);
  const entries = v.filter(r => r[0]).map(r => ({
    id: String(r[0]),
    date: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd') : String(r[1]),
    tdv: r[2], area: r[3] || '', amt: Number(r[4]) || 0, kind: r[5] || 'ngay', note: r[6] || '', by: r[7] || ''
  }));
  const av = {}; sh_('Avatar').getDataRange().getValues().slice(1).forEach(r => { if (r[0]) av[r[0]] = r[1]; });
  c.tdv.forEach(t => { t.avatar = av[t.id] || ''; if (s.role !== 'admin' && t.id !== s.tdv) t.phone = ''; });
  return JSON.stringify({tdv: c.tdv, wt: c.wt || {}, entries: entries});
}

function withLock_(fn) {
  const l = LockService.getScriptLock(); l.waitLock(20000);
  try { return fn(); } finally { l.releaseLock(); }
}

/** Ghi đè toàn bộ số liệu của 1 TDV trong 1 ngày (loại 'ngay') hoặc 1 tháng (loại 'thang') */
function saveBatch(token, b) {
  const s = sess_(token); canEdit_(s, b.tdv);
  return withLock_(() => {
    const sh = sh_('DoanhSo');
    const v = sh.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    const keep = [v[0]].concat(v.slice(1).filter(r => {
      const d = r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd') : String(r[1]);
      return !(r[2] === b.tdv && d === b.date && (r[5] || 'ngay') === b.kind);
    }));
    const by = s.role === 'admin' ? 'admin' : s.tdv;
    b.rows.forEach(x => keep.push([Utilities.getUuid().slice(0, 8), b.date, b.tdv, x.area || '', Number(x.amt) || 0, b.kind, x.note || '', by, new Date()]));
    sh.clearContents();
    sh.getRange('B:B').setNumberFormat('@');
    sh.getRange(1, 1, keep.length, HEAD.length).setValues(keep.map(r => r.slice(0, HEAD.length)));
    return true;
  });
}

function deleteEntry(token, id) {
  const s = sess_(token);
  return withLock_(() => {
    const sh = sh_('DoanhSo'), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (String(v[i][0]) === String(id)) {
      canEdit_(s, v[i][2]); sh.deleteRow(i + 1); return true;
    }
    return false;
  });
}

function importRows(token, rows) {
  admin_(sess_(token));
  return withLock_(() => {
    const out = rows.map(x => [Utilities.getUuid().slice(0, 8), x.date, x.tdv, x.area || '', Number(x.amt) || 0, 'ngay', x.note || '', 'admin', new Date()]);
    if (out.length) sh_('DoanhSo').getRange(sh_('DoanhSo').getLastRow() + 1, 1, out.length, HEAD.length).setValues(out);
    return out.length;
  });
}

/** Lưu cấu hình đội ngũ (chỉ tiêu, địa bàn, số điện thoại, mục tiêu tuần) */
function saveConfig(token, json) {
  admin_(sess_(token));
  const c = JSON.parse(json);
  c.tdv.forEach(t => delete t.avatar);
  return withLock_(() => { saveCfg_({tdv: c.tdv, wt: c.wt || {}}); return true; });
}

function saveAvatar(token, id, data) {
  const s = sess_(token); canEdit_(s, id);
  if (data && data.length > 48000) throw new Error('Ảnh quá lớn.');
  return withLock_(() => {
    const sh = sh_('Avatar'), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] === id) { sh.getRange(i + 1, 2).setValue(data || ''); return true; }
    sh.appendRow([id, data || '']); return true;
  });
}

function changePass(token, oldP, newP) {
  const s = sess_(token);
  if (!newP || String(newP).length < 3) throw new Error('Mật khẩu mới cần ít nhất 3 ký tự.');
  const pw = pw_();
  const user = s.role === 'admin' ? 'admin' : s.tdv;
  let cur;
  if (s.role === 'admin') cur = pw.admin || hash_('123');
  else cur = pw[s.tdv] || hash_(digits_(cfg_().tdv.find(t => t.id === s.tdv).phone));
  if (hash_(oldP) !== cur) throw new Error('Mật khẩu hiện tại không đúng.');
  withLock_(() => setPw_(user, hash_(newP)));
  return true;
}

/** Quản trị đặt lại mật khẩu TDV về số điện thoại */
function resetPass(token, id) {
  admin_(sess_(token));
  withLock_(() => setPw_(id, null));
  return true;
}

/** Cổng API JSON cho website đặt trên Vercel (gọi bằng POST text/plain) */
function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    const fns = {login: login, getAll: getAll, saveBatch: saveBatch, deleteEntry: deleteEntry, importRows: importRows,
      saveConfig: saveConfig, saveAvatar: saveAvatar, changePass: changePass, resetPass: resetPass};
    if (!fns[req.fn]) throw new Error('Lệnh không hợp lệ.');
    out = {ok: true, data: fns[req.fn].apply(null, req.args || [])};
  } catch (err) {
    out = {ok: false, error: err.message || String(err)};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
