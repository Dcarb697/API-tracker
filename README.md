# API Status Monitor

A web application designed to monitor the uptime and response times of various APIs in real-time. It features a high-contrast dark theme, interactive response time charting, and the ability to dynamically add or remove monitored endpoints.

## Features

- **Multi-Language Architecture:** High-performance target API built in Rust, asynchronous monitoring backend in Python (FastAPI), and a lightweight vanilla JavaScript frontend.
- **Real-Time Visualization:** Interactive line chart tracking response times over a rolling 20-point window.
- **Dynamic Management:** Add or remove APIs directly from the web interface.
- **Persistent Storage:** Custom API targets are saved to a local JSON file for persistence.
- **High-Contrast Dark Theme:** Designed for readability and low eye strain.
- **Cross-Platform:** Runs natively on Windows, Linux, macOS, and Android (via Termux).

## Prerequisites

Before running the project, have the following software installed on your system:

1. **Git** (for cloning the repository)
2. **Python 3.8 or higher** 
3. (Optional) **Rust** (including Cargo) - Install via [rustup.rs](https://rustup.rs/)

## Installation and Setup

### Windows

1. Open PowerShell or Command Prompt.
2. Clone the repository and navigate into the directory:
   ```powershell
   git clone https://github.com/Dcarb697/API-tracker
   cd RUST_API_JS_WEBSITE
   ```
3. Set up the Python virtual environment:
   ```powershell
   python -m venv .venv
   .venv\Scripts\activate
   pip install fastapi uvicorn httpx
   ```

### Linux and macOS

1. Open your terminal.
2. Clone the repository and navigate into the directory:
   ```bash
   git clone https://github.com/Dcarb697/API-tracker
   cd RUST_API_JS_WEBSITE
   ```
3. Set up the Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install fastapi uvicorn httpx
   ```

### Android (via Termux)

To run this on an Android device, you will need the **Termux** app (preferably from F-Droid).

1. Open Termux and update your packages:
   ```bash
   pkg update && pkg upgrade
   ```
2. Install Python, Rust, and required build tools:
   ```bash
   pkg install python rust binutils
   ```
3. Clone the repository and navigate into the directory:
   ```bash
   git clone https://github.com/Dcarb697/API-tracker
   cd RUST_API_JS_WEBSITE
   ```
4. Set up the Python virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install fastapi uvicorn httpx
   ```

## Running the Application

This project requires running two separate servers simultaneously. Open two separate terminal windows or tabs (Unless you don't want to use the Rust mock API).

### (Optional) Terminal 1: The Rust Target API
This starts the mock REST API that will be monitored.

```bash
cd rust-rest-api
cargo run
```
*The Rust server will start on `http://localhost:3000`.*

### Terminal 2: The Python Monitor and Web Server
This starts the monitoring backend and serves the frontend. (Ensure your Python virtual environment is activated).

```bash
# Navigate into the monitor folder
cd monitor

# Start the server
uvicorn main:app --reload
```
*The Python server will start on `http://localhost:8000`.*

## Usage

1. Open your web browser and navigate to `http://localhost:8000`.
2. The dashboard will automatically ping the default APIs (including the local Rust API) and display their status.
3. **To add an API:** Enter a Service Name and URL in the top form and click "Add". The chart and table will update immediately.
4. **To remove an API:** Click the trashcan icon next to any service in the table.
5. **To view history:** The chart will update every 30 seconds, maintaining a rolling history of the last 20 checks.