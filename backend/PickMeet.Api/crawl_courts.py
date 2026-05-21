import requests
import json
import time

# Script này cào dữ liệu sân Pickleball từ OpenStreetMap (OSM) sử dụng Overpass API
# dành cho khu vực toàn Việt Nam, sau đó đẩy trực tiếp vào Backend (PickMeet.Api).

OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Truy vấn Overpass QL lấy tất cả các node/way/relation có sport=pickleball trong phạm vi Việt Nam
OVERPASS_QUERY = """
[out:json][timeout:25];
area["name"="Việt Nam"]->.searchArea;
(
  node["sport"="pickleball"](area.searchArea);
  way["sport"="pickleball"](area.searchArea);
  relation["sport"="pickleball"](area.searchArea);
);
out center;
"""

# Điền URL của Backend của bạn vào đây (ví dụ: localhost:5100)
BACKEND_API_URL = "http://localhost:65453/api/Court/bulk-insert"

def crawl_courts():
    print("Đang cào dữ liệu sân Pickleball ở Việt Nam từ OpenStreetMap...")
    response = requests.post(OVERPASS_URL, data={'data': OVERPASS_QUERY})
    
    if response.status_code != 200:
        print("Lỗi khi kết nối Overpass API:", response.status_code)
        return []
        
    data = response.json()
    elements = data.get('elements', [])
    
    courts_to_insert = []
    
    for element in elements:
        name = element.get('tags', {}).get('name', 'Sân Pickleball chưa rõ tên')
        
        # Nếu là way hay relation, nó sẽ trả về thêm center, nếu node thì lấy lat, lon 
        if element['type'] == 'node':
            lat = element.get('lat')
            lon = element.get('lon')
        else:
            lat = element.get('center', {}).get('lat')
            lon = element.get('center', {}).get('lon')
            
        # Optional: trích xuất thêm địa chỉ nếu có
        address = element.get('tags', {}).get('addr:full', '')
        if not address:
            street = element.get('tags', {}).get('addr:street', '')
            city = element.get('tags', {}).get('addr:city', '')
            address = f"{street}, {city}".strip(', ')
        
        if not address:
            address = "Việt Nam" # Giá trị mặc định
            
        if lat and lon:
            courts_to_insert.append({
                "CourtName": name,
                "Address": address,
                "Lat": float(lat),
                "Lng": float(lon)
            })

    print(f"Đã tìm thấy {len(courts_to_insert)} sân từ OSM.")
    return courts_to_insert

def push_to_backend(courts):
    if not courts:
        print("Không có dữ liệu sân để đẩy.")
        return
        
    print(f"Đang đẩy dữ liệu {len(courts)} sân tới Backend ({BACKEND_API_URL})...")
    
    headers = {
        'Content-Type': 'application/json'
    }
    
    response = requests.post(BACKEND_API_URL, json=courts, headers=headers)
    
    if response.status_code == 200:
        print("Đã đẩy dữ liệu sân thành công vào cơ sở dữ liệu!")
        res_data = response.json()
        print("Kết quả:", res_data)
    else:
        print(f"Lỗi khi đẩy dữ liệu! Status Code: {response.status_code}")
        print(response.text)

if __name__ == "__main__":
    courts_data = crawl_courts()
    
    # Do Pickleball trên OpenStreetMap có thể chưa phong phú tại VN, 
    # chúng ta có thể chèn thêm vài dữ liệu mẫu tự cào giả lập (Mock/Seeds) 
    # để chắc chắn bạn có cái xem trên bản đồ nếu OSM trống trải.
    if len(courts_data) < 5:
        print("Chèn thêm một số dữ liệu mẫu (Sân ở TP.HCM và Hà Nội) vì trên OSM chưa có nhiều sân...")
        courts_data.extend([
            {"CourtName": "Sân Pickleball Kỳ Hòa", "Address": "Quận 10, TP.HCM", "Lat": 10.776, "Lng": 106.669},
            {"CourtName": "Sân Pickleball D-Town", "Address": "Quận 7, TP.HCM", "Lat": 10.732, "Lng": 106.702},
            {"CourtName": "Sân Thể thao Q2 Pickleball", "Address": "Thảo Điền, Quận 2, TP.HCM", "Lat": 10.803, "Lng": 106.735},
            {"CourtName": "Sân Pickleball Hà Nội Club", "Address": "Tây Hồ, Hà Nội", "Lat": 21.054, "Lng": 105.836},
            {"CourtName": "Sân Thể Thao Thanh Xuân Pickle", "Address": "Thanh Xuân, Hà Nội", "Lat": 20.993, "Lng": 105.812},
        ])
    
    push_to_backend(courts_data)
