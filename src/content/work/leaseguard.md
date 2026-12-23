---
order: 2
published: true
slug: leaseguard
title: "Helping Ontario tenants read a lease before they sign it"
shortTitle: "LeaseGuard"
summary: "I built a tool that flags the terms Ontario law doesn’t allow, in plain English."
problem: "Leases often include terms Ontario law doesn’t allow, and most tenants can’t tell which ones."
decision: "Score every clause with fixed rules instead of AI, and show the source for every flag."
description: "How I scoped and built LeaseGuard, a tool that checks Ontario leases for terms the law doesn’t allow."
role: "Research, product and build"
team: "Just me"
timeline: "2026"
result: "Checks a lease in under 90 seconds. No false positives across 45 labelled test cases."
figure: "leaseguard"
figureCaption: "Four clauses from my test set, with the risk score LeaseGuard gives each one. I shortened the explanations."
liveUrl: "https://leaseguard-sigma.vercel.app"
codeUrl: "https://github.com/parthiv-2006/lease-guard"
ogImage: "/og/leaseguard.jpg"
images:
  - src: "../../assets/leaseguard-overview.webp"
    alt: "LeaseGuard report for a sample lease showing an overall risk score of 9.5 out of 10, with 6 red flags and 5 missing protections."
    caption: "The report opens with an overall score and what needs attention."
  - src: "../../assets/leaseguard-red-flags.webp"
    alt: "LeaseGuard red flag for a rent and deposits clause, showing the original text, what it means and the rule it conflicts with."
    caption: "Each flag shows the original wording beside the rule it conflicts with."
---

## The problem

Ontario law limits what a landlord can put in a lease. Leases still turn up with non-refundable damage deposits, daily late fees and other terms that may not be enforceable. A tenant usually has to sign quickly and has no easy way to check.

## What I learned

I read through the Residential Tenancies Act and the complaints tenants raise most often. The law is long, but the same kinds of problems keep coming up. That meant a first version could be useful without covering everything.

## What I decided

### Start with 17 types of violation

I picked the ones I could tie to a specific rule and left the rest out. A short list that’s right is more useful to a tenant than a long one they can’t trust.

### Score with fixed rules instead of AI

AI helps read the document and explain it. The risk score comes from fixed rules, so the same lease gets the same answer every time and I can explain why.

### Show the source for every flag

Each one points back to the rule it came from, so tenants don’t have to take the tool’s word for it.

### Treat a lease as private

People agree before they upload anything, and they can delete their data.

## What happened

LeaseGuard is live. It returns a full report in under 90 seconds: an overall score, red flags, missing protections and points to negotiate. I tested the scoring on 45 labelled cases covering all 17 types, with no false positives.

It gives information and isn’t legal advice, and the site says so.

## What I’d measure next

My tests show that the rules work on cases I labelled myself. They don’t show whether tenants understand the report or act on it. I’d watch a few people use it on their own leases before adding an eighteenth rule.
