<div align="center">
<img src="https://raw.githubusercontent.com/Chretienb/mattwoodworks/main/frontend/public/images/mhw-logo-mark.png" alt="Matthew Harder Custom Woodworks" width="110">
</div>

# Matthew Harder Custom Woodworks

A website and business dashboard I built for a custom woodworking shop. The public site brings in commission requests, and the admin side turns those requests into quotes, tracks them through to won or lost, and reminds the owner to follow up. There is also an AI phone receptionist that answers calls and books work when no one is at the bench.

Since it launched, the site and quoting tools have helped the shop win around $35,000 in new work.

Live site: https://mattwoodworks.netlify.app

## What it does

For customers:

- A portfolio and marketing site for the shop's bespoke furniture.
- A request form that starts a new lead.

For the owner:

- A dashboard with the numbers that matter: quoted value, open pipeline, win rate, and follow-ups that are due or overdue.
- An estimates pipeline that moves each job through New, Contacted, Quoted, Won and Lost.
- A quote builder for sending estimates.
- Follow-up reminders so no lead goes cold.
- Portfolio and site copy the owner can edit without touching code.
- An AI voice receptionist that answers the phone, takes details, and books jobs.

The whole thing works on desktop and on a phone, so the owner can run the business from the shop floor.

## Screenshots

![Dashboard on the web](docs/dashboard-web.jpeg)

![Dashboard on a phone](docs/dashboard-mobile.png)

## Why I am proud of it

This is a real product a real business runs on, not a demo. It takes a pile of emails and phone calls and turns them into a pipeline the owner can actually see and act on, and the quoting and follow-up tools are there to help the shop win more of the work it bids on. Getting the voice receptionist to answer calls and book jobs on its own was the part I enjoyed most.

## Running it locally

```bash
# frontend
cd frontend
npm install
npm run dev

# backend
cd backend
cargo run
```

The repo includes `netlify.toml`, `render.yaml` and a `Dockerfile` for deployment.
