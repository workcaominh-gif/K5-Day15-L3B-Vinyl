# Tổng hợp bằng chứng pain

> Điền ở guide bước 1.2, xong trước **CP3 10:00 Thứ Bảy 28/11**. Chấm ở rubric R1.
> Ba nguồn ngang nhau — tối thiểu **≥1 nguồn đạt ngưỡng**. Mạnh nhất: đào data ra insight → hỏi người dùng để kiểm lại (hoặc ngược lại).
> *Trạng thái (27/11 23:45): đã điền xong nguồn Đào data (đạt ngưỡng); phỏng vấn P1–P3 và khảo sát sẽ điền số thật ngay khi thu xong sáng 28/11.*
> *Trạng thái (28/11 14:40): repo **chưa có ghi chép phỏng vấn nào** — `evidence/interviews/P1.md`–`P3.md` vẫn là bản khung "chưa phỏng vấn"; khảo sát vẫn n = 3 (bản xuất 09:28). Bằng chứng pain hiện chỉ dựa vào nguồn Đào data.*

## 1. Nguồn đã dùng

| Nguồn | Đạt ngưỡng? | File |
|---|---|---|
| Đào data (x/N, %, cách đếm chạy lại được, ≥5 ví dụ) | ☑ | `evidence/data-mining.md` |
| Phỏng vấn (≥3 người ngoài nhóm, đúng người dùng) | ☐ *(chưa có ghi chép, kiểm lúc 28/11 14:40)* | `evidence/interviews/P1.md`–`P3.md` |
| Khảo sát (≥20 người ngoài nhóm, đúng người dùng) | ☐ *(n = 3 lúc 28/11 09:28, chưa đạt ngưỡng; form vẫn mở)* | `evidence/survey/questions.md` · `results.csv` |

## 2. Số chính

- **Đào data** (log pre-class 05–25/11/2026, 436 học viên hoạt động, 13 bài; script ở `evidence/scripts/`):
  - Lời bạn học AI chen vào được đáp lại: **89 / 8.000 lượt (1,1%)**, chỉ 31 / 276 học viên từng đáp; riêng kiểu tóm tắt của bạn ghi chép: **0 / 2.670 (0%)**.
  - Bộ điều phối hiện tại quyết định **chung cả lớp** cho 761 đoạn bài (367/369 đoạn thụ động không xen; 383/392 đoạn còn lại đều xen), không có cột học viên.
  - Rời tab & bỏ dở: **415 / 422 học viên (98%)** từng rời tab giữa video (**13.205 / 22.751 quãng xem = 58%**); chỉ **1.867 / 7.254 lượt mở video (26%)** xem tới cuối; học viên mở bài giảm từ **415 (Ngày 1)** xuống **25 (Ngày 12)** (Ngày 6: 102).
  - Hiệu quả hiểu bài: câu ôn tập Ngày 6 đúng ngay lần đầu **56%** (93 câu, 8 học viên); ý khó nhất (`label_agreement_beyond_raw_percent`) chỉ đúng **14%**.
- **Phỏng vấn:** __/3 người gặp *(n nhỏ không ghi %)* · số lần / tháng: P1 __, P2 __, P3 __ · mỗi lần mất __–__ phút *(chưa có ghi chép phỏng vấn, kiểm lúc 28/11 14:40)*
- **Khảo sát** (`evidence/survey/results.csv`, bản xuất 28/11 09:28, gửi nhóm chat L3A + L3B): n = 3, cả 3 là học viên L3B · *n < 10 nên chỉ ghi x/n, chưa đủ để kết luận*
  - Xem tới cuối lần gần nhất: **1/3** (1 xem hơn nửa, 1 chỉ mở vài phút rồi tắt).
  - Chuyển tab / việc khác lần đó: **3/3** — đọc tin nhắn / mạng xã hội 2/3, việc khác ngoài học 1/3, hỏi ChatGPT / AI khác 1/3. Chỉ 1/3 có lý do chuyển tab liên quan tới học.
  - Thấy lời bạn học AI hiện lên lần đó: **0/3** (Không 1, Không nhớ 2) → chưa có dữ liệu câu 7–8 (đáp hay không, vì sao).
  - Lưu ý: phiếu 1 chọn "Chưa bao giờ" mở video (câu 2) nhưng vẫn trả lời câu 3–5, nên câu 2–5 của phiếu này không đáng tin.

