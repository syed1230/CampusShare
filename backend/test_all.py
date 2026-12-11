import requests

BASE = "http://127.0.0.1:5000"
owner = requests.Session()   # acts like the seller's browser
buyer = requests.Session()   # acts like the buyer's browser


def check(title, r, expected):
    ok = r.status_code == expected
    print(f"{'✅' if ok else '❌'} {title}  (got {r.status_code}, expected {expected})")
    if not ok:
        print("   ->", r.text)
    return r


# 1. Register both students (409 is fine if they already exist)
r = owner.post(f"{BASE}/api/register", json={"name": "Test Student", "email": "test@gmail.com", "password": "123456", "department": "CSE"})
check("Register owner", r, 201 if r.status_code == 201 else 409)
r = buyer.post(f"{BASE}/api/register", json={"name": "Priya", "email": "priya@gmail.com", "password": "123456", "department": "CSE"})
check("Register buyer", r, 201 if r.status_code == 201 else 409)

# 2. Login
check("Login owner", owner.post(f"{BASE}/api/login", json={"email": "test@gmail.com", "password": "123456"}), 200)
check("Login buyer", buyer.post(f"{BASE}/api/login", json={"email": "priya@gmail.com", "password": "123456"}), 200)
check("Wrong password rejected", requests.post(f"{BASE}/api/login", json={"email": "test@gmail.com", "password": "wrong"}), 401)

# 3. Owner sells an item
r = check("Owner lists a resource", owner.post(f"{BASE}/api/resources", json={
    "title": "DBMS Textbook", "category": "Books", "isbn": "9780073523323", "price": 200,
    "condition": "Used", "description": "Good condition", "department": "CSE",
    "course": "DBMS", "semester": "5"}), 201)
resource_id = r.json().get("resource_id")

# 4. Buyer searches
check("Search resources", buyer.get(f"{BASE}/api/resources", params={"q": "DBMS", "max_price": 300}), 200)

# 5. Cart
check("Buyer adds to cart", buyer.post(f"{BASE}/api/cart", json={"resource_id": resource_id}), 201)
check("Duplicate cart add rejected", buyer.post(f"{BASE}/api/cart", json={"resource_id": resource_id}), 409)
check("Owner can't add own item", owner.post(f"{BASE}/api/cart", json={"resource_id": resource_id}), 400)
r = check("View cart", buyer.get(f"{BASE}/api/cart"), 200)
items = r.json()["data"]["items"]
print("   cart total:", r.json()["data"]["total"])
check("Remove from cart", buyer.delete(f"{BASE}/api/cart/{items[-1]['cart_id']}"), 200)

# 6. Requests
r = check("Buyer sends borrow request", buyer.post(f"{BASE}/api/requests", json={"resource_id": resource_id, "request_type": "borrow"}), 201)
request_id = r.json().get("request_id")
check("Owner sees received requests", owner.get(f"{BASE}/api/requests"), 200)
check("Buyer can't accept own request", buyer.put(f"{BASE}/api/requests/{request_id}", json={"status": "accepted"}), 403)
check("Owner accepts request", owner.put(f"{BASE}/api/requests/{request_id}", json={"status": "accepted"}), 200)
check("Owner completes request", owner.put(f"{BASE}/api/requests/{request_id}", json={"status": "completed"}), 200)

# 7. Account, Home, FAQ
r = check("Account (owner)", owner.get(f"{BASE}/api/account"), 200)
print("   my listings:", len(r.json()["data"]["listings"]))
check("Account needs login", requests.get(f"{BASE}/api/account"), 401)
r = check("Home data", requests.get(f"{BASE}/api/home"), 200)
print("   categories:", len(r.json()["data"]["categories"]))
r = check("FAQ list", requests.get(f"{BASE}/api/faq"), 200)
print("   faq items:", len(r.json()["data"]))

# 8. Image upload
import base64
tiny_png = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
)
r = check("Owner uploads image", owner.post(
    f"{BASE}/api/resources/{resource_id}/image",
    files={"image": ("test.png", tiny_png, "image/png")}), 201)
image_path = r.json().get("image_path")
check("Image is viewable", requests.get(f"{BASE}{image_path}"), 200)
check("Buyer can't upload to owner's item", buyer.post(
    f"{BASE}/api/resources/{resource_id}/image",
    files={"image": ("test.png", tiny_png, "image/png")}), 403)
check("Wrong file type rejected", owner.post(
    f"{BASE}/api/resources/{resource_id}/image",
    files={"image": ("test.txt", b"hello", "text/plain")}), 400)

print("\nDone! Every line should start with ✅")