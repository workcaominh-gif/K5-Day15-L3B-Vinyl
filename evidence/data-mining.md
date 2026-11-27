# Đào data — cách đếm và kết quả

> Bản CP1 (27/11). Số sơ bộ, sẽ kiểm lại và bổ sung ví dụ trước CP2.
> Repo chỉ chứa số đã tổng hợp — không chép lại nguyên file data.

## 1. Cách đếm

- Data dùng: `data/preclass/` của repo đề (05/11 → 25/11/2026, Day01–Day13), file `events.csv`, `chat.csv`, `class_events.csv`, `answers.csv`.
- Đếm gì: số lời bạn học AI tự xen vào bài giảng hiện cho học viên (`events.type = agent_message_shown`), số lần học viên nhắn trả lời lại (`chat.channel = video_discussion_reply`), số quyết định của bộ điều phối (`class_events.type = director_decided`, `data.inserted`).
- **Mẫu số:** 436 học viên có hoạt động (không phải 721 tài khoản). Tỉ lệ trả lời tính trên số lời chen đã hiện.
- Script: `evidence/scripts/count_basic.py` và `evidence/scripts/count_interjections.py`, chạy `python evidence/scripts/count_basic.py <đường-dẫn>/data/preclass` (cần pandas).

## 2. Đọc trước, đếm sau

Đã đọc từ điển cột, `event_types.csv` và vài trăm dòng đầu. Các kiểu hành vi thấy được:
- Học viên xem video, tua, rời tab rồi quay lại rất nhiều (`app_visibility_changed` 30.948 dòng).
- Bạn học AI chen lời là loại việc AI làm nhiều nhất (13.975 dòng), nhiều hơn hẳn số lượt học viên hỏi trợ giảng (1.090 câu hỏi dưới video).
- Học viên ít khi trả lời lại lời chen.

## 3. Kết quả (sơ bộ)

| Đếm gì | x / N | % | Ghi chú |
|---|---|---|---|
| Học viên từng thấy lời bạn học AI chen | 286 / 436 | 66% | trên học viên có hoạt động |
| Lời chen được học viên nhắn trả lời | 151 / 13.975 | 1,1% | `video_discussion_reply`; 144 dòng chat có `intervention_id` |
| Đoạn bài giảng bộ điều phối cho chen | 385 / 761 | 51% | `director_decided.inserted = true` |
| Số lời chen mỗi học viên (trung vị · p90) | 18,5 · 134 | — | trên 286 học viên thấy lời chen |
| Lời chen mà ≤30 giây sau học viên rời tab | — | 10,5% | merge theo học viên, cửa sổ 30 giây |
| Học viên hỏi trợ giảng dưới video | 144 / 436 | 33% | đối chiếu: kênh hỏi chủ động |

## 4. ≥5 ví dụ cụ thể

*(bổ sung trước CP2: mã học viên đã ẩn danh nhận nhiều lời chen nhất, mã lượt chen, giây trong video)*

## 5. Giới hạn của data

Data cho biết học viên **không trả lời**, không cho biết **vì sao**: có thể họ thấy phiền, có thể họ đọc và thấy đủ, có thể giao diện không mời trả lời. `learning_mode` chỉ có từ 25/11 nên không so được có / không có bạn học AI.
→ Kiểm lại bằng phỏng vấn ≥3 học viên L3B và khảo sát ≥20 học viên: "lần gần nhất bạn học AI chen vào, bạn làm gì, vì sao".
