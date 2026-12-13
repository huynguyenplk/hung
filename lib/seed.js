// Danh sách TDV, chỉ tiêu tháng và tỉ trọng địa bàn ban đầu (kế hoạch 12/2026)
const DEF = [
  {id:'quang',short:'Quang',name:'Trịnh Minh Quang',region:'Lâm Đồng 1',target:120,phone:'',color:'#0b5cab',areas:[['Bảo Lộc',24],['Bảo Lâm',18],['Di Linh',16],['Cát Tiên',15],['Đạ Huoai',14],['Đạ Tẻh',13]]},
  {id:'luu',short:'Lưu',name:'Đậu Thị Lưu',region:'Lâm Đồng 2',target:130,phone:'',color:'#2e9e4f',areas:[['Lâm Hà',56],['Đức Trọng',20],['Đơn Dương',10],['Đà Lạt',5],['Đam Rông',5],['Lạc Dương',4]]},
  {id:'huong',short:'Hương',name:'Nguyễn Thị Diệu Hương',region:'Đắk Nông',target:100,phone:'',color:'#e8a317',areas:[['Đắk Mil',35],['Tuy Đức',15],["Đắk R'lấp",15],['Đắk Song',13],['Gia Nghĩa',9],['Cư Jút',5],['Krông Nô',5],['Đắk Glong',3]]},
  {id:'quyen',short:'Quyền',name:'Nguyễn Văn Quyền',region:'Đắk Lắk',target:150,phone:'',color:'#7b3fb3',areas:[['Ea Kar',20],["Ea H'leo",14],['Buôn Hồ',10],['Krông Ana',10],['Buôn Mê Thuột',7],['Krông Bông',6],['Krông Pắc',5],["Cư M'gar",5],['Ea Súp',5],['Cư Kuin',4],['Buôn Đôn',4],['Krông Búk',3],['Krông Năng',3],['Lắk',2],["M'Drắk",2]]},
  {id:'luong',short:'Lượng',name:'Trương Văn Lượng',region:'Gia Lai',target:300,phone:'',color:'#d7261e',areas:[['Ayun Pa',12],['Pleiku',11],['An Khê',10],['Ia Grai',8],['Krông Pa',7],['Kông Chro',6],['Kbang',6],['Đức Cơ',6],['Chư Prông',5],['Đăk Đoa',5],['Chư Sê',5],['Đắk Pơ',4],['Ia Pa',4],['Mang Yang',3],['Phú Thiện',3],['Chư Păh',3],['Chư Pưh',2]]},
  {id:'ha',short:'Hà',name:'Nguyễn Thanh Hà',region:'Kon Tum',target:90,phone:'',color:'#0e9aa7',areas:[['Ngọc Hồi',30],['TP. Kon Tum',22],['Sa Thầy',14],['Đắk Glei',10],['Đắk Tô',8],['Đắk Hà',5],["Ia H'drai",4],['Kon Rẫy',3],['Kon Plông',2],['Tu Mơ Rông',2]]}
];
// Doanh số thực tế từ file KPI tuần (tổng tuần, chưa chia huyện)
const SEED_ACT = {'2026-10-10':{luong:38.05,ha:4.005,quyen:18.83,huong:39.765,quang:18.045,luu:22.6},
  '2026-11-07':{luong:39.435,ha:16.21,quyen:43.625,huong:28.978,quang:9.88,luu:14.803},
  '2026-11-14':{luong:81.71,ha:2.86,quyen:18.81,huong:41.57,quang:40.93,luu:27.12},
  '2026-11-21':{luong:39,ha:50.969,quyen:43.28,huong:25.725,quang:11.355,luu:9.79},
  '2026-11-28':{luong:77.72,ha:3.75,quyen:7.63,huong:-0.6,quang:30.45,luu:48.36}};
const SEED_WT = {'2026-10':{luong:[null,35,100,85,70],ha:[null,15,20,20,50],quyen:[null,20,30,20,20],huong:[null,35,20,20,10],quang:[null,20,25,50,20],luu:[null,30,20,40,20]},
  '2026-11':{luong:[110,100,70,50],ha:[20,50,20,20],quyen:[80,50,30,20],huong:[30,20,15,50],quang:[30,60,50,30],luu:[30,50,20,20]}};
module.exports = {DEF, SEED_ACT, SEED_WT};
