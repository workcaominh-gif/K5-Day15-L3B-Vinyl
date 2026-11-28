# Hướng dẫn chạy buổi dùng thử (≥ 5 học viên, 5 nhịp, A/B)

> Mục đích kép: (1) đo chỉ số học của chuẩn "đạt" (`spec.md` §7: ≥ 30% lời xen được đáp, ≥ 70% đúng câu kiểm tra, ≥ 5 học viên) và (2) lấy bonus người dùng thử (`validation/log.md`, rubric Bonus: ≥ 2 người ngoài nhóm, đủ 5 cột, rút ra ≥ 1 thay đổi hoặc giữ nguyên có lý do).
> Bộ kit này **chưa có kết quả nào**. Không điền số, vai, trích dẫn nếu chưa có người thật nói / làm.
> Người dùng thử không thay được bằng chứng pain ở `evidence/`.

## 0. Chuẩn bị (10 phút, một người)

1. Mở https://vinyl-preclass-ban-thu.vercel.app trên máy dùng cho buổi thử, nhập mật khẩu (hỏi đội trưởng; **không** viết mật khẩu vào phiếu hay `validation/log.md`).
2. Bấm **Kết quả buổi thử** (nút đỏ trên thanh "BẢN THỬ") **trước khi bắt đầu**, chụp / chép số **Học viên** (= số phiên) của dòng A · Mới và B · Cũ làm **mốc đầu**. Lý do: mọi phiên đã chạy trên bản Vercel, kể cả lần chạy thử và demo của nhóm, được gộp vào cùng bảng (`api/results.js` đếm mọi phiên trong Vercel Blob). Số buổi thử = số sau buổi thử **trừ** mốc đầu.
3. In `phieu-quan-sat.md` mỗi học viên một tờ (ít nhất 6 tờ), và `the-viec-giao.md` (4 thẻ, cắt rời hoặc đọc thẳng).
4. Chia người trong nhóm: **người dẫn** (nói theo 5 nhịp, giao việc) và **người ghi** (im lặng, ghi phiếu). Một người không làm cả hai vai cùng lúc.
5. Chọn người thử: học viên **ngoài nhóm**, đúng người dùng của lát cắt (track A: cả khoá là người dùng). Không chọn bạn đã xem demo hay biết tính năng. Ghi **vai** (ví dụ "học viên L3, hay học pre-class buổi tối"), **không ghi tên**.

## 1. Chia A / B

- Cùng một bài (Ngày 6) nên **mỗi học viên chỉ dùng một chế độ**, không thử cả hai (học lần hai sẽ biết đáp án, làm lệch % đúng câu kiểm tra).
- Xen kẽ theo thứ tự đến: người 1 → **A · Mới**, người 2 → **B · Cũ**, người 3 → A, người 4 → B, … Ghi chế độ lên phiếu trước khi bắt đầu.
- Cỡ mẫu: bảng "Kết quả buổi thử" chỉ tô xanh khi **mỗi chế độ ≥ 5 phiên** (`ui/src/components/Modals.tsx`). Tối thiểu để kiểm chuẩn của hệ thống mới: **5 học viên ở A · Mới**; muốn so sánh với B đàng hoàng cần thêm ~5 ở B (≈ 10 người × 10 phút ≈ 100 phút). Ít hơn thì ghi "chưa đủ mẫu", không tuyên bố đạt hay không đạt.
- Đừng nói "A là bản mới của tụi mình" khi giao việc; nói "đây là một lớp học thử".

## 2. Mỗi học viên: 5 nhịp, ~10 phút (guide 4.3)

