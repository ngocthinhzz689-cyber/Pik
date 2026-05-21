import requests
import json
import time
import sys

sys.stdout.reconfigure(encoding='utf-8')

# --- HƯỚNG DẪN CÀO TOÀN BỘ SÂN TỪ GOOGLE MAPS ---
# Để lấy được dữ liệu phong phú như Alobo App, bạn bắt buộc phải dùng Google Maps.
# Đây là script sử dụng Google Maps Places API.
# Bạn cần tạo 1 dự án trên Google Cloud Console, bật "Places API", và lấy API_KEY.

GOOGLE_MAPS_API_KEY = "AIzaSyAYDEg8m88lAlAn918emVha0NC0SCRnOSc"
BACKEND_API_URL = "http://localhost:65453/api/Court/bulk-insert"

# Danh sách các trung tâm/tỉnh thành lớn để quét bét tấc Việt Nam
# (Vì Google Maps API giới hạn kết quả trả về trong một vùng hẹp khoảng 50km2)
LOCATIONS_TO_SCAN = [
    "Hồ Chí Minh, Vietnam",
    "Hà Nội, Vietnam",
    "Đà Nẵng, Vietnam",
    "Cần Thơ, Vietnam",
    "Hải Phòng, Vietnam",
    "Nha Trang, Vietnam",
    "Bà Rịa Vũng Tàu, Vietnam",
    "Đà Lạt, Vietnam",
    "Bình Dương, Vietnam",
    "Đồng Nai, Vietnam"
]

def crawl_google_maps(query, location_query):
    print(f"Đang quét sân '{query}' tại khu vực '{location_query}'...")
    url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
    
    courts_to_insert = []
    
    params = {
        'query': f"{query} {location_query}",
        'key': GOOGLE_MAPS_API_KEY
    }
    
    try:
        response = requests.get(url, params=params)
        data = response.json()
        
        if data.get("status") != "OK":
            print(f"Lỗi hoặc Hết dữ liệu (Status: {data.get('status')})")
            return courts_to_insert
            
        results = data.get("results", [])
        for place in results:
            court = {
                "CourtName": place.get("name"),
                "Address": place.get("formatted_address", "Việt Nam"),
                "Lat": place["geometry"]["location"]["lat"],
                "Lng": place["geometry"]["location"]["lng"]
            }
            courts_to_insert.append(court)
            
        return courts_to_insert
        
    except Exception as e:
        print("Có lỗi trong quá trình quét:", str(e))
        return courts_to_insert

def push_to_backend(courts):
    if not courts:
        print("Không có sân nào để đẩy.")
        return
        
    print(f"Đẩy {len(courts)} sân vào Backend...")
    headers = {'Content-Type': 'application/json'}
    res = requests.post(BACKEND_API_URL, json=courts, headers=headers)
    
    if res.status_code == 200:
        print("Hoàn tất đẩy dữ liệu!", res.json())
    else:
        print("Lỗi từ Backend:", res.status_code, res.text)

if __name__ == "__main__":
    if GOOGLE_MAPS_API_KEY == "ĐIỀN_API_KEY_CỦA_BẠN_VÀO_ĐÂY":
        print("CẢNH BÁO: Vui lòng thay thế GOOGLE_MAPS_API_KEY thì script mới hoạt động!")
    else:
        all_courts = []
        # Quét lần lượt các tỉnh thành
        for location in LOCATIONS_TO_SCAN:
            courts = crawl_google_maps("Sân Pickleball", location)
            all_courts.extend(courts)
            time.sleep(2) # Nghỉ xíu để Google không chặn
            
        print(f"Tổng cộng đã cào được: {len(all_courts)} sân Pickleball khắp Việt Nam.")
        
        # Loại bỏ trùng lặp nếu có sân bị quét chồng lấn ranh giới
        unique_courts = { c["CourtName"] + c["Address"]: c for c in all_courts }.values()
        
        push_to_backend(list(unique_courts))
