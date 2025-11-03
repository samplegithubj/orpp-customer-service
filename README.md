# 🟦 ORPP Customer Service Feedback System

A digital **customer service feedback kiosk** designed for the **Office of the Registrar of Political Parties (ORPP)**.  
The system enables visitors to provide structured, real-time feedback on services received — with **Firestore integration**, **offline capability**, and **intelligent form validation** for enhanced user experience and data reliability.

---

## 🏛️ Overview

The **ORPP Customer Service Feedback System** is an interactive kiosk-style web application that captures visitor experiences at service desks.  
It provides a modern, paperless solution for collecting feedback, ensuring that all submissions are instantly available for reporting and analysis through the **Admin Dashboard**.

This initiative supports **public service modernization goals** by promoting **transparency**, **efficiency**, and **data-driven service improvement**.

---

## ✨ Key Features

- 🖊️ **Digital Feedback Form** — Collects visitor details, service category, ratings, and comments.  
- ⚙️ **Firestore Integration** — Securely stores feedback records in Google Cloud Firestore.  
- 🌐 **Offline Support (PWA)** — Continues working seamlessly without internet; data syncs automatically when back online.  
- 🧠 **Smart Validation** — Ensures all critical fields (like rating and comments) are filled before submission.  
- ✍️ **Signature Verification** — Matches typed names with drawn signatures for authenticity.  
- 🕒 **Auto Timestamping** — Automatically captures submission date and time.  
- 📊 **Admin Dashboard** — Displays real-time analytics, charts, and detailed reports.  
- 💾 **IndexedDB Backup** — Keeps unsent data locally during network outages.  

---

## 🧰 Technologies Used

| Category | Technology |
|-----------|-------------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Backend** | Firebase Firestore |
| **Offline Support** | Service Workers, IndexedDB |
| **Data Visualization** | Chart.js |
| **Hosting** | Firebase Hosting |
| **Automation** | Firebase Cloud Functions |

---

## 🗂️ Project Structure
orpp-customer-service/
│
├── assets/ # Logos and images (ORPP logo, coat of arms)
├── scripts/ # Core application scripts
│ ├── utils.js # Shared functions (debounce, validation, Firestore helpers)
│ ├── charts.js # Admin dashboard chart logic
│ └── docx.min.js # Document export support
│
├── styles.css # Main styling (responsive + kiosk UI)
├── index.html # Feedback kiosk interface
├── admin.html # Admin dashboard interface
├── sw.js # Service Worker for offline caching
│
├── firebase.json # Firebase hosting configuration
├── .firebaserc # Firebase project reference
├── functions/ # Cloud Functions directory
│ ├── index.js # Cloud trigger logic (email notifications, syncs)
│ └── package.json # Cloud Functions dependencies
│
└── README.md # Project documentation (this file)
