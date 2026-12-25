# Pennywise Finance Tracker

A small personal finance tracker built with React, ASP.NET Core, and SQLite. It currently supports adding and deleting income and expense transactions, browsing by month, and viewing a summary by category. Built with the goal of learning this tech stack.

## Requirements

- .NET 11 SDK
- Node.js 20.19+ or 22.12+

## Run locally

Open two terminals from this repository.

Terminal 1:

```powershell
cd FinanceTracker.Api
dotnet run
```

Terminal 2:

```powershell
cd finance-tracker-web
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Vite proxies `/api` requests to the .NET API on `http://localhost:5145`. On first launch, the API creates `finance-tracker.db` and seeds the starter categories.

## API

- `GET /api/health`
- `GET /api/categories`
- `GET /api/transactions?month=YYYY-MM`
- `POST /api/transactions`
- `DELETE /api/transactions/{id}`

The database file is local and untracked. The app is a single-user starter and does not include sign-in, bank connections, or cloud backups.
