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

Staff were running three kinds of meetings at once: office hours, recurring program matches and one-off requests. It was slow, and it was hard to tell who had already met whom or whether a session had gone well.

## Talking to the staff

I interviewed Foundry staff and mapped how a match was made from start to finish. Then I wrote the product spec and user stories around the three meeting types, because that was how staff already worked.

The staff also knew things about people that you’d never find in a profile, so we didn’t want to build something that picked the matches for them.

## Decisions

### Who picks the mentor

Rules put the mentors in order, and AI only writes the short reason for each one. Staff approve every match, because they know things the rules don’t.

### Private ratings

Founders and mentors each rate a session, and the other person doesn’t see it. It’s easier to be honest that way, and staff get some idea of how sessions are going.

### Left for later

We were also asked for a way to edit a rating, reminder emails and an average for each mentor. They made sense, but they all needed ratings to exist first, so I moved them to a later release.

## Running the team

I met with our Foundry contacts every week and kept a backlog of what they asked for, in order of priority. That’s where the filter for finding mentors by type of help came from.

For the third release, no task started until it had an owner and acceptance criteria.

## The handover

We handed the platform over to Foundry at the end of the course.

## Still to find out

I’d want to know how long a match takes from request to approval, and how often staff override the top suggestion. If that happens a lot, the rules are probably missing something the staff know, and I’d go back and ask them what it is.
