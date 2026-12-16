# Hướng dẫn đưa website Doanh số TDV lên mạng (Vercel + cơ sở dữ liệu online)

Website gồm 2 phần, đều chạy trên Vercel:
- **Trang web** (`index.html`): giao diện cho TDV và quản trị.
- **Máy chủ dữ liệu** (`api/rpc.js`) + **cơ sở dữ liệu Postgres (Neon)**: lưu số liệu online 24/24. Khi một người nhập, máy của những người khác tự cập nhật trong khoảng 8 giây, không cần tải lại trang.

## Bước 1. Đưa mã lên Vercel (làm 1 lần)
1. Vào https://vercel.com/new và đăng nhập bằng tài khoản GitHub.
2. Ở dòng kho **hung**, bấm **Import**. Nếu không thấy kho này, bấm "Adjust GitHub App Permissions" để cho Vercel truy cập.
3. Giữ nguyên thiết lập (Framework Preset: Other), bấm **Deploy**.

## Bước 2. Tạo cơ sở dữ liệu (làm 1 lần, miễn phí)
1. Mở dự án vừa tạo trên Vercel, chọn thẻ **Storage**.
2. Bấm **Create Database**, chọn **Neon (Serverless Postgres)**, rồi bấm **Continue**.
3. Chọn khu vực **Singapore** cho nhanh, gói **Free**, rồi bấm **Create**.
4. Ở bước "Connect", tích chọn cả Production, Preview và Development, rồi bấm **Connect**. Vercel sẽ tự thêm biến `DATABASE_URL`.
5. Vào thẻ **Deployments**, bấm dấu **⋯** ở bản mới nhất, chọn **Redeploy**.
6. Mở link `https://....vercel.app` và đăng nhập **Quản trị** bằng mật khẩu **123**. Lần chạy đầu, hệ thống tự tạo bảng dữ liệu và nạp số liệu T10–T11. Góc trên hiện chấm xanh **"Trực tuyến"** là đã kết nối thành công.

> Nếu khi đăng nhập web báo "Máy chủ chưa kết nối cơ sở dữ liệu", xem lại bước 2.4 và 2.5.

## Bước 3. Cấp tài khoản cho TDV
1. Vào **Tài khoản** để đổi mật khẩu quản trị ngay, vì 123 rất dễ đoán.
2. Vào **Đội ngũ & chỉ tiêu** và nhập **số điện thoại** của từng TDV.
3. TDV đăng nhập bằng số điện thoại, mật khẩu ban đầu cũng là số điện thoại, sau đó tự đổi trong mục **Tài khoản**.
4. TDV quên mật khẩu thì quản trị bấm **Đặt lại mật khẩu**, mật khẩu quay về số điện thoại.

## Bước 4. Gắn tên miền riêng (sau khi mua tên miền)
1. Trên Vercel: dự án, chọn **Settings → Domains**, gõ tên miền (ví dụ `doanhso-sanofrance.vn`), bấm **Add**.
2. Vercel sẽ hiện các bản ghi DNS cần tạo, thường gồm:
   - Bản ghi **A**, tên `@`, giá trị `76.76.21.21`
   - Bản ghi **CNAME**, tên `www`, giá trị `cname.vercel-dns.com`
   **Luôn làm theo đúng giá trị Vercel hiển thị**, vì giá trị có thể khác theo từng thời điểm.
3. Đăng nhập trang quản lý tên miền nơi anh/chị mua (Mắt Bão, PA Vietnam, Tenten, Nhân Hòa, GoDaddy...). Vào mục **Quản lý DNS** và thêm đúng các bản ghi trên.
4. Chờ từ 5 phút đến vài giờ. Khi Vercel báo **Valid Configuration** là xong, HTTPS (ổ khóa) được cấp tự động.

## Phân quyền
| Việc | TDV | Quản trị |
|---|---|---|
| Xem báo cáo, biểu đồ của cả đội | Có | Có |
| Nhập doanh số theo ngày / cả tháng | Chỉ của mình | Cho mọi TDV |
| Xóa dòng đã nhập | Chỉ của mình | Tất cả |
| Nhập/xuất Excel, mục tiêu tuần | Không | Có |
| Đổi chỉ tiêu, tỉ trọng huyện, số điện thoại | Không | Có |
| Đổi ảnh đại diện | Của mình | Của mọi TDV |
| Đổi mật khẩu | Của mình | Của mình + đặt lại cho TDV |

## An toàn dữ liệu
- Mật khẩu được mã hóa một chiều (scrypt), không ai đọc được, kể cả người quản trị cơ sở dữ liệu.
- Phiên đăng nhập có chữ ký số, được lưu trên thiết bị 180 ngày (cả trong trình duyệt và cookie bảo mật của máy chủ). Bấm "Đăng xuất" để thoát. Khi đổi hoặc đặt lại mật khẩu, các thiết bị khác đang đăng nhập tài khoản đó sẽ phải đăng nhập lại.
- Trên iPhone/iPad: mở web bằng Safari → nút Chia sẻ → "Thêm vào MH chính" để dùng như ứng dụng (có biểu tượng Sano, mở toàn màn hình).
- Một tài khoản nhập sai mật khẩu 10 lần thì bị khóa đăng nhập 10 phút.
- Phân quyền được kiểm tra ở máy chủ, nên TDV không thể sửa số của người khác dù có biết kỹ thuật.
- Sao lưu: quản trị vào **Nhập doanh số**, bấm **Xuất toàn bộ ra Excel** định kỳ. Neon cũng tự lưu lịch sử để khôi phục.
- (Tuỳ chọn) Trên Vercel, vào Settings → Environment Variables, thêm biến `AUTH_SECRET` là một chuỗi ngẫu nhiên dài để tăng bảo mật phiên đăng nhập.

## Khi sửa mã sau này
Mỗi lần mã trên GitHub (nhánh `main`) thay đổi, Vercel tự triển khai lại sau khoảng 1 phút. Dữ liệu trong cơ sở dữ liệu được giữ nguyên.
