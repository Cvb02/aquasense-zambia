# Requirements Document

## Introduction

This document covers seven targeted enhancements to the AquaSense Zambia aquaculture management app. The changes span data model updates (feed cost separation, feed stock inventory), new pages (Reports, Farm Finances), UI improvements (alert colouring, visual depth, AI disclaimers), and a mandatory feed-stock deduction workflow. The app is built on React + TypeScript + Vite, Tailwind CSS v4, Supabase (Postgres + Auth + Edge Functions), React Query, Recharts, and React Router v6.

## Glossary

- **Feed_Log**: A record of a single feeding event stored in the `feed_logs` table, capturing the pond, batch, timestamp, feed type, and quantity fed.
- **Feed_Cost_Entry**: A record linking a cost amount and cost-per-kg to a specific Feed_Log or directly to a batch, stored separately from the feeding action itself.
- **Feed_Stock**: An inventory record for a quantity of feed of a given type held by the farm, stored in the `feed_stock` table.
- **Feed_Stock_Entry**: A record of feed purchased and added to the Feed_Stock (a stock-in event).
- **Deduction**: An automatic reduction of a Feed_Stock record's remaining quantity when a Feed_Log is saved.
- **AI_Feature**: Any page or component that calls an AI Edge Function — specifically the AI Advisor (`/advisor`), Photo Analysis (`/image-lab`), and AI Insights (`/insights`).
- **Disclaimer**: A persistent, non-dismissible notice informing the user that AI outputs are advisory only and not a substitute for professional advice.
- **Reports_Page**: A new `/reports` route that lets users generate and print structured summaries of pond, batch, and financial data.
- **Finance_Page**: A new `/finance` route that aggregates all expenses and sales across all ponds and batches in one view.
- **Alert_Tile**: The "Open Alerts" stat tile on the Dashboard.
- **Dashboard**: The page rendered at the `/` route in `src/pages/Dashboard.tsx`.
- **System**: The AquaSense Zambia web application as a whole.
- **FeedTab**: The feed management tab within the Pond Detail page (`src/pages/pond/FeedTab.tsx`).
- **FinanceTab**: The finance tab within the Pond Detail page (`src/pages/pond/FinanceTab.tsx`).

---

## Requirements

### Requirement 1: Decouple Feed Logging from Feed Cost

**User Story:** As a farmer, I want to record a feeding event without being forced to enter a cost at the same time, so that I can log feedings quickly in the field and enter costs separately when I have the invoice.

#### Acceptance Criteria

1. THE Feed_Log record SHALL store feed type, quantity (kg), pond, batch, and timestamp — with no cost field on the record itself.
2. WHEN a user submits a feeding log form in FeedTab, THE System SHALL save the Feed_Log without requiring a cost input on the same form.
3. THE Feed_Cost_Entry record SHALL reference a batch and a date, store amount (ZMW) and cost_per_kg (ZMW/kg), and be persisted in its own database table (`feed_cost_entries`).
4. WHEN a user opens the FinanceTab or a dedicated cost-entry section, THE System SHALL present a form to add a Feed_Cost_Entry for the active batch.
5. THE System SHALL continue to include feed costs in batch profit and ROI calculations by summing all Feed_Cost_Entry records for the batch.
6. IF a Feed_Log is deleted, THEN THE System SHALL NOT automatically delete any Feed_Cost_Entry records linked to the same batch.

---

### Requirement 2: AI Disclaimer on All AI-Powered Features

**User Story:** As a user, I want to see a clear disclaimer whenever I use AI features, so that I understand the AI's outputs are guidance and I should still consult a professional for serious issues.

#### Acceptance Criteria

1. THE System SHALL render a Disclaimer on the AI Advisor page (`/advisor`) in a visually distinct, persistent notice component.
2. THE System SHALL render a Disclaimer on the Photo Analysis page (`/image-lab`) in a visually distinct, persistent notice component.
3. THE System SHALL render a Disclaimer on the AI Insights page (`/insights`) in a visually distinct, persistent notice component.
4. WHILE an AI_Feature page is displayed, THE System SHALL keep the Disclaimer visible without requiring user interaction to reveal it.
5. THE Disclaimer text SHALL state that AI outputs are advisory only and are not a substitute for advice from a qualified fisheries extension officer or veterinarian.
6. IF an AI_Feature produces a result labelled "severe" or "danger", THEN THE System SHALL render an additional inline notice directing the user to contact their Department of Fisheries extension officer.

---

### Requirement 3: Printable Reports Page

**User Story:** As a farmer, I want to generate printable reports of my pond performance and finances, so that I can share records with extension officers, buyers, or financial institutions.

#### Acceptance Criteria

1. THE System SHALL provide a Reports_Page accessible via a `/reports` route and linked from the main navigation.
2. WHEN a user selects a report type and date range on the Reports_Page, THE System SHALL render a formatted report view within the page.
3. THE Reports_Page SHALL support at least the following report types: (a) Batch Performance Report, (b) Pond Water Quality Report, (c) Financial Summary Report, and (d) Feed Usage Report.
4. WHEN a user activates the print action on the Reports_Page, THE System SHALL trigger the browser print dialog with a print-optimised layout that hides navigation, filters, and action buttons.
5. THE Batch Performance Report SHALL include: batch name, stocking date, fingerling count, current average weight, survival percentage, FCR, estimated harvest date, total cost, revenue, and profit.
6. THE Pond Water Quality Report SHALL include: pond name, up to 90 days of water log readings (temperature, DO, pH, ammonia, Secchi depth), and any alerts raised in the period.
7. THE Financial Summary Report SHALL include: total expenses by category, total revenue, gross profit, ROI, and break-even price per kg for the selected date range.
8. THE Feed Usage Report SHALL include: total feed consumed by type (starter/grower/finisher), total feed cost, and FCR per batch.
9. WHEN no data exists for the selected report type and date range, THE Reports_Page SHALL display a message stating no data is available for the selection.

