import { message } from './messages.js';
// params.js — MỘT bảng mô tả mọi thứ chỉnh được trên khuôn mặt nhân vật.
//
// Bốn nhóm (khẩu hình · chân mày · khuôn mặt · mắt-mũi-miệng) trước đây nằm ở
// bốn tệp, và trang thì dựng bốn khối giao diện gần y hệt nhau cho chúng. Bốn
// khối ấy ĐÃ BẮT ĐẦU TRÔI KHỎI NHAU — một khối làm tròn theo khoá, ba khối kia
// làm tròn theo bước — nên gộp lại không phải để cho gọn mắt: gộp rồi thì thêm
// một ô gõ tay, một nút, một cách lưu là sửa MỘT lần thay vì bốn.
//
// Mỗi nhóm khai đủ bốn thứ để trang tự dựng lấy:
//   ten     nhãn hiện trên giao diện
//   kieu    bảng mẫu — [tên, {tham số}] — chỉ là ĐIỂM XUẤT PHÁT
//   muc     khoảng hợp lệ của từng tham số, cho thanh trượt và cho phép kẹp
//   dat     cách đặt bộ tham số ấy lên một rig, TRẢ VỀ giá trị thực đang dùng
//
// `dat` phải trả về giá trị thực kể cả khoá không truyền vào: nhiều tham số
// suy ra lẫn nhau (`mayX` bỏ trống thì rơi về `matX`; đổi bề rộng mặt thì
// `matX` được tính lại theo viền), nên ô số phải hiện cái rig ĐANG dùng chứ
// không phải cái vừa gửi đi.

/* ─────────────────────────────────────────────────── KHẨU HÌNH (ba kênh) */
// mở (`mieng`) · rộng/khoé (`cuoi`) · chúm (`chum`) — đúng ba kênh
// [open, wide, round] quen thuộc của các bộ viseme, nên bảng khẩu hình dùng chung được.
const KIEU_MIENG = [
  [message("preset.mouth.restSmile"),     { mieng: 0,    cuoi: 0.35, chum: 0 }],
  [message("preset.mouth.vetRest"),     { mieng: 0.6,  cuoi: 1,    chum: 0 }],
  [message("preset.mouth.closedSmile"),     { mieng: 0.08, cuoi: 1,    chum: 0 }],
  [message("preset.mouth.teethSmile"),        { mieng: 0.45, cuoi: 1,    chum: 0 }],
  [message("preset.mouth.laugh"),             { mieng: 0.85, cuoi: 0.9,  chum: 0.05 }],
  [message("preset.mouth.aa"),        { mieng: 0.86, cuoi: 0.60, chum: 0.05 }],
  [message("preset.mouth.eh"),   { mieng: 0.46, cuoi: 0.72, chum: 0 }],
  [message("preset.mouth.uw"),      { mieng: 0.30, cuoi: 0.08, chum: 0.85 }],
  [message("preset.mouth.consonant"),  { mieng: 0.15, cuoi: 0.45, chum: 0.10 }],
  [message("preset.mouth.surprise"),      { mieng: 0.70, cuoi: -0.1, chum: 0.95 }],
  [message("preset.mouth.sad"),                { mieng: 0,    cuoi: -0.7, chum: 0 }],
  [message("preset.mouth.pout"),             { mieng: 0.28, cuoi: -0.5, chum: 0.2 }],
];

