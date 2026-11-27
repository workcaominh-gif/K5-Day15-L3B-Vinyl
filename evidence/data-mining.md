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

## 3b. Bộ điều phối bạn học AI: quyết định gì và học viên đáp lại ra sao (bổ sung CP2)

Script: `python evidence/scripts/count_director.py <đường-dẫn>/data/preclass`. Nguồn: `class_events.csv` (`director_decided`), `events.csv` (`agent_message_shown`), `chat.csv` và `answers.csv` (cột `intervention_id`).

| Đếm gì | x / N | % | Ghi chú |
|---|---|---|---|
| Đoạn bài giảng bộ điều phối cho bạn học AI xen vào | 385 / 761 | 51% | 13 bài. Kiểu xen: hỏi kiểm tra 212 · tóm tắt 155 · gợi suy ngẫm 16 · khác 2 |
| Đoạn "thụ động" **không** cho xen | 367 / 369 | 99% | đoạn active / constructive / interactive gần như luôn được xen (383 / 392) |
| Quyết định có gắn với từng học viên không | không | — | `class_events.csv` không có cột học viên: mọi người nhận cùng một quyết định |
| Cặp (học viên, lượt xen) được học viên đáp lại | 89 / 8.000 | 1,1% | 276 học viên thấy lời xen; chỉ 31 học viên từng đáp |
| Bạn **ghi chép** (tóm tắt) được đáp lại | 0 / 2.670 | 0% | một phần ba số lời xen không ai đáp |
| Bạn **tinh nghịch** được đáp lại | 2 / 412 | 0,5% | |
| Bạn **suy nghĩ sâu** được đáp lại | 41 / 2.534 | 1,6% | |
| Bạn **hay hỏi** được đáp lại | 46 / 2.384 | 1,9% | kiểu hỏi được đáp nhiều nhất, vẫn dưới 2% |

**Đọc kết quả:** bộ điều phối hiện tại quyết định theo *loại đoạn bài* (thụ động thì im, còn lại thì xen), không nhìn học viên đang tập trung hay không, vừa sai câu nào. Kiểu tóm tắt không bao giờ được đáp. → Lát cắt của nhóm: quyết định xen **theo từng học viên** và chọn kiểu xen khiến học viên phải làm gì đó.

## 4. ≥5 ví dụ cụ thể

Các lượt xen hiện cho nhiều học viên nhất (mã lượt xen lấy nguyên từ data, không có thông tin cá nhân):

1. `day01:ai-llm-foundation:module-1:chunk-4` · bạn ghi chép · hiện cho 116 học viên · **0** người đáp.
2. `day01:ai-llm-foundation:module-1:chunk-6` · bạn suy nghĩ sâu · 102 học viên · 2 người đáp.
3. `day01:ai-llm-foundation:module-1:chunk-8` · bạn hay hỏi · 100 học viên · 3 người đáp.
4. `day02:ai-problem-definition:module-1:chunk-3` · bạn ghi chép · 81 học viên · **0** người đáp.
5. `day01:ai-llm-foundation:module-2:chunk-1` · bạn hay hỏi · 72 học viên · 6 người đáp (cao nhất trong nhóm này, 8%).
6. `day01:ai-llm-foundation:module-1:chunk-11` · bạn ghi chép · 71 học viên · **0** người đáp.

## 5. Giới hạn của data

- Data cho biết học viên **làm gì** (rời tab, bỏ dở), không cho biết **vì sao**, và không cho biết họ có chịu bật camera không.
- Rời tab không chắc là mất tập trung (có thể mở tài liệu, ghi chép).
- Số người làm câu ôn tập ở các bài sau rất ít (Ngày 6: 8 người), chỉ là tín hiệu.
- Data không cho biết nếu bộ điều phối quyết định khác (theo từng học viên) thì kết quả ra sao. Bộ câu thử phải tự dựng từ đoạn bài thật + trạng thái học viên thật trong log.
- Chưa tách được tác động của lời xen lên câu kiểm tra ngay sau đó (nhiều yếu tố nhiễu); sẽ thử đếm trước CP3.
→ Kiểm lại bằng phỏng vấn ≥3 học viên L3B và khảo sát ≥20 học viên: "lần gần nhất bạn bỏ dở video pre-class là vì sao", "bạn có bật camera để AI nhắc tập trung không".
