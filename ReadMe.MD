# Expense Tracker Web App

A full CRUD web application to record, manage, and monitor expenses.  
Built with **HTML · JavaScript · PHP · MySQL** as per class project guidelines.

---

## Project Structure

```
expense-tracker/
├── index.html      ← Main front-end (all pages in one file)
├── app.js          ← All client-side JavaScript
├── api.php         ← Back-end API (all CRUD endpoints)
├── config.php      ← Database connection settings
├── database.sql    ← SQL schema + seed data
└── README.md       ← This file
```

---

## Setup Instructions

### 1. Requirements
- **XAMPP / WAMP / LAMP** (Apache + PHP 8+ + MySQL)
- Or any PHP-enabled local server

### 2. Database
1. Open **phpMyAdmin** (usually at `http://localhost/phpmyadmin`)
2. Click **Import** → choose `database.sql` → click **Go**
3. This creates the `expense_tracker` database with the `categories` and `expenses` tables.

### 3. Configure Database Connection
Open `config.php` and update:
```php
define('DB_USER', 'root');   // your MySQL username
define('DB_PASS', '');       // your MySQL password
```

### 4. Copy Files
Copy the entire `expense-tracker/` folder into your server's web root:
- **XAMPP:** `C:/xampp/htdocs/expense-tracker/`
- **WAMP:**  `C:/wamp64/www/expense-tracker/`
- **Linux:** `/var/www/html/expense-tracker/`

### 5. Run
Open your browser and go to:
```
http://localhost/expense-tracker/
```

---

## Features

| Feature | Description |
|---------|-------------|
| ➕ Add Expense | Form with title, category, amount, date, notes |
| 👁️ View Expenses | Table with search, category, and date filters |
| ✏️ Edit Expense | Modal form to update any record |
| 🗑️ Delete Expense | Confirmation dialog before deletion |
| 📊 Summary | Total, by-category bars, and monthly bars |
| 🏠 Dashboard | Quick stats and 5 most recent expenses |

---

## Database Design

### `categories` table
| Column | Type | Description |
|--------|------|-------------|
| id | INT UNSIGNED PK | Auto-increment primary key |
| name | VARCHAR(100) UNIQUE | Category name |
| created_at | TIMESTAMP | Record creation time |

### `expenses` table
| Column | Type | Description |
|--------|------|-------------|
| id | INT UNSIGNED PK | Auto-increment primary key |
| title | VARCHAR(150) | Expense name |
| category_id | INT UNSIGNED FK | References categories.id |
| amount | DECIMAL(10,2) | Expense amount |
| expense_date | DATE | Date of expense |
| notes | TEXT NULL | Optional notes |
| created_at | TIMESTAMP | Record creation time |
| updated_at | TIMESTAMP | Last update time |

### Normalization
- Categories are stored in a separate table (1NF → 3NF).
- `expenses.category_id` is a foreign key to `categories.id`.
- No repeated category strings in the expenses table.

---

## API Endpoints (api.php)

| Method | Action | Description |
|--------|--------|-------------|
| GET | `get_categories` | List all categories |
| GET | `get_expenses` | List all expenses (with category name) |
| GET | `get_expense&id=N` | Get single expense |
| GET | `get_summary` | Totals by category and month |
| POST | `add_expense` | Create new expense |
| PUT | `update_expense` | Update existing expense |
| DELETE | `delete_expense&id=N` | Delete expense |

---

## Submission

**Student Name:** *(Your Name Here)*  
**GitHub Repository:** `https://github.com/username/expense-tracker-webapp`  
**Database File:** `database.sql`

---

## Version Control

```bash
# Initialize and push to GitHub
git init
git add .
git commit -m "Initial commit: Expense Tracker Web App"
git branch -M main
git remote add origin https://github.com/username/expense-tracker-webapp.git
git push -u origin main
```