/* ───────────────────────────────────────────────────────────── CHÂN MÀY */
// dai · day (bề dày ở ĐẦU mày) · cong · thon (0 dày đều → 1 đuôi nhọn) ·
// xech (độ, dương = đuôi hất LÊN). Không kiểu nào là một đường vẽ tay: cả
// mười là cùng một hàm `veChanMay`, khác nhau ở năm con số.
//
// `mayY` / `mayX` là VỊ TRÍ, đi qua transform chứ không qua `veChanMay`. Chúng
// không nằm trong bảng kiểu vì đặt mày cao thấp là chuyện của từng khuôn mặt,
// còn kiểu mày thì dùng lại được trên mọi khuôn mặt.
const KIEU_MAY = [
  [message("preset.brow.default"),     { dai: 10.5, day: 3.0, cong: 2.25, thon: 0,    xech: -2.5 }],
  [message("preset.brow.highArch"),        { dai: 10.5, day: 2.1, cong: 4.2,  thon: 0.55, xech: 0 }],
  [message("preset.brow.thickStraight"),       { dai: 11.5, day: 4.2, cong: 1.0,  thon: 0.35, xech: 1 }],
  [message("preset.brow.bushy"),       { dai: 12.0, day: 5.0, cong: 1.6,  thon: 0.25, xech: 2 }],
  [message("preset.brow.raised"),    { dai: 11.0, day: 3.4, cong: 1.2,  thon: 0.60, xech: 9 }],
  [message("preset.brow.droop"),     { dai: 10.5, day: 2.8, cong: 1.4,  thon: 0.50, xech: -9 }],
  [message("preset.brow.shortRound"),    { dai: 8.0,  day: 3.4, cong: 3.2,  thon: 0,    xech: 0 }],
  [message("preset.brow.pointed"),       { dai: 13.0, day: 3.6, cong: 2.4,  thon: 0.90, xech: 3 }],
  [message("preset.brow.korean"), { dai: 11.5, day: 3.2, cong: 0.5,  thon: 0.30, xech: 0 }],
  [message("preset.brow.round"), { dai: 9.5,  day: 2.6, cong: 5.0,  thon: 0.40, xech: -1 }],
];

/* ──────────────────────────────────────────────────────────── KHUÔN MẶT */
// Hai nửa siêu-elip nối tại điểm rộng nhất. Bốn kiểu mặt kinh điển rơi thẳng
// ra từ bảy số: trái xoan (`cam` dài, `rongCam` ~0.8) · chữ điền (`hamVuong`
// cao) · trái tim (`rongTran` > 1, `rongCam` thấp) · V-line (`rongCam` rất thấp).
//
// Bộ số của "tròn — chibi" DÒ RA từ chính đường vẽ tay cũ bằng tìm kiếm lưới:
// lệch ngang lớn nhất 1.26px trên khuôn mặt rộng 100px.
//
// Hai kiểu cực đoan (trái tim, V-line) cố ý ĐỂ NHẸ TAY: `rongCam` dưới ~0.5 là
// cằm hẹp hơn khoảng cách hai mắt, ra hình côn trùng chứ không ra mặt thon.
const KIEU_MAT = [
  [message("preset.face.round"),   { rong: 50, cao: 54, cam: 56, yRong: -6,  tranVuong: 0.10, hamVuong: -0.05, rongTran: 1.06, rongCam: 1.10 }],
  [message("preset.face.oval"),            { rong: 46, cao: 56, cam: 60, yRong: -8,  tranVuong: 0.00, hamVuong: -0.20, rongTran: 1.00, rongCam: 0.82 }],
  [message("preset.face.square"), { rong: 51, cao: 52, cam: 52, yRong: -6,  tranVuong: 0.50, hamVuong: 0.85,  rongTran: 1.02, rongCam: 0.98 }],
  [message("preset.face.heart"),             { rong: 50, cao: 52, cam: 56, yRong: -10, tranVuong: 0.15, hamVuong: -0.35, rongTran: 1.08, rongCam: 0.68 }],
  [message("preset.face.vline"),    { rong: 48, cao: 54, cam: 60, yRong: -9,  tranVuong: 0.05, hamVuong: -0.40, rongTran: 1.02, rongCam: 0.55 }],
  [message("preset.face.plump"),             { rong: 54, cao: 50, cam: 52, yRong: -2,  tranVuong: 0.00, hamVuong: -0.10, rongTran: 1.08, rongCam: 1.18 }],
  [message("preset.face.long"),           { rong: 44, cao: 58, cam: 66, yRong: -6,  tranVuong: 0.00, hamVuong: -0.10, rongTran: 1.02, rongCam: 0.88 }],
  [message("preset.face.shortSquare"),           { rong: 52, cao: 48, cam: 48, yRong: -4,  tranVuong: 0.70, hamVuong: 0.90,  rongTran: 1.05, rongCam: 1.00 }],
];

