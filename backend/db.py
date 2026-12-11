import sqlite3

DB_PATH = "campusshare.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Students (
            student_id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            department TEXT
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Categories (
            category_id INTEGER PRIMARY KEY AUTOINCREMENT,
            category_name TEXT NOT NULL UNIQUE
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Resources (
            resource_id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            category_id INTEGER NOT NULL,
            isbn TEXT,
            course TEXT,
            semester TEXT,
            department TEXT,
            price REAL DEFAULT 0,
            item_condition TEXT,
            description TEXT,
            image_path TEXT,
            status TEXT DEFAULT 'available',
            FOREIGN KEY (student_id) REFERENCES Students(student_id),
            FOREIGN KEY (category_id) REFERENCES Categories(category_id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Cart (
            cart_id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            resource_id INTEGER NOT NULL,
            UNIQUE (student_id, resource_id),
            FOREIGN KEY (student_id) REFERENCES Students(student_id),
            FOREIGN KEY (resource_id) REFERENCES Resources(resource_id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Requests (
            request_id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            resource_id INTEGER NOT NULL,
            request_type TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            FOREIGN KEY (student_id) REFERENCES Students(student_id),
            FOREIGN KEY (resource_id) REFERENCES Resources(resource_id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS Notifications (
            notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            FOREIGN KEY (student_id) REFERENCES Students(student_id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS FAQ (
            faq_id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL
        )
    """)
    if conn.execute("SELECT COUNT(*) FROM FAQ").fetchone()[0] == 0:
        conn.executemany(
            "INSERT INTO FAQ (question, answer) VALUES (?, ?)",
            [
                ("How do I sell a resource?", "Go to the Sell page, fill in the details and submit."),
                ("How do I request a resource?", "Open the item on the Buy page and click Buy or Borrow request."),
                ("How do I know my request was accepted?", "Check the Request page or your notifications."),
                ("Do I pay online?", "No. Payment and exchange are arranged offline between students."),
            ],
        )

    for cat in ["Books", "Notes", "Projects", "Tools", "Other"]:
        conn.execute("INSERT OR IGNORE INTO Categories (category_name) VALUES (?)", (cat,))
    conn.commit()
    conn.close()