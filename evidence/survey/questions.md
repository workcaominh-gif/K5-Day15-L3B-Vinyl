# Khảo sát — bộ câu hỏi Google Form

> Soạn: **Vũ Văn Trường** (nhóm Vinyl, L3B, 27/11/2026) · theo mẫu `TEMPLATE.md`.
> Lát cắt đang xác thực: *AI quyết định có cho bạn học AI lên tiếng không, bạn nào, kiểu gì — theo từng học viên* (`spec.md` §4).
> Kiểm lại 2 số từ data (`evidence/data-mining.md`): **89/8.000 lượt xen (1,1%) được đáp** · **415/422 học viên rời tab giữa video**.
> Ngưỡng: **≥20 người ngoài nhóm**, đúng người dùng (học viên L3 tự học pre-class).

## Thông tin gửi (điền khi mở form)

- Link form: https://docs.google.com/forms/d/e/1FAIpQLSc_wOxR31VIquwCMhy3py6xktZBihc0d0sg8ua9gWnWQ6bT8Q/viewform (tạo bằng `create_form.gs`)
- Kênh đã gửi: nhóm chat L3A, nhóm chat L3B
- Giờ mở: ____ · Giờ chốt: ____ (trước CP3 10:00 Thứ Bảy 28/11)
- Số phản hồi: 3 (bản xuất 28/11 09:28) · Số phản hồi hợp lệ (câu 1 = học viên L3A/L3B, không phải thành viên nhóm): 3 *(cả 3 là L3B; chưa xác nhận không có thành viên Vinyl)*

## Mô tả đầu form (chép nguyên văn)

*"Nhóm Vinyl (L3B) đang tìm hiểu cách mọi người học bài pre-class. Form mất khoảng 2 phút, hỏi về **lần gần nhất** bạn học một bài pre-class. Form không thu tên, email hay mã học viên."*

## Câu hỏi

Câu 7–8 chỉ hiện khi câu 6 = "Có" (Google Form: bấm ⋮ ở câu 6 → *Đi tới mục dựa trên câu trả lời*).

| # | Câu hỏi (chép nguyên văn) | Kiểu trả lời | Bắt buộc | Dùng để kiểm |
|---|---|---|---|---|
| 1 | Bạn là: | Chọn một: Học viên L3A · Học viên L3B · Lab coach / TA · Giảng viên · Khác | Có | Lọc đúng người dùng |
| 2 | Lần gần nhất bạn mở một video pre-class là khi nào? | Chọn một: Hôm nay · Tuần này · Tuần trước · Lâu hơn · Chưa bao giờ | Có | Hành vi có thật, gần đây |
| 3 | Trong 1 tuần qua, bạn mở video pre-class mấy lần? | Số (trả lời ngắn, chỉ nhận số) | Có | Tần suất → `cost/personas.yaml` |
| 4 | Lần gần nhất đó, bạn xem tới đâu? | Chọn một: Hết video · Hơn một nửa · Dưới một nửa · Chỉ mở vài phút rồi tắt | Có | Bỏ dở (data: 26% lượt mở xem tới cuối) |
| 5 | Lần đó, có lúc nào bạn chuyển sang tab / việc khác không? Nếu có, bạn làm gì? | Chọn nhiều: Không chuyển · Tra tài liệu · Ghi chép · Hỏi ChatGPT / AI khác · Đọc tin nhắn / mạng xã hội · Việc khác ngoài học · Khác: ___ | Có | Rời tab = mất tập trung hay đang học? (data: 415/422) |
| 6 | Lần đó, có lời của các bạn học AI hiện lên trong lúc bạn xem không? | Chọn một: Có · Không · Không nhớ | Có | Đã gặp lời xen (data: 276/436) |
| 7 | Lần đó bạn có đáp lại lời bạn học AI không? | Chọn một: Có, gõ trả lời · Có, bấm chọn / bấm nút · Không đáp · Không nhớ | Có (nếu hiện) | Pain chính: 1,1% lời xen được đáp |
| 8 | Nếu không đáp, lý do là gì? | Chọn nhiều: Không kịp thấy · Đang gõ hoặc đọc đoạn quan trọng · Nội dung không liên quan chỗ mình đang học · Không biết đáp gì · Không thấy cần đáp · Có đáp · Khác: ___ | Không | Vì sao không đáp — xen chung cả lớp hay sai thời điểm |
| 9 | Điều gì khiến bạn dừng lại, hoặc tiếp tục xem, trong lần gần nhất đó? | Đoạn văn | Không | Trích nguyên văn cho `evidence/summary.md` |
| 10 | (Tuỳ chọn) Bạn có sẵn lòng cho nhóm hỏi thêm 10 phút không? | Chọn một: Có — để lại cách liên hệ: ___ · Không | Không | Tìm thêm người phỏng vấn |

**Ghi chú khi soạn:**
- Câu 2–9 chỉ hỏi về **lần gần nhất đã xảy ra**, không hỏi "có thích không" hay "nếu có… thì sao".
- Câu 8 có đáp án "Có đáp" và "Khác" để người điền không bị ép chọn một lý do có sẵn.
- Không có câu nào giới thiệu sản phẩm hay ý tưởng của nhóm.

## Lưu kết quả

- Xuất Google Sheet → CSV, **xoá cột Dấu thời gian chi tiết nếu cần và toàn bộ cột cách liên hệ ở câu 10** → lưu `evidence/survey/results.csv`. Bản gốc còn thông tin liên hệ **không** commit (`.gitignore` đã chặn).
- Chỉ tính phản hồi có câu 1 = Học viên L3A / L3B và không phải 4 thành viên nhóm.
- Số chính cần chép vào `evidence/summary.md`:
  - Câu 4: x/n xem hết video.
  - Câu 5: x/n có chuyển tab · trong đó x người chuyển tab để tra tài liệu / ghi chép / hỏi AI khác (tức vẫn đang học).
  - Câu 6–7: x/n thấy lời xen · trong đó x đáp lại.
  - Câu 8: lý do không đáp, đếm từng lựa chọn.
  - Câu 9: ≥3 câu trả lời nguyên văn.
- Dưới 10 người hợp lệ thì chỉ ghi x/n, không ghi %.