/* ──────────────────────────────────────────────────── MẮT · MŨI · MIỆNG */
// `muiY` là ĐỘ LỆCH so với chỗ hình mũi tự đặt trong slot `mui()`, không phải
// toạ độ tuyệt đối: mỗi nhân vật đặt mũi một kiểu nên số tuyệt đối vô nghĩa.
const KIEU_NET = [
  [message("preset.feature.vet"),    { matX: 20, matY: 2,  matCo: 1,    muiY: 0,  muiCo: 1,    miengY: 30, miengRong: 1.45 }],
  [message("preset.feature.young"),       { matX: 21, matY: 4,  matCo: 1.12, muiY: 1,  muiCo: 0.9,  miengY: 32, miengRong: 1.5 }],
  [message("preset.feature.mature"), { matX: 20, matY: 0,  matCo: 0.82, muiY: -1, muiCo: 1.15, miengY: 29, miengRong: 1.35 }],
  [message("preset.feature.low"),    { matX: 20, matY: 8,  matCo: 0.95, muiY: 5,  muiCo: 1,    miengY: 36, miengRong: 1.4 }],
  [message("preset.feature.high"),       { matX: 20, matY: -5, matCo: 0.95, muiY: -5, muiCo: 1,    miengY: 22, miengRong: 1.4 }],
  [message("preset.feature.wide"),       { matX: 25, matY: 2,  matCo: 0.95, muiY: 0,  muiCo: 1,    miengY: 30, miengRong: 1.45 }],
  [message("preset.feature.close"),      { matX: 16, matY: 2,  matCo: 1,    muiY: 0,  muiCo: 1,    miengY: 30, miengRong: 1.45 }],
  [message("preset.feature.slim"),    { matX: 18, matY: 2,  matCo: 0.8,  muiY: 0,  muiCo: 0.95, miengY: 30, miengRong: 1.25 }],
];

/* ─────────────────────────────────────────────────────── ĐẦU ↔ THÂN */
// Bốn số này quyết định tỉ lệ chibi và chỗ đầu ngồi trên cổ. `dauLech` là thứ
// hay phải chỉnh nhất mà lại khó đoán nhất: KHÔNG có tham số nào tên là "cổ",
// nhìn ảnh thấy cổ dài hay cổ rụt thì thứ phải sửa là chỗ ĐẶT ĐẦU.
//
//   cằm nằm ở  (−62 + khuon.cam)·coDau + (−103 + dauLech),  cổ vẽ cứng ở −130…−96
//   → dauLech lớn = đầu xuống thấp = hở ít cổ
//
// Bảng mẫu ở đây đặt lên MỌI nhân vật cùng lúc, mà `dauLech` thì mỗi nhân vật
// một khác — cằm mỗi đầu ở một cao độ.
// Chỉnh riêng một nhân vật thì mở trang với `?nv=<khoá>`.
const KIEU_THAN = [
  [message("preset.feature.vet"),   { dauLech: 9,  coDau: 1.37, coThan: 0.94, coChan: 0.68 }],
  [message("preset.body.chibi"),       { dauLech: 9,  coDau: 1.45, coThan: 0.90, coChan: 0.68 }],
  [message("preset.body.moreChibi"),            { dauLech: 14, coDau: 1.62, coThan: 0.86, coChan: 0.56 }],
  [message("preset.body.lessChibi"),            { dauLech: 6,  coDau: 1.24, coThan: 0.95, coChan: 0.84 }],
  [message("preset.body.adult"),      { dauLech: 2,  coDau: 1.00, coThan: 1.00, coChan: 1.00 }],
  [message("preset.body.longNeck"),               { dauLech: -2, coDau: 1.45, coThan: 0.90, coChan: 0.68 }],
  [message("preset.body.shortNeck"),               { dauLech: 22, coDau: 1.45, coThan: 0.90, coChan: 0.68 }],
];