| Nhịp | Thời lượng | Người dẫn nói / làm | Người ghi ghi gì |
|---|---|---|---|
| 1. Làm quen | ~1' | Đọc lời đồng ý (mục 4). Nói: "Tụi mình đánh giá sản phẩm, không đánh giá bạn. Cứ nói to suy nghĩ." | Giờ bắt đầu, mã người thử (N1, N2, …), vai, chế độ A / B |
| 2. Bối cảnh | ~1' | Hỏi: "Kể lần gần nhất bạn tự học một bài video / pre-class một mình, bạn đã làm gì?" | 1–2 dòng: có rời tab / làm việc khác không, vì sao (trích nguyên văn nếu có) |
| 3. Giao việc | ~1' | Đưa **một** thẻ trong `the-viec-giao.md`. Đọc nguyên văn thẻ, **không chỉ nút**. Người thử **tự cầm chuột**. Trước đó bấm **Học viên mới** + **Phiên mới** và **tắt "Hiện bộ điều phối"** | Thẻ số mấy |
| 4. Quan sát | ~5' | **Im lặng.** Chỉ được nói khi kẹt: "Bạn sẽ làm gì tiếp?" hoặc "Bạn nghĩ nó nên chạy thế nào?". Không giải thích, không hỏi "bạn có thích không" | Làm gì đầu tiên · chỗ do dự (> 5 s không thao tác) · chỗ hiểu sai · có trả lời bạn học không · có rời tab không. Chép lời nói to **nguyên văn** |
| 5. Hỏi sau | ~2' | (a) Điều gì khó hiểu nhất? (b) Kết quả / lời bạn học nói, bạn có tin không, vì sao? (c) Có dùng thật không? (d) **"Nếu mai không được dùng nữa, bạn thấy: rất tiếc / hơi tiếc / không sao?"** | Câu trả lời nguyên văn, và đánh dấu (d) |

Ghi chú:
- Bài Ngày 6 có 5 đoạn + mở bài, mỗi đoạn một câu kiểm tra; ~10 phút có thể chưa xong cả bài. Hết giờ thì **dừng và ghi đã tới đoạn mấy**; không đẩy học viên. Chỉ số "đúng câu kiểm tra" chỉ tính các câu đã trả lời.
- Hành vi quan sát được **nặng hơn lời nói**. "Mình sẽ dùng" là bằng chứng yếu nhất. **Toàn lời khen = phiên chưa đạt**, lần sau giao việc khó hơn (dùng thẻ 3 hoặc 4).
- **Dừng phiên ngay** nếu bạn học nói một điều sai kiến thức khiến học viên tin theo, hoặc lộ đáp án (luật dừng, `spec.md` §9 HITL): ghi lại nguyên văn và mức nghiêm trọng **cao**, chụp màn hình khung Trao đổi (không có tên).
- Giữa hai học viên: bấm **Học viên mới** (xoá lịch sử trong trình duyệt; nếu không, bộ điều phối "nhớ" ý người trước hay sai và đổi ngưỡng im lặng 45 → 30 s, sai lệch kết quả).

## 3. Sau buổi thử: đọc kết quả và chép vào đâu

1. Bấm **Kết quả buổi thử** (thanh "BẢN THỬ", hoặc ở màn hình cuối bài). Đợi bảng tải xong (~0,5 s).
2. Với mỗi chế độ ghi: số phiên, "lời xen được đáp" (x/y = %), "đúng câu kiểm tra lần đầu" (x/y = %), "hỏi vì sao → giải thích được", "rời tab". **Trừ mốc đầu** ở bước 0.2. Cẩn thận: bảng đếm **phiên**, không phải **học viên**; nếu một người học hai phiên thì tính một lần, và phiên bỏ dở vẫn được đếm.
3. So với chuẩn (`spec.md` §7): ≥ 30% lời xen được đáp (mốc cũ 1,1%) · ≥ 70% đúng câu kiểm tra lần đầu (mốc 56%) · ≥ 5 học viên.
4. Áp **luật dừng pilot** (`spec.md` §9; người chịu trách nhiệm: Đội trưởng): A < 5% lời xen được đáp trong 2 buổi liên tiếp · bất kỳ lời xen lộ đáp án · % đúng câu kiểm tra ở A thấp hơn B ≥ 10 điểm trong 2 buổi · vượt ngân sách ngày. Một buổi thử đầu tiên mới là buổi 1, nên chưa kích hoạt được luật "2 buổi".
5. Cỡ mẫu nhỏ (~25 câu / chế độ): khoảng tin cậy cỡ ±18 điểm cho % đúng câu kiểm tra → ghi là **tín hiệu, không phải kết luận** (`validation/log.md` mục "Cỡ mẫu").

