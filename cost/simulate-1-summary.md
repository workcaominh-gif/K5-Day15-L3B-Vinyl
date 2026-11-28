# Tóm tắt mô phỏng simulate-1@20261128-101222

Do `python run.py simulate` sinh ra — không sửa tay. Chép bảng sang `cost/cost-estimate.md`.

| Persona | Số phiên mô phỏng | Lượt hỏi / phiên | Token vào / phiên | Token ra / phiên | Gọi model / phiên | Gọi công cụ / phiên |
|---|---:|---:|---:|---:|---:|---:|
| bo_som | 39 | 6 | 5322 | 2420 | 3.8 | 15.6 |
| hoc_giua_chung | 11 | 29 | 25272 | 11720 | 18.2 | 75.0 |
| hoc_het | 0 | 58 | — | — | — | — |

Tỉ lệ đạt dùng để tính: 24/24 (100%) — lượt run-2@20261128-092746

- Tỉ lệ đạt lấy từ lượt nhóm chọn: eval/run-2.csv (--rate-from).

| Model (giá) | Chi phí / phiên | Chi phí / task thành công | Chi phí / câu hỏi đạt | Chi phí / tháng — thấp (102 người) | Chi phí / tháng — cơ sở (436 người) | Chi phí / tháng — cao (721 người) | Chi phí / người / tháng (cơ sở) |
|---|---:|---:|---:|---:|---:|---:|---:|
| claude-haiku-5-5 (vào 0.1 · ra 0.5 $/1M) | $0.0032 | $0.0032 | $0.00029 | $1.89 | $8.09 | $13.37 | $0.0185 |
| claude-sonnet-5-5 (vào 2.0 · ra 10.0 $/1M) | $0.0641 | $0.0641 | $0.0058 | $37.84 | $161.74 | $267.47 | $0.3710 |

- Chi phí / task thành công = chi phí / phiên ÷ tỉ lệ đạt. Chi phí / câu hỏi đạt = chi phí / phiên ÷ số lượt hỏi trung bình mỗi phiên (11.1) ÷ tỉ lệ đạt — tỉ lệ đạt đo theo từng câu thử.
- Token đo trên model: claude-haiku-5-5. Giá tính theo từng model trong bảng — model khác bộ tách token thì số token thật có thể lệch; ghi rõ "đo trên model X, tính giá model Y" trong cost/cost-estimate.md.
- Phiên lỗi (không tính vào trung bình): 0/50.
