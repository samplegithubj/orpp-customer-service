CREATE DATABASE IF NOT EXISTS orpp_database;
USE orpp_database;

-- Customer entries table
CREATE TABLE IF NOT EXISTS customer_entries (
    id VARCHAR(50) PRIMARY KEY,
    ticket_number INT NOT NULL,
    id_no VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    hq_region VARCHAR(100),
    floor VARCHAR(50),
    department VARCHAR(100),
    person_to_see VARCHAR(255),
    reason_for_visit TEXT,
    time_in TIME,
    time_out TIME,
    date DATE,
    status ENUM('Pending', 'Served', 'Escalated') DEFAULT 'Pending',
    officer_remarks TEXT,
    service_rating INT,
    escalated_department VARCHAR(100),
    escalated_person VARCHAR(255),
    escalation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    firebase_id VARCHAR(100) UNIQUE
);

-- Observations table
CREATE TABLE IF NOT EXISTS observations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    observation_text TEXT NOT NULL,
    date DATE NOT NULL,
    type ENUM('positive', 'improvement', 'issue') NOT NULL,
    created_by VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    firebase_id VARCHAR(100) UNIQUE
);

-- Ticket counters table
CREATE TABLE IF NOT EXISTS ticket_counters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    location VARCHAR(100) NOT NULL,
    used_tickets JSON,
    UNIQUE KEY unique_date_location (date, location)
);

-- Audit history table
CREATE TABLE IF NOT EXISTS audit_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    entry_id VARCHAR(50),
    changed_by VARCHAR(255),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    changes JSON,
    FOREIGN KEY (entry_id) REFERENCES customer_entries(id)
);
