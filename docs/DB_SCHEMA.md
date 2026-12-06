# CampusShare Database Schema

Database name: campusshare

| Table | Fields |
|-------|--------|
| Students | student_id, name, email, password_hash, department |
| Resources | resource_id, student_id, title, category_id, isbn, course, semester, department, price, condition, description, image_path, status |
| Categories | category_id, category_name |
| Cart | cart_id, student_id, resource_id |
| Requests | request_id, student_id, resource_id, request_type, status |
| Notifications | notification_id, student_id, message, is_read |
| FAQ | faq_id, question, answer |

## Rules
- Owner: Database (Member 3). Field names here must match the API contract and backend code exactly.
- Images are stored as files on the server. Only the file path goes in image_path.
- Passwords are never stored as plain text, only as password_hash.