/* ──────────────────────────────────────────────────────────────── TAY */
// Tay đi qua transform (mỗi đốt co giãn quanh khớp đầu của nó) nên kéo là
// thấy, không phải dựng lại SVG. Gốc để tay dài tới háng — tỉ lệ người lớn
// lắp lên thân chibi; mẫu chibi (ảnh tham chiếu) tay ngắn ~0.7 và mập ~1.35,
// hai bàn tay gặp nhau trước BỤNG chứ không phải trước háng.
//
// Góc nghỉ tính để hai bàn tay CHẠM nhau với từng độ dài: vị trí bàn tay =
// vai + cánh·(sin bat, cos bat) + cẳng·(sin(bat+cang), cos(bat+cang)); tay
// ngắn hơn thì phải gập khuỷu sâu hơn (`cangNghi` âm hơn) mới chạm.
const KIEU_TAY = [
  [message("preset.arm.original"),  { daiCanhTay: 1.09, daiCangTay: 0.7,  dayTay: 0.68, coBanTay: 0.95, batNghi: 19, cangNghi: -97 }],
  [message("preset.arm.hip"),         { daiCanhTay: 1,    daiCangTay: 1,    dayTay: 1,    coBanTay: 1,    batNghi: 16, cangNghi: -64 }],
  [message("preset.arm.chibi"),    { daiCanhTay: 0.72, daiCangTay: 0.72, dayTay: 1.35, coBanTay: 1.1,  batNghi: 16, cangNghi: -80 }],
  [message("preset.arm.medium"),             { daiCanhTay: 0.85, daiCangTay: 0.85, dayTay: 1.15, coBanTay: 1.05, batNghi: 16, cangNghi: -72 }],
  [message("preset.arm.shortSlim"),          { daiCanhTay: 0.78, daiCangTay: 0.78, dayTay: 0.95, coBanTay: 0.95, batNghi: 14, cangNghi: -76 }],
  [message("preset.arm.longSlim"),            { daiCanhTay: 1.08, daiCangTay: 1.08, dayTay: 0.85, coBanTay: 0.95, batNghi: 16, cangNghi: -60 }],
  [message("preset.arm.hanging"),    { daiCanhTay: 0.72, daiCangTay: 0.72, dayTay: 1.35, coBanTay: 1.1,  batNghi: 8,  cangNghi: -6 }],
];

/* ───────────────────────────────────────────────────────────── TAY ÁO */
// Gốc bó sát cánh tay, gấu chỉ là ranh màu. Áo blouse trong ảnh mẫu: tay áo
// RỘNG, loe ra khỏi cánh tay, ngắn, gấu xéo và có viền đậm. `daiTayAo` 1 =
// gấu ngoài ở 24px dưới chốt vai; `xeoTayAo` là px gấu ngoài thấp hơn gấu
// trong; `rongTayAo` là bề rộng gấu so với vai; `vienGau` là px nét viền gấu.
const KIEU_TAY_AO = [
  [message("preset.sleeve.original"),           { daiTayAo: 1,    xeoTayAo: 6,  rongTayAo: 1,    vienGau: 0,   boGocTayAo: 0 }],
  [message("preset.sleeve.coat"),    { daiTayAo: 0.95, xeoTayAo: 8,  rongTayAo: 1.35, vienGau: 1.6, boGocTayAo: 6 }],
  [message("preset.sleeve.wide"),       { daiTayAo: 1,    xeoTayAo: 7,  rongTayAo: 1.3,  vienGau: 0,   boGocTayAo: 6 }],
  [message("preset.sleeve.cap"),       { daiTayAo: 0.7,  xeoTayAo: 10, rongTayAo: 1.5,  vienGau: 1.2, boGocTayAo: 7 }],
  [message("preset.sleeve.long"),                { daiTayAo: 1.35, xeoTayAo: 4,  rongTayAo: 0.95, vienGau: 0,   boGocTayAo: 0 }],
  [message("preset.sleeve.straight"),    { daiTayAo: 1,    xeoTayAo: 0,  rongTayAo: 1.15, vienGau: 2.2, boGocTayAo: 4 }],
];

