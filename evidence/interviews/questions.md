# Bộ câu hỏi phỏng vấn — dùng chung cho P1 / P2 / P3

> Soạn: **Vũ Văn Trường** (nhóm Vinyl, L3B, 27/11/2026, 19:00 GMT+7) · Người hẹn và hỏi: **Nguyễn Khắc Bào** (theo `TEAMS.md`; canvas ghi "Bảo").
> Lát cắt đang xác thực: *AI quyết định có cho bạn học AI lên tiếng không, bạn nào, kiểu gì — theo từng học viên* (`spec.md` §4, `canvas.md` dòng 5).
> Mục tiêu: xác thực pain **"xen chung cả lớp nên ít ai đáp"** (89/8.000 lượt = 1,1%) và **"rời tab/bỏ dở vì không ai giữ nhịp"** (415/422 học viên).
> Chép `TEMPLATE.md` thành `P1.md`, `P2.md`, `P3.md` rồi điền ngay sau mỗi cuộc hỏi. Không dùng câu trả lời của persona AI làm bằng chứng.

## Luật khi hỏi

- ≥3 người **ngoài nhóm**, đúng người dùng: **học viên L3 tự học pre-class một mình buổi tối / cuối tuần**.
- Hỏi **hành vi đã xảy ra trong 1 tháng qua**; không hỏi ý định, không hỏi "có thích không", không giới thiệu sản phẩm, không gợi ý đáp án.
- Giữ nguyên câu đã hỏi trong file ghi chép; ghi **x/n người**, không ghi % với n = 3.
- Không ghi tên, SĐT, email, mã học viên; không ghi âm khi chưa được đồng ý.

## Câu mở đầu (đọc nguyên văn)

*"Chào bạn, nhóm mình đang tìm hiểu cách mọi người học bài pre-class trong khoá. Bạn cho mình hỏi 10–15 phút về lần gần nhất bạn học một bài pre-class nhé? Mình không giới thiệu sản phẩm gì cả."*

## 10 câu hỏi chính

| # | Câu hỏi (đọc/ghi nguyên văn) | Cần lấy từ câu trả lời |
|---|---|---|
| 1 | "Trong 2 tuần qua, lần gần nhất bạn mở video pre-class là bài nào, khi nào?" | Hành vi thật + mốc thời gian |
| 2 | "Lần đó bạn xem tới đâu? Có lúc nào bạn dừng giữa chừng không — lúc đó bạn đang làm gì khác?" | Rời tab / bỏ dở (đối chiếu 415/422, 58% quãng xem) |
| 3 | "Khi đang xem, bạn nhớ có lời của các bạn học AI hiện lên không? Lần gần nhất bạn nhớ nội dung gì?" | Xác nhận trải nghiệm xen lời — **không** hỏi "có làm bạn khó chịu không" |
| 4 | "Lần đó bạn có đáp lại lời bạn học AI không? Nếu có, bạn gõ hoặc bấm gì? Nếu không, vì sao?" | Pain chính: 1,1% lời xen được đáp |
| 5 | "Có lần nào lời xen hiện ra đúng lúc bạn đang gõ câu trả lời hoặc đang đọc đoạn quan trọng không? Bạn đã làm gì tiếp theo?" | Bị cắt mạch — chỗ chặn bằng code trong `codebase/agent.py` |
| 6 | "Trong các lời xen bạn nhớ, có lời nào giúp bạn hiểu bài hơn không? Bạn kể lại nội dung đó được không?" | Giá trị thật của xen, không dẫn dắt |
| 7 | "Sau một lời xen, bạn có bấm vào câu hỏi kiểm tra ngay không? Lần đó bạn trả lời đúng hay sai, bạn có biết vì sao không?" | Chỉ số học cho `spec.md` §7 (baseline Ngày 6: 56%) |
| 8 | "Có lần nào bạn thấy bạn học AI nói sai hoặc làm bạn hiểu nhầm không? Lần đó bạn sửa thế nào hay bỏ qua?" | Rủi ro "nói sai mà không được sửa trong cùng đoạn" |
| 9 | "Lần gần nhất bạn rời tab, bạn đang tra tài liệu, ghi chép hay làm việc khác?" | Phản biện giả thuyết "rời tab = mất tập trung" |
| 10 | "Điều gì khiến bạn tiếp tục xem video, hoặc khiến bạn dừng lại trong lần đó?" | Trích nguyên văn cho `evidence/summary.md` |

**Câu kết thúc (bắt buộc):** *"Có điều gì ngược lại với điều nhóm mình đang nghĩ không?"* — để tránh chỉ xác nhận giả thuyết một chiều.

## Câu phải tránh (dẫn dắt / giả định)

- ❌ "Bạn có thấy lời bạn học AI chen ngang làm bạn khó chịu không?" — gợi ý đáp án.
- ❌ "Nếu AI lên tiếng đúng lúc thì bạn có học lâu hơn không?" — hỏi tương lai, không phải hành vi.
- ❌ "Bạn có muốn lớp gọi video 2D không?" — ý định, không làm bằng chứng pain.
- ❌ "Bạn có chịu bật camera cho AI nhắc tập trung không?" — dẫn dắt; thay bằng: *"Lần gần nhất bạn học, camera bật hay tắt? Điều đó ảnh hưởng thế nào đến cách bạn học?"*

## Cách ghi sau mỗi cuộc phỏng vấn

Chép `evidence/interviews/TEMPLATE.md` → `P1.md` / `P2.md` / `P3.md`, điền đủ:

1. **Câu đã hỏi (giữ nguyên)** — chép 10 câu ở trên, sửa lại nếu hỏi khác đi.
2. **Ghi chép theo thứ tự kể** — không tóm tắt thành nhận xét của mình.
3. **Số nghe được** — lần gần nhất · số lần trong 1 tháng · mỗi lần mất bao lâu · đang xoay xở bằng gì và vì sao chưa bỏ.
4. **Trích nguyên văn 1–2 câu** — có dấu ngoặc kép.
5. **Kết luận 1 dòng** — có / không / một phần gặp pain + **có điều gì ngược lại**.

## Mốc nộp

- Tối 27/11: xong 3 file `P1.md`–`P3.md`.
- Trước **CP3 10:00 Thứ Bảy 28/11**: tổng hợp `x/3 người` + **≥5 trích dẫn** + đối chiếu với data đào vào `evidence/summary.md`.
- Song song: gửi form khảo sát ≥20 người (mẫu `evidence/survey/TEMPLATE.md`), lưu `questions.md` + `results.csv` đã xoá thông tin nhận dạng.
