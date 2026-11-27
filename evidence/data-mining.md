# Đào data — cách đếm và kết quả

> Bản CP1 (27/11). Số sơ bộ, sẽ kiểm lại và bổ sung ví dụ trước CP2.
> Repo chỉ chứa số đã tổng hợp — không chép lại nguyên file data.

## 1. Cách đếm

- Data dùng: `data/preclass/` của repo đề (05/11 → 25/11/2026, Day01–Day13): `events.csv`, `chat.csv`, `class_events.csv`, `answers.csv`.
- **Mẫu số:** 436 học viên có hoạt động (không phải 721 tài khoản), trừ khi ghi khác.
- Script trong `evidence/scripts/`, chạy `python evidence/scripts/<file>.py <đường-dẫn>/data/preclass` (cần pandas):
  - `count_distraction.py`: rời tab khi xem video (`video_segments_flushed.hidden_count`), mở / xem hết video.
  - `count_dropoff.py`: số học viên mở bài theo ngày (`lecture_opened`).
  - `count_lessons.py`: tỉ lệ đúng câu ôn tập cuối ngày lần đầu theo bài và theo ý kiến thức.
  - `count_classmates.py`, `count_interjections.py`, `count_basic.py`: bạn học AI chen lời, quyết định của bộ điều phối.

## 2. Đọc trước, đếm sau

Đã đọc từ điển cột, `event_types.csv` và vài trăm dòng đầu. Các kiểu hành vi thấy được:
- Học viên rời tab rồi quay lại rất nhiều khi đang xem video.
- Nhiều video được mở mà không xem tới cuối.
- Lớp học AI hiện tại phần lớn là AI nói, học viên nghe; học viên ít khi đáp lại.

## 3. Kết quả (sơ bộ)

| Đếm gì | x / N | % | Ghi chú |
|---|---|---|---|
| Học viên từng rời tab khi đang xem video | 415 / 422 | 98% | trên học viên có ghi quãng xem video |
| Quãng xem video có rời tab | 13.205 / 22.751 | 58% | `hidden_count > 0` |
| Lượt mở video xem tới cuối | 1.867 / 7.254 | 26% | `video_ended` / `video_opened` |
| Học viên mở bài: Ngày 1 → Ngày 12 | 415 → 25 | — | Ngày 6: 102; Ngày 13: 49 |
| Đoạn bài giảng bộ điều phối chấm "thụ động" | 369 / 761 | 48% | `director_decided.expected_icap`; chỉ 51 đoạn "tương tác" |
| Lời bạn học AI chen được học viên trả lời | 90 / 8.100 | 1,1% | không tính 5.875 lời của trợ giảng AI |
| Câu ôn tập Ngày 6 đúng ngay lần đầu | — / 93 câu, 8 học viên | 56% | bài khó nhất có đủ dòng; Ngày 13 47% nhưng chỉ 2 học viên |
| Ý "đồng thuận gắn nhãn vượt % thô" (Ngày 6) | — | 14% | ý sai nhiều nhất của bài Ngày 6 |

## 4. ≥5 ví dụ cụ thể

*(bổ sung trước CP2: mã học viên đã ẩn danh, mã quãng xem, giây trong video)*

## 5. Giới hạn của data

- Data cho biết học viên **làm gì** (rời tab, bỏ dở), không cho biết **vì sao**, và không cho biết họ có chịu bật camera không.
- Rời tab không chắc là mất tập trung (có thể mở tài liệu, ghi chép).
- Số người làm câu ôn tập ở các bài sau rất ít (Ngày 6: 8 người), chỉ là tín hiệu.
→ Kiểm lại bằng phỏng vấn ≥3 học viên L3B và khảo sát ≥20 học viên: "lần gần nhất bạn bỏ dở video pre-class là vì sao", "bạn có bật camera để AI nhắc tập trung không".