/* ─────────────────────────────────────────────────────────────── CHÂN */
// `coChan` (hàng Đầu ↔ thân) co CẢ chân kể cả bàn chân — núm chibi tổng. Năm
// số này chỉnh từng phần và giữ cỡ bàn chân: đùi, ống, dày, cách hai chân,
// bàn chân. Chân ngắn đi thì cả người tự hạ xuống cho giày vẫn chạm nền.
const KIEU_CHAN = [
  [message("preset.leg.original"),       { daiDui: 1.4,  daiOng: 1.25, dayChan: 1,    cachChan: 14, coBanChan: 1 }],
  [message("preset.leg.short"),         { daiDui: 1,    daiOng: 1,    dayChan: 1,    cachChan: 14, coBanChan: 1 }],
  [message("preset.leg.chibi"),    { daiDui: 0.9,  daiOng: 0.9,  dayChan: 1.35, cachChan: 13, coBanChan: 1.15 }],
  [message("preset.leg.thick"),            { daiDui: 0.75, daiOng: 0.75, dayChan: 1.4,  cachChan: 13, coBanChan: 1.2 }],
  [message("preset.face.long"),           { daiDui: 1.15, daiOng: 1.15, dayChan: 0.85, cachChan: 15, coBanChan: 0.95 }],
  [message("preset.leg.wide"),       { daiDui: 1,    daiOng: 1,    dayChan: 1,    cachChan: 19, coBanChan: 1 }],
  [message("preset.leg.close"),        { daiDui: 1,    daiOng: 1,    dayChan: 1.1,  cachChan: 11, coBanChan: 1 }],
  [message("preset.leg.bigFeet"),  { daiDui: 0.9,  daiOng: 0.9,  dayChan: 1.25, cachChan: 13, coBanChan: 1.4 }],
];

