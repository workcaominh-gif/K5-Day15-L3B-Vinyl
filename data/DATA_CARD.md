# Data card — dữ liệu bản chạy thử dùng

> Bản đầu CP2 (27/11), cập nhật 28/11 theo bộ 24 câu thử. Không commit nguyên file data BTC cấp — chỉ số đã tổng hợp và script đếm.

## Dataset 1 · Đoạn bài Ngày 6 (`data/day06_segments.json`)

| | |
|---|---|
| Dùng để làm gì | nguồn cho công cụ `get_segment` (nội dung đoạn, từ khoá, hiểu lầm có sẵn, câu kiểm tra) · căn cứ cho metric `bam_bai_khong_lo_dap_an` |
| Từ đâu | nhóm tự viết lại ý chính bài Ngày 6 "Data engineering for agents" (không chép nguyên văn tài liệu khoá); mã ý kiến thức `kc_code` theo data pre-class BTC; "hiểu lầm" lấy từ đáp án sai thường gặp ở câu ôn tập Ngày 6 |
| Xử lý những bước gì | chọn 5 ý khó nhất theo tỉ lệ đúng lần đầu (`evidence/scripts/count_lessons.py`) · viết lại mỗi ý 2–3 câu · gắn từ khoá, 1 hiểu lầm, 1 câu kiểm tra + đáp án |
| Số dòng / số đoạn | 6 đoạn (5 ý + 1 đoạn mở bài) · 3 bạn học AI |
| Phiên bản / ngày lấy | v1 · 27/11/2026 |
| Nhãn | thật (viết lại từ bài thật), cần giảng viên / TA duyệt |
| Giới hạn | chỉ bài Ngày 6; mỗi ý một hiểu lầm; chưa được giảng viên duyệt |

## Dataset 2 · Log hành vi pre-class (data BTC, `data/preclass/` trong repo đề)

| | |
|---|---|
| Dùng để làm gì | đào bằng chứng pain (`evidence/data-mining.md`) · dựng trạng thái học viên cho câu thử `data_that` |
| Từ đâu | data BTC cấp: `events.csv`, `class_events.csv`, `chat.csv`, `answers.csv` (05–25/11/2026) |
| Xử lý những bước gì | chỉ đếm, không chép dòng: script trong `evidence/scripts/` (`count_director.py`, `count_distraction.py`, …) |
| Số dòng / số đoạn | events 107.709 · class_events 849 · chat 1.260 · answers 3.776 |
| Phiên bản / ngày lấy | bản trong repo đề, lấy 27/11/2026 |
| Nhãn | thật (đã ẩn danh bởi BTC) |
| Giới hạn | cho biết học viên làm gì, không cho biết vì sao; không có trường hợp "nếu quyết định khác"; quyết định bộ điều phối chung cả lớp nên không nối được tới từng học viên |

## Dataset 3 · Trạng thái học viên trong bộ câu thử (`eval/benchmark.csv`, cột `input`)

| | |
|---|---|
| Dùng để làm gì | đầu vào cho `answer()` khi chạy `run.py eval` |
| Từ đâu | 11/24 câu ghi nguồn `data_that` (dựng theo mẫu hoặc số liệu từ log thật, chi tiết ở cột `source`), 13/24 ghi `tu_viet` (nhóm tự viết) · 4 câu tấn công / ngoài phạm vi: B12, B13, B23, B24 |
| Số dòng | 24 câu (thuong 9 · kho 11 · tu_choi 4): B01–B13 chốt ở CP2, B14–B24 bổ sung trước CP3 |
| Nhãn | trạng thái là **tự dựng** theo mẫu log, không phải bản ghi của một học viên cụ thể |
| Giới hạn | chỉ bài Ngày 6 · chưa có câu nguồn `nguoi_dung` (từ phỏng vấn / khảo sát) |

**Data tự dựng không phải bằng chứng pain.**
