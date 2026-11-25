# AquaSense Zambia — Full User Guide

---

## What is AquaSense?

AquaSense Zambia is a smart farm management system built specifically for small-scale tilapia farmers in Zambia. It runs in a web browser on any phone, tablet or computer with an internet connection.

The system helps you:

- **Monitor water quality** and get instant warnings when something is wrong
- **Plan feeding** automatically based on your fish size, water temperature and oxygen levels
- **Track fish growth** against a model and predict your harvest date
- **Manage money** — costs, sales, profit and break-even price per kilogram
- **Get AI advice** that knows your actual pond readings, batch size and costs
- **Analyse photos** of sick fish, pond water or a new pond site
- **Buy and sell** fish, fingerlings, feed and equipment on the marketplace
- **Receive email alerts** the moment a pond reading reaches a danger level

AquaSense does not require sensors. You can use it with nothing more than a thermometer and a Secchi disk. Everything is logged manually through a simple form, and the system works out the rest.

---

## System Requirements

| To use the app | You need |
|---|---|
| Any device | A modern browser (Chrome, Firefox, Safari, Edge) |
| Internet | Required — the app connects to Supabase cloud |
| Email | To create an account and receive alerts |

---

## 1. Creating an Account

1. Open the app in your browser.
2. Click **Create an account**.
3. Enter your full name, WhatsApp number, email and a password (at least 6 characters).
4. Click **Create account**. You will be signed in immediately.

---

## 2. Settings — Personalise Your Account

Go to **Settings** in the left sidebar. There are four tabs.

### Profile tab
- Upload a **profile photo** — tap the camera icon on your avatar.
- Set your **full name**, **phone number**, **province** and **district**.
- Write a short **bio** that appears on your marketplace listings.

### My farm tab

| Field | What it does |
|---|---|
| Farmer type | Smallholder, commercial, cooperative or hobbyist |
| Years farming fish | The AI calibrates advice depth to your experience |
| Primary market | Local market, restaurant, contract, self-consumption or export |
| Preferred feed brand | Pre-fills your feed log forms |
| Nearest market town | The AI uses this for transport cost and pricing advice |
| App language | English now; Bemba and Nyanja coming soon |
| Farm location | Pin your farm on the map for local weather forecasts |

### Notifications tab
- **Urgent alert emails** — sent immediately when a pond hits a danger level.
- **Morning checklist email** — a daily summary of missed checks, overdue sampling and open tasks.
- **Preferred checklist time** — choose between 05:00 and 10:00 Zambia time.

### Account tab
- View account details and member-since date.
- Send yourself a **password reset link**.
- **Sign out**.

---

## 3. Adding Your First Pond

Go to **My ponds** then click **Add pond**.

| Field | What to enter |
|---|---|
| Pond name | Any name, e.g. "Pond A" |
| Surface area (m2) | Length times width, e.g. 10 x 10 = 100 m2 |
| Average water depth (m) | Aim for 1.0 to 1.5 m |
| Pond lining | Earthen, liner or concrete |
| Liner installed on / guarantee | The system warns you before the guarantee expires |
| Water source | Borehole is best |
| Aeration | None, splash pipe or mechanical |
| Feeding point | Tick if you feed from one fixed spot |
| Pond location | Search or tap the map to drop a pin |

---

## 4. The Six Pond Tabs

### Overview tab
- Latest water quality readings with colour-coded safe / caution / danger tiles
- Oxygen crash risk score for the next 24 hours using live weather
- Pond design check: depth, stocking density, liner status
- Active batch summary: average weight, fish alive, days to harvest

### Water tab

Log a reading by filling in only what you measured. Tick "Fish are gulping at the surface" even without an oxygen meter. Click **Save and check** — the system evaluates the reading instantly.

**Safe ranges for tilapia:**

| Parameter | Safe range |
|---|---|
| Temperature | 25 to 32 degrees C |
| Dissolved oxygen | 5 mg/L or more |
| pH | 6.5 to 9.0 |
| Ammonia TAN | Under 1.0 mg/L |
| Secchi disk | 25 to 60 cm |

The trend chart shows 90 days of data for any parameter. The green band is the safe range.

### Feeding tab

