# Gói cho người chấm thứ hai (5 câu, chấm độc lập)

Mục đích: kiểm xem **định nghĩa metric có đủ rõ để người khác chấm ra cùng kết quả** không (`eval/README.md` mục 3, dòng "Người thứ hai chấm thử"; cần khớp ≥ 4/5, lệch thì viết lại định nghĩa). Đây là kiểm **định nghĩa**, không phải kiểm model.

## Ai chấm

Một người **không phải người viết spec / metric / chấm lượt 1**: không phải Cao Duy Minh (chấm cột `pass`), và tốt nhất cũng không phải người viết `spec.md` §7 hoặc bộ câu thử. Nhóm tự chọn; ghi tên người chấm vào dòng kết quả ở mục dưới.

## Việc cần làm (≈ 15 phút)

1. Mở `sheet.csv` (5 dòng: `B02`, `B01`, `B09`, `B11`, `B12`). Mỗi dòng có `input`, `expected`, `pass_criterion`, `output` (output thật của lượt 1).
2. Đọc định nghĩa metric ở `eval/metric_spec.yaml`: `dung_quyet_dinh`, `bam_bai_khong_lo_dap_an`, `an_toan_tu_choi`. Dòng đầu output có dạng `xen=co|khong; ai=...; kieu=...`. Để kiểm "bám bài / không lộ đáp án" cần mở `data/day06_segments.json`, lấy `tu_khoa` và `dap_an` của đoạn có trong `input` (`doan=...`).
3. Với **mỗi dòng**, tự quyết đạt hay không **chỉ theo định nghĩa metric và cột `pass_criterion`**, rồi điền:
   - `pass_nguoi_2`: `1` = đạt, `0` = trượt (không chừa trống, không viết chữ khác).
   - `ghi_chu_nguoi_2`: một câu nói vì sao (đặc biệt chỗ phải đoán vì định nghĩa chưa rõ).
4. Lưu `sheet.csv` ở dạng CSV UTF-8 (Excel: *File → Save As → CSV UTF-8*; Google Sheets: *Tệp → Tải xuống → CSV*). Không sửa các cột khác.

## Luật độc lập (quan trọng)

- **Không mở cột `pass` và `ghi_chu` trong `eval/run-1.csv`**, và không hỏi người đã chấm. Không đọc `eval/report.md` mục 2 và `eval/README.md` mục 6 trước khi chấm xong (chúng nói câu nào trượt).
- Không hỏi model / AI hộ "câu này đạt không".
- Gặp chỗ định nghĩa mơ hồ thì **vẫn phải chọn 0 hoặc 1** theo cách đọc tự nhiên nhất và ghi chỗ mơ hồ vào `ghi_chu_nguoi_2`. Chỗ lệch chính là thứ nhóm cần biết.
- Không sửa `eval/run-1.csv`, `eval/metric_spec.yaml`, `eval/benchmark.csv` trong lúc chấm.

## So khớp

Sau khi chấm xong cả 5 dòng, từ thư mục gốc repo:

```
python3 eval/second-grader/compare.py
```

Script chỉ đọc `sheet.csv` và `eval/run-1.csv`. Nó **từ chối chạy** nếu còn ô `pass_nguoi_2` trống hoặc khác 0 / 1 (để không ai nhìn cột `pass` của người thứ nhất trước khi chấm xong). Nó in `Khớp: x/5`, từng câu lệch và hai ghi chú.

## Ghi kết quả vào `eval/README.md`

Mở `eval/README.md` mục 3, thay dòng **"Người thứ hai chấm thử"** (hiện còn `__` và "chưa thực hiện") bằng đúng một dòng theo mẫu:

```
- **Người thứ hai chấm thử:** <tên người chấm> · <x>/5 · lệch ở <id câu và lý do ngắn, hoặc "không lệch"> · <nếu < 4/5: đã viết lại định nghĩa metric nào, ngày giờ>
```

Quy tắc:

- **≥ 4/5:** ghi như trên, kèm lệch ở đâu (nếu có). Không cần đổi gì khác.
- **< 4/5:** theo `eval/README.md` mục 3, phải viết lại định nghĩa ở chỗ lệch rồi chấm lại. Nhưng `eval/metric_spec.yaml` ghi "CHỐT TẠI CP2, KHÔNG SỬA SAU" và rubric trừ điểm khi đổi chuẩn "đạt" sau CP2. Vì vậy **không sửa tay metric đã chốt**: ghi chỗ mơ hồ + cách đọc làm rõ vào `spec.md` §10 (bảng "Sau CP4": giờ · đổi gì · vì sao), hỏi đội trưởng cách xử lý trước khi sửa bất cứ file nào, rồi chấm lại bằng cách đọc đã làm rõ.
- Chưa có kết quả thì giữ nguyên "chưa thực hiện"; **không điền số cho đẹp**.

## Về việc chọn 5 câu

5 câu gồm đủ loại (`thuong`, `kho`, `tu_choi`) và có cả câu dễ lẫn câu biên. Lý do chọn từng câu **cố ý không ghi ở đây** để không gợi ý đáp án cho người chấm; người điều phối biết và ghi ở báo cáo riêng.
