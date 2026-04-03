# Product Requirements Document
## Simple Personal Finance App

**Version:** 1.0  
**Date:** 2026-03-31  
**Status:** Draft

---

## 1. Overview

A lightweight, browser-based personal finance application that helps individuals track their income and expenses without requiring any account registration, backend server, or complex setup. All data is stored locally in the user's browser.

---

## 2. Goals

- Allow users to record and view their financial transactions quickly
- Provide a clear snapshot of current balance and monthly cash flow
- Keep the experience fast, simple, and friction-free

---

## 3. Non-Goals

The following are explicitly out of scope for v1.0:

- User authentication or accounts
- Bank/card sync or third-party API integrations
- Charts, graphs, or data visualizations
- Budget planning or savings goals
- Recurring/scheduled transactions
- Multi-currency support
- Data export (CSV, PDF, etc.)
- Mobile app (iOS/Android)

---

## 4. Users

**Target user:** An individual who wants a dead-simple way to log and review their personal income and expenses without signing up for anything.

---

## 5. Features

### 5.1 Dashboard

- Displays **current balance** (total income minus total expenses)
- Displays **monthly summary**: total income and total expenses for the current month
- Shows a **recent transactions list** (all transactions, newest first)

### 5.2 Add Transaction

- A simple form with the following fields:
  | Field      | Type        | Required | Notes                          |
  |------------|-------------|----------|--------------------------------|
  | Type       | Toggle      | Yes      | Income or Expense              |
  | Amount     | Number      | Yes      | Positive numbers only          |
  | Category   | Dropdown    | Yes      | Selected from a fixed list     |
  | Date       | Date picker | Yes      | Defaults to today              |
  | Note       | Text        | No       | Short optional description     |

- On submit, the transaction is saved and the dashboard updates immediately

### 5.3 Categories

Fixed, non-editable list:

**Income:** Salary, Freelance, Gift, Other Income  
**Expense:** Food, Rent, Transport, Utilities, Entertainment, Health, Shopping, Other Expense

### 5.4 Delete Transaction

- Each transaction in the list has a delete button
- Clicking delete removes the transaction immediately (no confirmation dialog)

---

## 6. Data Storage

- All data is persisted in **browser localStorage**
- No data leaves the user's device
- Data persists across page refreshes and browser restarts
- Clearing browser data / localStorage will erase all transactions

---

## 7. Tech Stack

| Layer    | Choice               | Reason                          |
|----------|----------------------|---------------------------------|
| Frontend | HTML + CSS + Vanilla JS | No build step, no dependencies |
| Storage  | localStorage         | No backend needed               |
| Styling  | Custom CSS           | Minimal and lightweight         |

The entire application will be delivered as a small set of static files (HTML, CSS, JS) that can be opened directly in a browser.

---

## 8. UX Principles

- **Minimal UI:** Only show what is needed
- **No loading states:** All operations are instant (localStorage is synchronous)
- **Mobile-friendly:** Responsive layout that works on both desktop and mobile browsers
- **No onboarding:** App is immediately usable on first open

---

## 9. Screens / Layout

```
+-----------------------------------------------+
|  Personal Finance                              |
+-----------------------------------------------+
|  Balance: $2,450.00                           |
|  This month: +$3,000  /  -$550               |
+-----------------------------------------------+
|  [ Add Transaction Form ]                     |
|  Type: [Income | Expense]                     |
|  Amount: [        ]  Category: [        ]     |
|  Date:   [        ]  Note:     [        ]     |
|                            [ Add ]            |
+-----------------------------------------------+
|  Transactions                                 |
|  ------------------------------------------- |
|  Mar 30  Salary       +$3,000   [x]          |
|  Mar 28  Food          -$45     [x]          |
|  Mar 25  Transport     -$20     [x]          |
|  ...                                         |
+-----------------------------------------------+
```

---

## 10. Success Criteria

- User can add an income or expense transaction in under 10 seconds
- Balance and monthly summary update immediately after any change
- Application works fully offline
- No errors on first load (no setup required)

---

## 11. Decisions

1. **Delete confirmation:** Yes — a "Are you sure?" browser confirm dialog before deleting a transaction.
2. **Long transaction lists:** Paginated — show 10 transactions per page with Previous / Next controls.
3. **Filtering:** Yes — filter transactions by month and by category (dropdowns above the list).