The system calculates which feed type, how many kg per day and how many meals based on your latest sampling and water reading.

Feed is automatically reduced or stopped when:
- Water is below 20 degrees C
- Oxygen is below 3 mg/L
- Fish are at the surface
- Ammonia is dangerous

Log each feeding by selecting the type, entering the amount in kg and the cost.

### Growth tab

**Start a stocking batch:** Enter batch name, stocking date, fingerling count, start weight, cost per fingerling and target harvest weight.

**Sample fish every 2 weeks:** Catch 10 random fish, weigh each in grams, type the weights separated by spaces. The system updates your growth curve and harvest date estimate.

**Record dead fish:** Enter the count and likely cause. The system tracks your survival rate.

**Close a batch** when harvesting is done. All data is kept in the past batches table.

### Money tab

Tracks all costs and revenue for the active batch.

Costs tracked automatically: fingerlings and feed.
Costs you add: labour, liner, transport, electricity, medication, equipment, water, other.

Record sales with date, weight (kg), fish count, price per kg and buyer name.

Key numbers shown: total cost, revenue, profit, ROI, cost per kg, break-even price and market median.

### Pond Settings tab

- Edit pond details at any time.
- Copy the **sensor curl command** to connect an IoT device using the pond's unique device key.
- Archive or delete the pond.

---

## 5. AI Advisor

Go to **AI advisor** in the sidebar.

The advisor knows your ponds, latest readings, batch data, costs and your farmer profile. Ask anything in plain English.

Example questions:
- Is my pond safe today?
- How much should I feed today?
- Why are my fish gulping at the surface?
- When should I harvest?
- How can I lower my cost per kg?
- My fish have red patches — what should I do?

Select a specific pond from the dropdown for pond-specific answers. Select Whole farm for general questions. The advisor remembers the last 8 messages. Click the bin icon to clear the conversation.

AI guidance is not a substitute for your Department of Fisheries extension officer.

---

## 6. Photo Analysis

Go to **Photo analysis** in the sidebar.

Upload a photo and choose the analysis type:

| Type | What to photograph |
|---|---|
| Fish health | A sick or dead fish — show skin, fins and gills |
| Pond water | The pond surface or water in a clear glass |
| Fish size | A fish next to your hand or a ruler |
| Pond site | A wide shot of a place you are considering for a pond |

Link the photo to a pond so the AI also sees your latest water readings. Add a note describing what you noticed.

The result shows severity, what the AI sees, possible causes, ordered action steps and an Add to tasks button.

---

## 7. AI Insights

Go to **AI insights** in the sidebar.

Select a pond and click **Analyse pond**. The system generates:
- A pond health score from 0 to 100
- An oxygen crash risk forecast for the next 24 hours
- Up to 4 priorities with urgency (today / this week / this month)
- A 7-day action plan you can add to tasks in one click
- A market outlook with the current median fish price
- 14-day water statistics with trends and out-of-range percentages

---

## 8. Site Advisor

Go to **Site advisor** in the sidebar.

Drop a pin on the map and click **Analyse this site**. The system reads OpenStreetMap and elevation data and scores the site out of 100:

| Check | What it looks for |
|---|---|
| Shade from trees | No mapped trees or forest within 30 to 40 m |
| Elevated ground | Site higher than the land around it |
| Flood path | No mapped stream within 50 m |
| Water availability | Surface water mapped within 500 m |
| Road access | Mapped road within 300 m |

75 or above is a good site. Below 50, consider a different location. Always confirm on foot before digging.

After analysis, click **Create a pond here** to open the pond form with coordinates pre-filled.

---

## 9. Market

Go to **Market** in the sidebar.

Browse listings by type, category, province or keyword. Switch between list and map view. Click Nearest first to sort by your location.

Tap any listing to contact the seller by WhatsApp, phone or email inquiry.

The **live tilapia price index** is built from real listings on the platform. It shows the median price per kg across Zambia and by province.

To post a listing, click **Post listing** and choose selling, wanted or business directory. Add price, quantity, province, phone and an optional map location.

---

## 10. Learn

Go to **Learn** in the sidebar.

