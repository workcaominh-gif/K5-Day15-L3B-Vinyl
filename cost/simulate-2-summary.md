# Tóm tắt mô phỏng simulate-2@20261128-103459

Do `python run.py simulate` sinh ra — không sửa tay. Chép bảng sang `cost/cost-estimate.md`.

| Persona | Số phiên mô phỏng | Lượt hỏi / phiên | Token vào / phiên | Token ra / phiên | Gọi model / phiên | Gọi công cụ / phiên |
|---|---:|---:|---:|---:|---:|---:|
| bo_som | 77 | 6 | 5362 | 2479 | 3.9 | 15.5 |
| hoc_giua_chung | 17 | 29 | 25715 | 11531 | 18.5 | 75.4 |
| hoc_het | 6 | 58 | 51582 | 23136 | 37.2 | 150.0 |

Tỉ lệ đạt dùng để tính: 24/24 (100%) — lượt run-2@20261128-092746

- Tỉ lệ đạt lấy từ lượt nhóm chọn: eval/run-2.csv (--rate-from).

| Model (giá) | Chi phí / phiên | Chi phí / task thành công | Chi phí / câu hỏi đạt | Chi phí / tháng — thấp (102 người) | Chi phí / tháng — cơ sở (436 người) | Chi phí / tháng — cao (721 người) | Chi phí / người / tháng (cơ sở) |
|---|---:|---:|---:|---:|---:|---:|---:|
| claude-haiku-5-5 (vào 0.1 · ra 0.5 $/1M) | $0.0038 | $0.0038 | $0.00029 | $2.97 | $12.69 | $20.98 | $0.0291 |
| claude-sonnet-5-5 (vào 2.0 · ra 10.0 $/1M) | $0.0758 | $0.0758 | $0.0058 | $59.36 | $253.75 | $419.62 | $0.5820 |

- Chi phí / task thành công = chi phí / phiên ÷ tỉ lệ đạt. Chi phí / câu hỏi đạt = chi phí / phiên ÷ số lượt hỏi trung bình mỗi phiên (13.0) ÷ tỉ lệ đạt — tỉ lệ đạt đo theo từng câu thử.
- Token đo trên model: claude-haiku-5-5. Giá tính theo từng model trong bảng — model khác bộ tách token thì số token thật có thể lệch; ghi rõ "đo trên model X, tính giá model Y" trong cost/cost-estimate.md.
- Phiên lỗi (không tính vào trung bình): 0/100.
