# How to Test the Login (Easy Steps)

You will open **two terminals** and then your **browser**. Follow the order below.

---

## Before you start

- Make sure you are in your project folder (the one that has `package.json` and `auth-proxy.js`).
- If you never ran `npm install` in this project, open a terminal, go to this folder, and run:  
  **`npm install`**  
  Wait until it finishes.

---

## Step 1 — Start your Evidence app (do this first and keep it running)

1. Open **Terminal** (on Mac: Spotlight → type “Terminal” → open it).
2. Go to your project folder. For example type (change the path if your project is elsewhere):  
   **`cd Desktop/evidence_2`**  
   Press Enter.
3. Type:  
   **`npm run dev`**  
   Press Enter.
4. Wait until you see a message like **“Local: http://localhost:3000”** or **“ready”**. This can take 10–30 seconds.
5. **Leave this terminal open.** Do not close it. Do not press Ctrl+C. If you close it, you will see “Evidence app is not running” when you open the browser.

---

## Step 2 — Start the login (auth) proxy

1. Open a **second** Terminal window (new window or new tab in Terminal).
2. Go to the same project folder again:  
   **`cd Desktop/evidence_2`**  
   (Change the path if your project is somewhere else.)  
   Press Enter.
3. Type:  
   **`npm run dev:auth`**  
   Press Enter.
4. You will see **“Waiting for Evidence app on port 3000...”** until the app from Step 1 is ready.  
   Once Evidence is running, you will see **“Auth proxy is running.”** and **“Open in your browser: http://localhost:4000”** and **“Login: evidence / evidence”**.
5. **Leave this terminal open too.**

**Tip:** You can run Step 2 before or after Step 1. If you run it first, it will wait until you start `npm run dev` in the other terminal.

---

## Step 3 — Open the app in your browser with login

1. Open your **web browser** (Chrome, Firefox, Safari, or Edge).
2. Click in the **address bar** (the place at the top where you type websites).
3. Type exactly:  
   **http://localhost:4000**  
   Press Enter.
4. Your browser should show a **small box asking for username and password**.
5. Type:
   - **Username:** `evidence`
   - **Password:** `evidence`
6. Click **Sign in** (or **Log in** / **OK**, depending on the browser).
7. You should see your Evidence app (same as before, but now you had to log in first).

---

## That’s it

- **With login:** always use **http://localhost:4000** (and **both** terminals must be running at the same time).
- **Without login:** **http://localhost:3000** (only when the first terminal is running).

---

## If you see “Evidence app is not running”

This means the app from **Step 1** is not running. Fix it by:

1. Opening a terminal and going to your project folder: `cd Desktop/evidence_2`
2. Running **`npm run dev`**
3. Waiting until it says the app is ready (e.g. “Local: http://localhost:3000”)
4. Leaving that terminal open, then opening **http://localhost:4000** again in your browser

If something else doesn’t work, check:

- Are **both** terminals still running (`npm run dev` and `npm run dev:auth`)?
- Did you type **http://localhost:4000** (with 4000, not 3000)?
- Did you use username **evidence** and password **evidence** (all small letters)?
