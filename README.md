# Veeva to Salesforce LSC Migration Planner

A strategic scoping and roadmap engine for Life Sciences CRM transformation. Built for CRM Directors and Product Owners who need to visualize, plan, and communicate a multi-year migration from Veeva CRM to Salesforce Life Sciences Cloud (LSC).

---

## Features

| Tab | Description |
|-----|-------------|
| **Project Summary** | Interactive scoping dashboard with module selection, complexity scoring, affiliate scaling, and real-time plan regeneration. |
| **Epics & Features** | Master-detail view of all epics grouped by phase, with user stories, milestones, and module-injection tracking. |
| **Solution Approach** | Target architecture diagram (Data Cloud, LSC, MuleSoft) and a migration matrix mapping Veeva components to LSC equivalents. |
| **Roadmap** | Dynamic Gantt chart with phase bars, milestone diamonds, governance gates, and quarterly breakdown panels. |
| **Resource Plan** | Multi-workstream staffing matrix with FTE heat-mapping, monthly burn rate chart (Recharts), and enterprise ramping curves. |
| **Executive Summary** | C-Suite ready one-pager with go-live date, investment range, strategic benefits, timeline stepper, and top-risk watch. Print/PDF export included. |

## How It Works

1. **Set constraints** — Start date, migration strategy (Speed vs Compliance), number of affiliates, and Veeva modules in scope.
2. **Engine generates** — A complete 2-year migration plan with phases, epics, risks, resource allocations, and KPIs.
3. **Explore the plan** — Navigate six purpose-built views from granular feature breakdowns to boardroom-ready summaries.

Every input change regenerates the entire plan instantly.

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Patterns:** Shadcn/UI-inspired components (built with standard Tailwind)
- **Charts:** Recharts
- **Icons:** Lucide React
- **State:** React Context API

## Getting Started

```bash
# Clone the repository
git clone https://github.com/your-username/pathfinder.git
cd pathfinder

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Deploy to Vercel

```bash
npx vercel
```

Or connect the repository to [Vercel](https://vercel.com) for automatic deployments on push.

## Project Structure

```
src/
  app/              # Next.js App Router (layout, page, globals.css)
  components/
    layout/         # Sidebar
    views/          # 6 tab views (ProjectSummary, EpicsFeatures, etc.)
  context/          # BlueprintContext (global state)
  data/             # blueprintData.ts (plan generator + constants)
  types/            # index.ts (full type system)
```

## Domain Knowledge

This tool models a real-world enterprise transformation:

- **Phase 1 — Foundation:** Salesforce org strategy, Data Cloud setup, consent migration
- **Phase 2 — Commercial Core:** HCP 360, Visit Management, CRM Analytics (replacing MyInsights)
- **Phase 3 — Omnichannel:** Marketing Cloud integration, Einstein Next Best Action
- **Phase 4 — Expansion:** Clinical, Safety, Medical, Quality modules + global affiliate rollout

Roles span 6 workstreams: PMO & Governance, Functional & Product, Technical & Architecture, Data & Migration, Quality & Validation, and OCM & Training.

---

Created by **Burak Fenercioglu**
