---
order: 2
published: true
slug: leaseguard
title: "LeaseGuard, a lease checker for Ontario tenants"
shortTitle: "LeaseGuard"
problem: "Leases still turn up with terms that may not be enforceable in Ontario, and tenants have no easy way to check."
decision: "The risk score comes from fixed rules, not AI, and every flag shows the rule it came from."
description: "I built LeaseGuard to check Ontario leases for clauses that may not be enforceable. Here’s what I chose to cover and how I tested it."
role: "Research, product and build"
team: "Just me"
timeline: "2026"
result: "A report takes under 90 seconds. On 45 clauses I labelled myself, it flagged all 23 problems and none of the 22 fair ones."
figure: "leaseguard"
liveUrl: "https://leaseguard-sigma.vercel.app"
codeUrl: "https://github.com/parthiv-2006/lease-guard"
ogImage: "/og/leaseguard.jpg"
images:
  - src: "../../assets/leaseguard-overview.webp"
    alt: "LeaseGuard report for a sample lease showing an overall risk score of 9.5 out of 10, with 6 red flags and 5 missing protections."
    caption: "The first page of a report on a sample lease. It scored 9.5 out of 10 for risk, with 6 red flags and 5 missing protections."
---

## What turns up in leases

Ontario law limits what a landlord can put in a lease, but leases still turn up with non-refundable damage deposits, daily late fees and other terms that may not be enforceable. A tenant usually has to sign quickly and has no easy way to check.

## Reading the Act

I read through the Residential Tenancies Act and the complaints tenants raise most often. The law is long, but the same kinds of problems keep coming up, so I didn’t have to cover all of it for a first version to be useful.

## What I built first

### 17 types of violation

I picked the ones I could tie to a specific rule and left the rest out. A short list that’s right is more useful to a tenant than a long one they can’t trust.

### Why AI doesn’t set the score

AI helps read the document and explain it, but the risk score comes from fixed rules. The same lease gets the same answer every time, and I can explain why.

### Where each flag comes from

Each flag points back to the rule it came from.

### Consent and deleting your data

People agree before they upload anything, and they can delete their data.

## Testing it

LeaseGuard is live, and a full report takes under 90 seconds. You get an overall score, the red flags, any missing protections and some points to negotiate.

I tested the scoring on the 45 clauses in the chart above, which I labelled myself. It flagged all 23 I’d called problems and none of the 22 I’d called fair. Flagged means LeaseGuard marks a clause as potentially unenforceable. The report’s red flags list is stricter and starts at a score of 6, so the two that scored 5 get the mark but aren’t on that list.

It gives information and isn’t legal advice, and the site says so.

## What the tests don’t show

I labelled the test cases myself, so all they show is that the rules work on those. I don’t know yet whether tenants understand the report or do anything with it. Before I add more types, I’d want to watch a few people use it on their own leases.