export const NHOM = {
  mieng: {
    ten: message("param.mouth"), kieu: KIEU_MIENG,
    // Khẩu hình sống trong `rig.s` — cùng chỗ với động tác. Đặt tay mà không
    // dừng timeline thì mỗi frame nó ghi đè lại, kéo trượt xong miệng nhảy về.
    dungDongTac: true,
    muc: {
      mieng: { min: 0, max: 1, buoc: 0.01, ten: message("param.open") },
      cuoi:  { min: -1, max: 1, buoc: 0.01, ten: message("param.smile") },
      chum:  { min: 0, max: 1, buoc: 0.01, ten: message("param.pucker") },
    },
    dat: (r, k) => {
      Object.assign(r.s, k); r.apDung();
      return { mieng: r.s.mieng, cuoi: r.s.cuoi, chum: r.s.chum };
    },
  },
  may: {
    ten: message("group.brows"), kieu: KIEU_MAY,
    muc: {
      dai:  { min: 6,   max: 15,  buoc: 0.1,  ten: message("param.length") },
      day:  { min: 1,   max: 6,   buoc: 0.1,  ten: message("param.thickness") },
      cong: { min: -2,  max: 7,   buoc: 0.1,  ten: message("param.arch") },
      thon: { min: 0,   max: 1,   buoc: 0.01, ten: message("param.taper") },
      xech: { min: -18, max: 18,  buoc: 0.5,  ten: message("param.slant") },
      // `nghich`: thanh trượt vẽ ngược, kéo sang PHẢI là mày LÊN. Con số vẫn là
      // `mayY` thật (âm = lên) để chép thẳng vào định nghĩa nhân vật được — đổi
      // luôn dấu cho dễ kéo thì con số không còn dán vào đâu.
      mayY: { min: -36, max: -2, buoc: 0.5, ten: message("param.heightArrow"), nghich: true },
      mayX: { min: 10,  max: 32, buoc: 0.5, ten: message("param.spacingArrow") },
    },
    // Chọn KIỂU chỉ đổi hình dáng, giữ nguyên vị trí đang đặt — nếu không thì
    // mỗi lần thử một kiểu là mất công kéo lại hai thanh vị trí.
    khoaKieu: ['dai', 'day', 'cong', 'thon', 'xech'],
    dat: (r, k) => r.doiChanMay(k),
    chuanBi: (r) => { r.s.mayL = r.s.mayR = 0.6; r.apDung(); },   // nhướn sẵn cho thấy kiểu
  },
  mat: {
    ten: message("group.face"), kieu: KIEU_MAT,
    muc: {
      rong:      { min: 32,   max: 62,   buoc: 0.5,  ten: message("param.width") },
      cao:       { min: 36,   max: 72,   buoc: 0.5,  ten: message("param.height") },
      cam:       { min: 36,   max: 78,   buoc: 0.5,  ten: message("param.chin") },
      yRong:     { min: -22,  max: 10,   buoc: 0.5,  ten: message("param.cheekbone") },
      tranVuong: { min: -0.6, max: 1.2,  buoc: 0.02, ten: message("param.foreheadSquare") },
      hamVuong:  { min: -0.8, max: 1.2,  buoc: 0.02, ten: message("param.jawSquare") },
      rongTran:  { min: 0.6,  max: 1.2,  buoc: 0.01, ten: message("param.foreheadWidth") },
      rongCam:   { min: 0.35, max: 1.25, buoc: 0.01, ten: message("param.chinWidth") },
    },
    dat: (r, k) => r.doiKhuonMat(k),
    // Bề rộng mặt đổi thì `mayX` và `matX` được tính lại theo viền — hai hàng
    // kia phải hiện lại số, không thì chúng chỉ con số đã cũ.
    keoTheo: ['may', 'net'],
  },
  than: {
    ten: message("param.headBody"), kieu: KIEU_THAN,
    muc: {
      dauLech: { min: -12, max: 60,  buoc: 0.5,  ten: message("param.headHeight") },
      coDau:   { min: 0.8, max: 1.8, buoc: 0.01, ten: message("param.headSize") },
      coThan:  { min: 0.7, max: 1.3, buoc: 0.01, ten: message("param.bodySize") },
      coChan:  { min: 0.5, max: 1.3, buoc: 0.01, ten: message("param.legSize") },
    },
    dat: (r, k) => r.doiThan(k),
    ghiChu: message("hint.head"),
    // Đổi cỡ đầu hay chỗ đặt đầu thì khung "phóng vào mặt" tính từ trước đó
    // không còn đúng — trang phải tính lại, xem `khungMat`.
    tinhLaiKhung: true,
  },
  tay: {
    ten: message("group.arms"), kieu: KIEU_TAY,
    // Góc nghỉ sống trong `rig.s` như khẩu hình: không dừng timeline thì động
    // tác đang chạy ghi đè lại, kéo xong tay nhảy về.
    dungDongTac: true,
    muc: {
      daiCanhTay: { min: 0.5,  max: 1.4, buoc: 0.01, ten: message("param.upperArm") },
      daiCangTay: { min: 0.5,  max: 1.4, buoc: 0.01, ten: message("param.forearm") },
      dayTay:     { min: 0.6,  max: 1.8, buoc: 0.01, ten: message("param.widthArrow") },
      coBanTay:   { min: 0.6,  max: 1.6, buoc: 0.01, ten: message("param.handSize") },
      batNghi:    { min: -10,  max: 60,  buoc: 0.5,  ten: message("param.restUpperArm") },
      cangNghi:   { min: -110, max: 20,  buoc: 0.5,  ten: message("param.restForearm") },
    },
    dat: (r, k) => r.doiTay(k),
    ghiChu: message("hint.arms"),
  },
  tayAo: {
    ten: message("group.sleeves"), kieu: KIEU_TAY_AO,
    muc: {
      daiTayAo:  { min: 0.4, max: 2,   buoc: 0.01, ten: message("param.lengthArrow") },
      xeoTayAo:  { min: -6,  max: 16,  buoc: 0.5,  ten: message("param.hemSlant") },
      rongTayAo: { min: 0.8, max: 1.8, buoc: 0.01, ten: message("param.hemWidth") },
      vienGau:   { min: 0,   max: 4,   buoc: 0.1,  ten: message("param.hemTrim") },
      boGocTayAo:{ min: 0,   max: 10,  buoc: 0.5,  ten: message("param.innerRadius") },
    },
    dat: (r, k) => r.doiTayAo(k),
    ghiChu: message("hint.sleevesStart")
          + message("hint.sleevesMiddle")
          + message("hint.sleevesEnd"),
  },
  chan: {
    ten: message("group.legs"), kieu: KIEU_CHAN,
    muc: {
      daiDui:    { min: 0.5, max: 1.4, buoc: 0.01, ten: message("param.thigh") },
      daiOng:    { min: 0.5, max: 1.4, buoc: 0.01, ten: message("param.shin") },
      dayChan:   { min: 0.6, max: 1.8, buoc: 0.01, ten: message("param.widthArrow") },
      cachChan:  { min: 6,   max: 26,  buoc: 0.5,  ten: message("param.spacingArrow") },
      coBanChan: { min: 0.6, max: 1.8, buoc: 0.01, ten: message("param.footSize") },
    },
    dat: (r, k) => r.doiChan(k),
    ghiChu: message("hint.legs"),
    tinhLaiKhung: true,       // chân ngắn đi thì cả người hạ xuống, khung mặt dời theo
  },
  dang: {
    ten: message("group.posture"),
    kieu: [
      [message("preset.posture.straight"), { stoop: 0 }],
      [message("preset.posture.slight"),   { stoop: 0.5 }],
      [message("preset.posture.full"),       { stoop: 1 }],
      [message("preset.skirt.short"),   { skirtLength: 0.6, skirtFlare: 5 }],
      [message("preset.skirt.knee"), { skirtLength: 1, skirtFlare: 4 }],
      [message("preset.skirt.long"),    { skirtLength: 1.5, skirtFlare: 6 }],
    ],
    muc: {
      stoop:       { min: 0,   max: 1,  buoc: 0.01, ten: message("param.stoop") },
      skirtLength: { min: 0.2, max: 2,  buoc: 0.01, ten: message("param.skirtLength") },
      skirtFlare:  { min: 0,   max: 30, buoc: 0.5,  ten: message("param.skirtFlare") },
    },
    dat: (r, k) => r.doiDang(k),
    ghiChu: message("hint.posture"),
  },
  net: {
    ten: message("param.features"), kieu: KIEU_NET,
    muc: {
      matX:      { min: 10,  max: 30,  buoc: 0.5,  ten: message("param.eyeSpacing") },
      matY:      { min: -14, max: 18,  buoc: 0.5,  ten: message("param.eyeHeight") },
      matCo:     { min: 0.6, max: 1.4, buoc: 0.01, ten: message("param.eyeSize") },
      muiY:      { min: -14, max: 14,  buoc: 0.5,  ten: message("param.noseHeight") },
      muiCo:     { min: 0.5, max: 1.8, buoc: 0.02, ten: message("param.noseSize") },
      miengY:    { min: 12,  max: 48,  buoc: 0.5,  ten: message("param.mouthHeight") },
      miengRong: { min: 0.7, max: 2,   buoc: 0.02, ten: message("param.mouthWidth") },
    },
    dat: (r, k) => r.doiNetMat(k),
  },
};