Ten practical lessons on pond sites, liners, oxygen, temperature, feeding, sampling, water sources, the Secchi disk, fish health and farm economics. Search by keyword or filter by category. Each lesson has an Ask the AI advisor button at the bottom.

---

## 11. Farm Tools

Go to **Tools** in the sidebar.

| Calculator | What it does |
|---|---|
| Stocking | Safe fingerling count for your pond and aeration type |
| Liner size | Sheet dimensions and area, with optional cost |
| Water change | How much water to replace for safe ammonia |
| Feed | Daily ration and meal size for any fish weight and count |
| Profit | Full cycle profit estimate |

---

## 12. Tasks

Go to **Tasks** in the sidebar.

Tasks are created by the system (from danger readings), by AI (from insights plans and photo analysis) or by you manually. Overdue tasks appear in red. Tick to complete. Click the bin to delete.

---

## 13. Alerts

Go to **Alerts** in the sidebar.

Alerts are raised automatically when a water reading goes outside the safe range. Danger-level alerts trigger an immediate email. The red badge in the sidebar shows how many are open. Click Resolve when the problem is fixed.

---

## 14. IoT Sensor Connection (Optional)

In any pond's **Settings tab**, copy the curl command. Your sensor sends a POST request to the edge function URL with the pond's device key in the header. Any combination of temperature, oxygen, pH, ammonia, Secchi and fish surfacing can be sent. The system processes it exactly like a manual reading.

---

## 15. Running AquaSense on Another PC

The database and edge functions live on Supabase and are always available online. To run the frontend on a different computer:

### Install on the new machine
- Node.js v18 or later from https://nodejs.org

### Copy the project

On the original machine:
```
cd ~/Documents
zip -r aquasense.zip aquasense --exclude "aquasense/node_modules/*"
```
Copy aquasense.zip to the new machine by USB, Google Drive or any file transfer.

### On the new machine

Unzip and install:
```
cd ~/Documents
unzip aquasense.zip
cd aquasense
npm install
```

Create a file called `.env` in the project root:
```
VITE_SUPABASE_URL=https://cseueqebbfughnfcouic.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzZXVlcWViYmZ1Z2huZmNvdWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwNzI1MjgsImV4cCI6MjExMDY0ODUyOH0.rVjzjE9jpt_G9VtY5ZiQOYUg2rrynCrEDo2URfNv_J0
```

Start the app:
```
npm run dev
```

Open http://localhost:5173 in your browser. Log in with your existing account. All ponds and data are shared because every device connects to the same Supabase project.

### Deploying to production (no npm needed, any browser)

Build the app:
```
npm run build
```

This creates a dist/ folder. Deploy it to any static host:

**Netlify (easiest):** Go to https://netlify.com/drop and drag the dist/ folder onto the page. You get a public URL immediately.

**Vercel:**
```
npx vercel --prod
```

**Cloudflare Pages:** Connect your GitHub repository. Set build command to `npm run build` and output directory to `dist`.

On all platforms, add these two environment variables in the platform dashboard:
```
VITE_SUPABASE_URL = https://cseueqebbfughnfcouic.supabase.co
VITE_SUPABASE_ANON_KEY = (the key above)
```

Once deployed, any farmer with the URL can use the app from their phone browser with no installation.

---

## Quick Reference

| What you want to do | Where to go |
|---|---|
| Check if ponds are OK right now | Dashboard |
| Log a water reading | Ponds then pond then Water tab |
| See today's feed plan | Ponds then pond then Feeding tab |
| Record fish weights | Ponds then pond then Growth tab |
| Record a sale | Ponds then pond then Money tab |
| Ask the AI a question | AI advisor |
| Analyse a fish or water photo | Photo analysis |
| Get a 7-day plan | AI insights |
| Check a new pond location | Site advisor |
| Buy or sell fish / feed | Market |
| Read farming guides | Learn |
| Run a quick calculation | Tools |
| See all reminders | Tasks |
| See water quality warnings | Alerts |
| Update your personal details | Settings |

---

## Support

Supabase dashboard: https://supabase.com/dashboard/project/cseueqebbfughnfcouic

For farming advice, contact your Department of Fisheries extension officer in your district.

---

*AquaSense Zambia — built for small-scale fish farmers.*
