# Original Vietnamese shorthand reference

Historical help from `tools/script.py` at 26c3c6f90f358054cb1c90b692739617bcbb5997. The parser grammar is unchanged. The English JSON format is documented in `references/hyperframes.md`.

````text
KỊCH BẢN BẰNG CHỮ THƯỜNG → tệp cảnh (scene.json) → composition HyperFrames.

    python3 tools/script.py kich-ban.txt              → kich-ban.scene.json, rồi dựng bằng tools/scene.py
    python3 tools/script.py kich-ban.txt --no-build   → chỉ viết kich-ban.scene.json (sửa tay tiếp được)

Một tệp kịch bản:

    bối cảnh: phòng khám · máy: tự động · khung: dọc
    mở đầu: Đặt lịch khám trong 30 giây | Nhắc lịch tái khám tự động
    kết thúc: VetGo | Phòng khám thú y trong túi bạn | Tải app VetGo ngay
    logo: logo.png
    bác sĩ (vet) · bé trai (boy) · chó (corgi, trên bàn) · mèo (calico)

    chó: [sợ]
    bác sĩ: Đừng sợ, cô khám nhẹ thôi mà!
    bác sĩ → chó: cho thuốc
    bác sĩ (vui): Giỏi lắm!
    bé trai (lo lắng): Dạ... hôm qua bé ăn vụng sô-cô-la ạ.
    chó: [hối lỗi, vẫy đuôi]
    cùng lúc: bác sĩ: [gật đầu] | chó: [vẫy đuôi]

  Dòng đầu (khoá: giá trị, nối nhau bằng " · "):
    bối cảnh   phòng khám · lễ tân · nhà thuốc · công viên · đường phố · phòng khách
    ánh sáng   ngày (mặc định) · chiều (chạng vạng, nắng xiên, bóng dài) · tối (đèn là nguồn sáng)
               · "chiều → tối" (trời tối dần từ giữa cảnh, đèn tự bật)
    máy        tự động (mặc định: máy tự chọn mọi góc) · cố định (một góc toàn cảnh)
    khung      ngang (1920×1080, mặc định) · dọc (1080×1920: TikTok, Reels, Shorts)
    mở đầu / kết thúc   tiêu đề | dòng phụ | nút (thẻ đầu / cuối phim) · logo  tệp ảnh · nhạc  tệp nhạc nền
  Dòng nhân vật: tên (mã, tuỳ chọn, …) nối bằng " · ". Mã: vet, boy, granny… hoặc loài thú dog, cat, corgi, calico,
    rabbit… Tuỳ chọn: "trên bàn" / "trên ghế" / "trên quầy" (đứng / ngồi trên hộp của bối cảnh), "ngồi" (người ngồi
    trên ghế), "đeo loa", "băng chân", "trong chậu" (thú đứng trong chậu tắm), "giọng maichi" (tự tạo giọng đọc bằng voice-tts).
  Dòng kịch bản:
    tên: lời thoại                     tên (tâm trạng): lời thoại
    tên: [hành động, hành động]        thú: [sợ] — một cảm xúc; [sợ, run] — giữ nét mặt sợ trong lúc run
    tên: [bật đèn] / [tắt đèn]         bật / tắt cây đèn của bối cảnh (phòng khách, công viên…)
    tên: [mất điện] / [có điện]        mọi đèn và màn hình tắt phụt / bật lại
    tên: [trời tối dần] / [hoàng hôn] / [trời sáng]   trời chuyển giờ trong 6 giây
    tên: [giơ bảng: Giảm 20%]          người giơ tấm bảng chữ trước ngực (1–3 dòng ngắn, ngắt bằng |; chữ có dấu phẩy thì đặt trong "…")
    tên: [to cỡ này] [nhỏ cỡ này] [ra dấu kích thước]   hai bàn tay ra dấu kích thước · [selfie] [chụp ảnh tự sướng] [chụp hình] (tự có điện
                                       thoại) · [ngáp] [vươn vai] (người: ngáp + vươn hai tay qua đầu; thú vẫn ngáp / vươn vai kiểu thú)
    tên → tên khác: selfie             chụp ảnh tự sướng CÙNG người / con vật kia (họ nghiêng vào khung hình, bước lại gần)
    tên → tên khác: hành động          cho thuốc, cho bánh, vuốt ve, khám, bế, chải lông, tiêm, nghe tim, bắt tay, chỉ vào, rọi đèn (đèn pin),
                                       cân (tự có cái cân cạnh người cân), đo nhiệt độ, cho uống thuốc (giữ đầu, đưa viên thuốc vào mõm)
                                       băng chân, đeo loa (băng / loa còn lại trên con vật)
                                       cắt móng, nhỏ mắt, vệ sinh tai / lau tai, quét chip (hay "quét chip 900 123 456 789": mã hiện trên thẻ)
                                       giữ (giữ con vật cho người khác: "cùng lúc: y tá → chó: giữ | bác sĩ → chó: tiêm")
                                       tắm (con vật tự đứng trong chậu tắm: xối nước, xoa bọt, xả, rũ nước), đánh răng, lau khô (khăn tắm, lông bông)
                                       sấy lông / sấy khô (vòi máy sấy, lông khô bông), tỉa lông / cắt tỉa (kéo, túm lông rụng), cạo lông / tông đơ (tông-đơ)
                                       sờ bụng / sờ nắn / khám bụng, sờ sườn (hai tay ấn nhẹ), siêu âm (con vật nằm nghiêng, gel, đầu dò, ảnh siêu âm;
                                       liếc xe đẩy siêu âm của bối cảnh nếu có — con vật phải ở trên bàn)
    tên: [soi kính hiển vi] [xem kính hiển vi]   cúi vào kính hiển vi của bối cảnh (bước tới cạnh nó), vặn núm, gật · thú: [nằm phơi bụng] (nằm nghiêng)
                                       quét mã / quét mã vạch (thu ngân nhận món hàng khách đưa rồi quét: tia đỏ, bíp, giá) · combo: tính tiền món hàng
    tên: [lấy hàng] [lấy túi hạt trên kệ cao] [lấy lon pate kệ dưới] [lấy bánh thưởng]   lấy một món hàng trên kệ (kiễng chân / với / ngồi xổm), xoay đọc nhãn, cầm
                                       · [quét mã vạch] quét món hàng đang cầm (máy quét cầm tay, tia đỏ, bíp, giá)
    tên: [chạy] [nhảy lên] [nhảy cẫng] [nhảy] [nhảy múa] [quẩy]   chạy tại chỗ, nhảy mừng (hai chân rời sàn), nhảy múa theo nhịp (người;
                                       "[nhảy]" của thú vẫn là nhảy chồm) · tên → tên khác: chạy tới (chạy lại đứng cạnh người / con vật ấy)
    tên → con vật: dắt đi dạo           dắt chó (hay mèo đeo yếm) đi dạo — tự móc dây, chó kiệu trước, đánh hơi, ngoái lại; "dắt chó đi dạo",
                                       "dắt đi", "dắt đi dạo sang trái", "dắt đi dạo 200" (quãng, đơn vị khung); dây vẫn móc ("tháo dây" sau)
    tên → con vật: đặt bát / cho ăn / cho uống nước   đặt bát xuống trước mõm, đổ hạt (hay nước — "cho uống", "đặt bát nước"), lùi lại; con vật
                                       tự tới ăn / uống, bát ở lại dưới sàn ("bé → chó: nhặt bát" nhặt nó lên)
    tên → con vật: cho vào lồng / bỏ vào lồng   cho vào lồng vận chuyển (tự đặt một cái lồng cạnh người ấy): mở cửa lưới, đặt vào, đóng; "cho vào lồng
                                       rồi xách" — xách lồng lên luôn · thả ra khỏi lồng / cho ra khỏi lồng — mở cửa, con vật tự bước ra (đang xách thì đặt
                                       lồng xuống trước) · tên: [xách lồng] [đặt lồng xuống]
    tên: [rửa tay] [đeo găng] [tháo găng]   rửa tay (bọt xà phòng, vẩy khô), đeo / tháo găng tay y tế (găng còn đeo tới khi tháo)
    tên: [đọc bệnh án]                 cầm bìa hồ sơ (tự giao), đọc, lật trang, ngẩng lên gật
    tên: [chỉ phim]                    quay sang đèn đọc phim X-quang (tự đặt cạnh người ấy), chỉ vào chỗ rạn, quay lại
                                       con vật → người: liếm (tay; người bế nó thì liếm mặt), nấp (chạy nấp sau người ấy)
    con vật: [lăn ngửa] [đuổi đuôi] [nhào] [gặm cà rốt]   chó / mèo lăn ngửa, chó đuổi đuôi, mèo nhào, thỏ gặm cà rốt
    COMBO (cả một chuỗi):              bác sĩ → chó: khám tổng quát · bác sĩ → chó: tiêm phòng (cân, tiêm, cho bánh) · bé → chó: chơi ném bóng · bé: [quẩy mừng]
                                       bác sĩ → chó → bé trai: trả thú (bế, trao cho chủ, dặn ba điều, vẫy chào)
                                       lễ tân: [chào khách] · bé trai: [tin vui] / [tin buồn] / [sốt ruột]
    cùng lúc: tên: … | tên: …          các lượt diễn cùng một lúc
    LỒNG TIẾNG (lời dẫn đè lên hình):  máy quay vào ĐỘNG TÁC, không cắt sang người nói
      mẹ (lồng tiếng) → mèo: [chui hộp] | Mèo nhà mình thích chui hộp lắm.     người (hay người dẫn) nói câu sau dấu "|", con vật làm động tác
      cùng lúc (quay mèo): mẹ: Mèo nhà mình … | mèo: [chui hộp]                 dạng đầy đủ — "quay …" chọn ai vào khung; thêm cận / trung / toàn
                                                                                  (cùng lúc (quay mèo, cận): …). Không ghi "(quay …)" mà trong nhóm có người dẫn
                                                                                  không hiện hình thì máy tự vào những ai đang diễn (không nói).
      Cỡ cảnh tự chọn: một con thú → cận (một mình, scene.py chọn độ choán khung theo động tác: 0,62–0,95); thú + người, hay nhiều thú → trung.
    NGƯỜI DẪN KHÔNG HIỆN HÌNH (chỉ có giọng + phụ đề, không có thân trên màn hình, máy không bao giờ quay vào):
      khai ở dòng nhân vật với mã "lồng tiếng" (hay "không hiện"):   lời dẫn (lồng tiếng, giọng baotrang) · mèo (calico) · chó (corgi)
      rồi:  lời dẫn: Chào mừng các bạn tới nhà bé Mốc.       (lượt riêng: máy giữ góc đang có)
            cùng lúc (quay mèo): lời dẫn: Mèo thích chui hộp. | mèo: [chui hộp]       hay      lời dẫn (lồng tiếng) → mèo: [chui hộp] | Mèo thích chui hộp.
      Người dẫn chỉ nói (không [hành động], không tâm trạng); "giọng …" nếu muốn có tiếng đọc (voice-tts), không thì phụ đề ước lượng giờ.
    thông báo: Tiêu đề | nội dung      thẻ thông báo của ứng dụng trượt vào khung ở lượt kế tiếp
    tên: [xem điện thoại]              cúi đọc điện thoại cầm trước ngực (lưng máy quay ra ngoài) — cũng "đọc điện thoại", "đọc tin nhắn"
    tên: [mở tin nhắn: Người gửi | tin 1 | tin 2 | nút: Xác nhận | trả lời: Dạ em cảm ơn]   GÓC NHÌN CẦM ĐIỆN THOẠI suốt lượt (bối cảnh 3D):
                                       bàn tay của chính người ấy cầm máy, thông báo trượt vào, chạm mở, khung chat; rồi cắt về (tự có điện thoại)
  Dòng bắt đầu bằng # là ghi chú. Hành động / tâm trạng viết tiếng Việt hay tên gốc (wave, happy…) đều được.

  "mở đầu: hook | Tiêu đề | dòng phụ" — chữ lớn bật lên trên cảnh đầu đang diễn, thay cho thẻ tĩnh (video ngắn).

  PHIM NHIỀU CẢNH: mỗi dòng "=== tên · bối cảnh: … · ánh sáng: … · máy: …" mở một cảnh. Phần trước dòng === đầu tiên
  là phần chung: khung, nhạc (nhạc nền cả phim), mở đầu (cảnh đầu), kết thúc (cảnh cuối), logo, dàn nhân vật (mỗi cảnh
  chỉ giữ ai có mặt; một dòng nhân vật trong cảnh thêm / đổi người cho cảnh ấy). Viết kich-ban-1.scene.json,
  kich-ban-2.scene.json…, kich-ban.film.json rồi dựng cả phim (tools/film.py → kich-ban.mp4, .srt, .jpg).

````
