# Hướng dẫn cài website Doanh số TDV Sanofrance lên Google (miễn phí)

Mục đích: các TDV nhập doanh số trên điện thoại, quản trị xem được cùng một bộ số liệu. Dữ liệu nằm trong một file Google Sheets của anh/chị.

## Bước 1. Tạo Google Sheet
1. Vào https://sheets.google.com và đăng nhập bằng tài khoản Google của anh/chị (tài khoản quản lý).
2. Tạo bảng tính trống, đặt tên ví dụ **Doanh so TDV Sanofrance**.

## Bước 2. Dán mã
1. Trong bảng tính, chọn menu **Tiện ích mở rộng → Apps Script**.
2. Ở file **Code.gs**: xóa hết nội dung có sẵn, dán toàn bộ nội dung file `google-apps-script/Code.gs`.
3. Bấm dấu **+** cạnh "Tệp" → **HTML**, đặt tên đúng là `Index` (không gõ đuôi .html). Xóa nội dung có sẵn, dán toàn bộ file `google-apps-script/Index.html`.
4. Bấm biểu tượng **Lưu**.

## Bước 3. Chạy khởi tạo (1 lần)
1. Ở thanh trên cùng, chọn hàm **setup**, bấm **Chạy**.
2. Google hỏi cấp quyền: chọn tài khoản → "Nâng cao" → "Đi tới dự án (không an toàn)" → **Cho phép**. (Đây là mã của chính anh/chị nên Google cảnh báo như vậy.)
3. Quay lại bảng tính sẽ thấy các trang: DoanhSo, CauHinh, Avatar, MatKhau. Số liệu T10–T11 đã được nạp sẵn.

## Bước 4. Xuất bản thành trang web
1. Bấm **Triển khai → Tác vụ triển khai mới**.
2. Bánh răng "Chọn loại" → **Ứng dụng web**.
3. "Thực thi dưới dạng": **Tôi**. "Người có quyền truy cập": **Bất kỳ ai**.
4. Bấm **Triển khai**, sao chép **URL ứng dụng web**. Đây là đường link gửi cho các TDV, mở được trên điện thoại.

## Bước 5. Nối website trên Vercel với Google Sheet
1. Trên GitHub, mở kho `sanofrance-doanh-so-tdv`, bấm file **config.js** → biểu tượng bút chì.
2. Dán URL ứng dụng web ở Bước 4 vào giữa hai dấu nháy: `window.SF_API_URL = 'https://script.google.com/macros/s/.../exec';`
3. Bấm **Commit changes**. Vercel tự cập nhật website sau khoảng 1 phút.
4. Gửi link Vercel (dạng `https://....vercel.app`) cho các TDV. Link Apps Script ở Bước 4 cũng dùng được.

## Bước 6. Cấp tài khoản cho TDV
1. Mở link, chọn **Quản trị**, nhập mật khẩu **123**.
2. Vào **Tài khoản** → đổi mật khẩu quản trị ngay (123 rất dễ đoán).
3. Vào **Đội ngũ & chỉ tiêu** → nhập **số điện thoại** của từng TDV.
4. TDV đăng nhập bằng số điện thoại, mật khẩu ban đầu cũng là số điện thoại. TDV tự đổi mật khẩu trong mục **Tài khoản**.
5. Nếu TDV quên mật khẩu: quản trị bấm **Đặt lại mật khẩu**, mật khẩu sẽ quay về số điện thoại.

## Phân quyền
| Việc | TDV | Quản trị |
|---|---|---|
| Xem các báo cáo, biểu đồ của cả đội | Có | Có |
| Nhập doanh số theo ngày / cả tháng | Chỉ của mình | Cho mọi TDV |
| Xóa dòng đã nhập | Chỉ của mình | Tất cả |
| Nhập Excel, xuất Excel, mục tiêu tuần | Không | Có |
| Đổi chỉ tiêu, tỉ trọng huyện, số điện thoại | Không | Có |
| Đổi ảnh đại diện | Của mình | Của mọi TDV |
| Đổi mật khẩu | Của mình | Của mình, đặt lại cho TDV |

## Khi sửa mã sau này
Dán mã mới vào, rồi **Triển khai → Quản lý tác vụ triển khai → bút chì → Phiên bản: Phiên bản mới → Triển khai**. Link giữ nguyên.

## Lưu ý
- Toàn bộ số liệu nằm trong trang **DoanhSo** của bảng tính, có thể xem hoặc tải về Excel bất cứ lúc nào.
- Không sửa tay trang **CauHinh** và **MatKhau**.
- File `index.html` mở trực tiếp trên máy chỉ để dùng thử. Dữ liệu của file này lưu trong trình duyệt máy đó, không chia sẻ với người khác.
