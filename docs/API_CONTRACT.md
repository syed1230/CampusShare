# CampusShare API Contract

Base URL (development): http://127.0.0.1:5000
All responses are JSON: {"success": true/false, "message": "...", "data": ...}

| # | Endpoint | Method | Frontend sends | Returns |
|---|----------|--------|----------------|---------|
| 1 | /api/register | POST | name, email, password, department | success, message |
| 2 | /api/login | POST | email, password | success, student_id, name |
| 3 | /api/logout | POST | nothing | success |
| 4 | /api/home | GET | nothing | categories, featured resources, counts |
| 5 | /api/resources | GET | ?dept=&semester=&course=&category=&max_price=&q= | list of resources |
| 6 | /api/resources/<id> | GET | nothing | one resource's details |
| 7 | /api/resources | POST | title, category, isbn, price, condition, description, department, course, semester, image | success, resource_id |
| 8 | /api/cart | GET | nothing | cart items and total |
| 9 | /api/cart | POST | resource_id | success |
| 10 | /api/cart/<id> | DELETE | nothing | success |
| 11 | /api/requests | POST | resource_id, request_type (buy/borrow) | success |
| 12 | /api/requests | GET | nothing | requests sent and received |
| 13 | /api/requests/<id> | PUT | status (accepted/rejected/completed) | success |
| 14 | /api/account | GET | nothing | profile and my listings |
| 15 | /api/faq | GET | nothing | list of Q&A |

## Rules
- Owner: Backend (Seo). Any change to an endpoint must be announced to the group first, then updated here.
- Frontend must call these exact URLs and field names.