### Chép vào `validation/log.md`

- **Bảng chính:** mỗi học viên **một dòng**, 5 cột đúng tên: `Người thử (vai) | Việc giao (theo kết quả, không theo nút) | Quan sát (làm gì đầu tiên, chỗ do dự, chỗ hiểu sai) | Trích nguyên văn | Mức nghiêm trọng (cao / vừa / thấp)`. Lấy từ phiếu quan sát. Không ghi tên, chỉ ghi vai và mã (N1…).
- **Dòng "Câu hỏi sau":** điền `rất tiếc __ / hơi tiếc __ / không sao __` bằng số thật đếm từ các phiếu.
- **Bảng "Kết quả buổi thử":** chép (hoặc dán ảnh) số A · Mới và B · Cũ sau khi trừ mốc, ghi giờ và số phiên.
- **4 dòng Tổng hợp:** chủ đề lặp nhiều nhất · sửa gì trước demo · giữ gì và vì sao · để dành sau.

### Quy tắc "rút ra ≥ 1 thay đổi" (rubric Bonus)

- Nếu có **≥ 1 thay đổi** rút từ buổi thử: sửa xong thì thêm **một dòng vào bảng "Sau CP4" ở `spec.md` §10** (giờ · đổi gì · vì sao, trỏ về phiếu / người thử N?). Không sửa chuẩn "đạt", câu thử, số bằng chứng, kết quả các lượt đã chạy (`spec.md` §10 tiêu đề phần "Sau CP4").
- Nếu quyết định **giữ nguyên**: ghi ở dòng "Giữ gì và vì sao" trong `validation/log.md` kèm lý do cụ thể (dẫn quan sát, không dẫn lời khen).
- Một dòng thay đổi không cần có số; nhưng phải trỏ về một quan sát có thật.

## 4. Đồng ý và không ghi tên (đọc cho từng người)

> "Bạn thử một bản lớp học AI của nhóm tụi mình, khoảng 10 phút. Tụi mình đánh giá sản phẩm, không đánh giá bạn, và bạn dừng lúc nào cũng được. Trang ghi lại các sự kiện học (ví dụ bạn có trả lời bạn học không, bạn rời tab, câu kiểm tra đúng hay sai), **không ghi tên bạn**; bản trên mạng không lưu nội dung tin nhắn bạn gõ, chỉ lưu độ dài. Người ghi chép sẽ viết ghi chú bằng mã (N1, N2…), không ghi tên bạn. Tụi mình không quay hình, không ghi âm. Bạn đồng ý thử chứ?"

- Chỉ tiếp tục khi người thử nói đồng ý; ghi ✓ vào ô "Đã đồng ý bằng miệng" trên phiếu.
- Không hỏi / không ghi tên, lớp, mã học viên, email của người thử vào phiếu và `validation/log.md`. Nếu đã lỡ ghi, gạch bỏ và xoá trước khi commit.
- Không dán ảnh màn hình có tên tài khoản hay mật khẩu vào repo.
- Phiếu giấy sau khi chép xong thì huỷ / không commit ảnh phiếu.

## 5. Danh sách nhanh trước khi bắt đầu mỗi người

- [ ] Đã **Học viên mới** + **Phiên mới**, đúng chế độ A / B theo thứ tự xen kẽ.
- [ ] **Hiện bộ điều phối** đã tắt.
- [ ] Người thử không thấy phiếu và không thấy khung "Hướng dẫn" của trang.
- [ ] Đã đọc lời đồng ý, người thử nói đồng ý.
- [ ] Người ghi đã có đồng hồ và tờ phiếu.