/**
 * viewBox cắt sát khuôn mặt của MỘT rig cụ thể.
 *
 * Phải tính chứ không hằng số hoá được: tâm đầu phụ thuộc `coDau`, `dauLech`,
 * `coThan`, `coChan` — bốn thứ mỗi nhân vật một khác. Khung cứng hợp với bác
 * sĩ thú y sẽ lệch 7px với `surgeon`, đủ để cắt mất cằm.
 *
 * Chuỗi transform trong `apDung`, đi từ trong ra:
 *   đầu:  translate(0 −62)·scale(coDau)  rồi  translate(0, −103 + dauLech)
 *   thân: translate(200 262)·scale(coThan)
 *   gốc:  translate(0, DOI_Y + doiChan),  doiChan = rig.hangChan() — bàn chân luôn chạm nền 428
 */
export function khungMat(rig, nua = 68) {
  const nv = rig.nv;
  const doiChan = rig.hangChan();     // gồm cả coChan lẫn tỉ lệ từng đốt chân
  const cy = 262 + (nv.coDau * -62 + (-103 + nv.dauLech)) * nv.coThan + 30 + doiChan;
  // Hạ tâm khung xuống 5px: đầu chibi có tóc cao, canh đúng tâm hình học thì
  // xén mất búi ở trên mà dưới cằm lại thừa một khoảng trống.
  return `${200 - nua} ${cy - nua + 5} ${nua * 2} ${nua * 2}`;
}