Phỏng vấn nhiều vai thì đếm theo từng vai, không cộng chung.

| | Vai | Gặp pain? | Số lần / 1 tháng qua | Lần gần nhất mất | Đang xoay xở bằng |
|---|---|---|---|---|---|
| P1 | *(chờ phỏng vấn)* | | | | |
| P2 | *(chờ phỏng vấn)* | | | | |
| P3 | *(chờ phỏng vấn)* | | | | |

## 3. ≥5 trích dẫn hoặc ví dụ nguyên văn (có nguồn, bỏ tên)

*(6 ví dụ nguyên văn từ log thật `evidence/data-mining.md` mục 4; sẽ bổ sung thêm trích dẫn từ P1–P3 và khảo sát sau khi thu xong)*

1. Lượt xen `day01:ai-llm-foundation:module-1:chunk-4` · bạn ghi chép (tóm tắt) · hiện cho 116 học viên · **0** người đáp — `evidence/data-mining.md` (mục 4, `count_director.py`).
2. Lượt xen `day01:ai-llm-foundation:module-1:chunk-6` · bạn suy nghĩ sâu · hiện cho 102 học viên · **2** người đáp — `evidence/data-mining.md` (mục 4).
3. Lượt xen `day01:ai-llm-foundation:module-1:chunk-8` · bạn hay hỏi · hiện cho 100 học viên · **3** người đáp — `evidence/data-mining.md` (mục 4).
4. Lượt xen `day02:ai-problem-definition:module-1:chunk-3` · bạn ghi chép (tóm tắt) · hiện cho 81 học viên · **0** người đáp — `evidence/data-mining.md` (mục 4).
5. Lượt xen `day01:ai-llm-foundation:module-2:chunk-1` · bạn hay hỏi · hiện cho 72 học viên · **6** người đáp (cao nhất trong nhóm này, 8%) — `evidence/data-mining.md` (mục 4).
6. Lượt xen `day01:ai-llm-foundation:module-1:chunk-11` · bạn ghi chép (tóm tắt) · hiện cho 71 học viên · **0** người đáp — `evidence/data-mining.md` (mục 4).
7. "Đôi khi mất tập trung, hoặc không hiểu bài" — khảo sát, phiếu 2, câu 9 (học viên L3B, xem hơn nửa video, chuyển sang đọc tin nhắn / mạng xã hội).

## 4. Các nguồn có khớp nhau không

Data nói bộ điều phối hiện tại xen chung cả lớp theo loại đoạn và bị phớt lờ nặng (1,1% lượt được đáp; 0% với tóm tắt), kèm tỉ lệ rời tab cao (98% học viên, 58% quãng xem) và bỏ dở video (chỉ 26% xem hết). Người dùng nói: *(chưa đối chiếu được: tới 28/11 14:40 chưa có ghi chép P1–P3, khảo sát mới n = 3 — khi có thì kiểm tra xem rời tab là mất tập trung hay tra tài liệu/ghi chép)*.

## 5. Kết luận

Giả thuyết ở `evidence/hypothesis.md`: **đang được data ủng hộ phần cốt lõi (tương tác cực thấp 1,1%, bỏ dở video cao) — cần kiểm lại nguyên nhân bằng người dùng thật**. Điều vẫn chưa biết: vì sao học viên không đáp lời bạn học AI (không kịp thấy, bị cắt mạch hay nội dung không liên quan), tỉ lệ rời tab để tra tài liệu vs xao nhãng, và tỉ lệ sẵn sàng bật camera.

## Lịch hẹn (dùng cho CP2–CP3 — chỉ ghi vai và giờ, không tên)

| Vai | Giờ hẹn | Đã xong? |
|---|---|---|
| Học viên L3 ngoài nhóm (P1) | Sáng 28/11 (08:00–09:30, trực tiếp tại phòng hackathon) | ☐ chưa có ghi chép (kiểm 28/11 14:40) |
| Học viên L3 ngoài nhóm (P2) | Sáng 28/11 (08:00–09:30, trực tiếp tại phòng hackathon) | ☐ chưa có ghi chép (kiểm 28/11 14:40) |
| Học viên L3 ngoài nhóm (P3) | Sáng 28/11 (08:00–09:30, trực tiếp tại phòng hackathon) | ☐ chưa có ghi chép (kiểm 28/11 14:40) |
