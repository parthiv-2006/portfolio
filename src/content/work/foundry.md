---
order: 1
published: true
slug: foundry
title: "Matching founders with mentors at Harvard Business School Foundry"
shortTitle: "Harvard Business School Foundry"
problem: "Staff matched 30 to 60 founders with 40 to 80 mentors by hand, in spreadsheets."
decision: "The platform suggests mentors in order, and someone on staff has to approve each match."
description: "I led a team of seven on a UofT course project to replace the spreadsheets Foundry used to match founders with mentors."
role: "Team Lead"
team: "Seven people on a University of Toronto course project for an external client"
timeline: "September to December 2026"
result: "We shipped the third release on time with everything we’d planned. Course staff nominated us as a top team for UofT’s CS Project Showcase."
figure: "foundry"
ogImage: "/og/foundry.jpg"
---

## How matching worked before

Harvard Business School Foundry connects startup founders with mentors, and its staff were matching 30 to 60 founders with 40 to 80 mentors by hand, in spreadsheets.

They were running three kinds of meetings at once: office hours, recurring program matches and one-off requests. All of that was slow, and it was hard to see who had already met whom or whether a session had gone well.

## Talking to the staff

I interviewed Foundry staff and mapped how a match was made from start to finish. Then I wrote the product spec and user stories around the three meeting types, because that was how staff already worked.

Staff also knew things about people that no profile would capture. That’s why we didn’t build something that picked the matches for them.

## What we decided

### Who picks the mentor

The platform puts mentors in order using clear rules and adds a short reason for each suggestion. Nothing goes out until a person on staff approves it. AI writes the short reason, but it doesn’t choose the mentor.

### Private ratings

Founders and mentors each rate a session, and the other person doesn’t see it. It’s easier to be honest that way, and staff get some idea of how sessions are going.

### What we left for later

Editing a rating, reminder emails and an average for each mentor were all reasonable requests. They also needed ratings to exist first, so I scheduled them for a later release.

## Running the team

I met with our Foundry contacts every week and turned what they asked for into a prioritized backlog. A filter for mentors by type of help came out of those meetings.

For the third release, no task started until it had an owner and acceptance criteria.

## The third release and the handover

The third release shipped on time with everything we had planned. Course staff nominated us as a top team for the University of Toronto’s CS Project Showcase.

We handed the platform over to Foundry at the end of the course.

## What I’d still like to know

I’d want to know how long a match takes from request to approval, and how often staff override the top suggestion. If they override it a lot, the rules are probably missing something staff know, and I’d go back and ask them what.