---

### Requirement 4: Farm-Wide Finance Page

**User Story:** As a farmer, I want one place to see all my financial activity across all ponds and batches, so that I can understand my total farm profitability without opening each pond individually.

#### Acceptance Criteria

1. THE System SHALL provide a Finance_Page accessible via a `/finance` route and linked from the main navigation.
2. THE Finance_Page SHALL display total expenses, total revenue, and gross profit aggregated across all ponds and all batches for the current calendar year by default.
3. THE Finance_Page SHALL allow the user to filter the displayed data by pond, by batch, and by date range.
4. THE Finance_Page SHALL display a breakdown of expenses by category (feed, fingerlings, labour, equipment, medication, transport, electricity, water, other).
5. THE Finance_Page SHALL display a list of all expense and sale transactions ordered by date descending, with columns for date, pond, batch, type, description, and amount.
6. WHEN a user adds a new expense from the Finance_Page, THE System SHALL save the record to the `expenses` table with the selected pond and batch associations.
7. WHEN a user adds a new sale from the Finance_Page, THE System SHALL save the record to the `sales` table with the selected pond and batch associations.
8. IF no transactions exist for the selected filter, THEN THE Finance_Page SHALL display a message stating no transactions match the filter.

---

### Requirement 5: Dashboard Alert Tile Turns Red When Alerts Are Active

**User Story:** As a farmer, I want the alerts indicator on the dashboard to change to a red warning colour when I have unresolved alerts, so that critical issues immediately catch my attention.

#### Acceptance Criteria

1. WHEN the farm has zero unresolved alerts, THE Alert_Tile SHALL render with a neutral or green colour scheme (border, background, and value text in slate or emerald tones).
2. WHEN the farm has one or more unresolved alerts of severity "caution", THE Alert_Tile SHALL render with an amber colour scheme (border, background, and value text in amber tones).
3. WHEN the farm has one or more unresolved alerts of severity "danger", THE Alert_Tile SHALL render with a red colour scheme (border, background, and value text in red tones, including a red icon background).
4. WHEN the farm has alerts of mixed severity including at least one "danger" alert, THE Alert_Tile SHALL use the red colour scheme, not the amber scheme.
5. THE Alert_Tile colour transition SHALL be driven by the live unresolved alert count fetched from Supabase, updating without a full page reload.

---

### Requirement 6: Feed Stock Tracking with Mandatory Cost per kg

**User Story:** As a farmer, I want to maintain a feed inventory and have my stock automatically decrease when I log feedings, so that I always know how much feed I have left and what it costs.

#### Acceptance Criteria

1. THE System SHALL maintain a `feed_stock` table in Supabase with fields: id, user_id, feed_type (starter/grower/finisher), purchased_on (date), quantity_kg (numeric > 0), cost_per_kg (numeric > 0), supplier (text, nullable), and remaining_kg (numeric ≥ 0).
2. WHEN a user logs a feeding in FeedTab, THE System SHALL require the user to select the Feed_Stock entry from which the feed is drawn, and cost_per_kg SHALL be populated automatically from the selected Feed_Stock entry and SHALL NOT be editable on the feeding form.
3. WHEN a Feed_Log is saved successfully, THE System SHALL deduct the logged quantity from the `remaining_kg` of the referenced Feed_Stock entry.
4. IF the requested feed quantity exceeds the `remaining_kg` of the selected Feed_Stock entry, THEN THE System SHALL display an error message and SHALL NOT save the Feed_Log.
5. THE System SHALL provide a Feed Stock management view (within FeedTab or as a sub-section) where users can add new Feed_Stock_Entry records to increase inventory.
6. WHEN a user adds a new Feed_Stock_Entry, THE System SHALL require feed_type, purchased_on, quantity_kg, and cost_per_kg; supplier SHALL be optional.
7. THE System SHALL display the remaining_kg for each active Feed_Stock entry in the Feed Stock management view.
8. IF a Feed_Log is deleted, THEN THE System SHALL restore the previously deducted quantity back to the `remaining_kg` of the referenced Feed_Stock entry.
9. WHEN total remaining feed across all Feed_Stock entries of a given type falls below 2 kg, THE System SHALL display a low-stock warning in FeedTab.

---

### Requirement 7: Visual Design Improvements

**User Story:** As a user, I want the app to have more visual depth and character, so that it feels polished, professional, and engaging while remaining easy to use on a mobile device in the field.

#### Acceptance Criteria

1. THE System SHALL apply gradient or accent backgrounds to key header sections (page headers, hero banners, and stat tiles) to add visual depth beyond flat white.
2. THE System SHALL use colour-coded left border accents or icon badge colours on card components to visually distinguish different data categories (water quality, finances, feed, growth).
3. THE System SHALL render stat tiles with an elevated shadow level (minimum `shadow-md`) and a slightly rounded accent strip or gradient top border to differentiate them from plain list cards.
4. THE System SHALL apply a consistent brand-colour gradient to the primary Call-to-Action button across all pages.
5. THE System SHALL use micro-animations (CSS `transition` on hover) on interactive cards, buttons, and nav links so that clickable elements respond visibly to pointer interaction.
6. WHILE maintaining all existing functional behaviour, THE System SHALL retain WCAG AA colour contrast ratios on all text elements after design changes are applied.
7. THE System SHALL update the sidebar navigation to include colour-coded category groupings or section dividers that visually separate monitoring features from management features.
