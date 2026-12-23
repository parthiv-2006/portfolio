---
order: 1
published: true
slug: foundry
title: "Replacing the spreadsheets behind founder and mentor matching"
shortTitle: "Harvard Business School Foundry"
summary: "I led a team of seven. Our platform ranks the mentors, and staff approve every match."
problem: "Staff matched 30 to 60 founders with 40 to 80 mentors by hand, in spreadsheets."
decision: "Rules rank the mentors. A person on staff approves every match."
description: "How I led a seven-person team building a platform to replace the spreadsheets Harvard Business School Foundry used for matching."
role: "Team Lead"
team: "7 people, University of Toronto course project for an external client"
timeline: "September to December 2026"
result: "Third release shipped on time with everything planned. Nominated by course staff as a top team for UofT’s CS Project Showcase."
figure: "foundry"
figureCaption: "How a match gets made, before and after."
ogImage: "/og/foundry.jpg"
---

## The problem

Harvard Business School Foundry connects startup founders with mentors. Staff were matching 30 to 60 founders with 40 to 80 mentors by hand, in spreadsheets.

They were also running three kinds of meetings at once: office hours, recurring program matches and one-off requests. It was slow. It was also hard to see who had already met whom, or whether a session had gone well.

## What I learned

I interviewed Foundry staff and mapped how a match was made from start to finish. Then I wrote the product spec and user stories around the three meeting types, so the team was building for how staff worked and not for one generic form.

Good matching also depended on judgment. Staff knew things about people that no profile would capture, so a tool that picked matches for them would have been solving the wrong problem.

## What we decided

### Rules rank the mentors and staff approve every match

The platform puts mentors in order using clear rules and adds a short reason for each suggestion. Nothing goes out until a person on staff approves it. AI writes the short reason. It doesn’t choose the mentor.

### Ratings are private and go both ways

Founders and mentors each rate a session, and the other person doesn’t see it. That makes it easier to be honest, and it gives staff a signal about how sessions are going.

### Ratings came before everything built on top of them

Editing a rating, reminder emails and per-mentor averages were all reasonable requests. None of them mattered until ratings existed, so I scheduled them for a later release.

## How I ran it

I met with our Foundry contacts every week and turned what they asked for into a prioritized backlog. A filter for mentors by type of help came out of those meetings.

For the third release, no task started until it had an owner and acceptance criteria.

## What happened

The third release shipped on time with everything we had planned. Course staff nominated us as a top team for the University of Toronto’s CS Project Showcase.

We handed the platform over to Foundry at the end of the course.

## What I’d measure next

I’d want to know how long a match takes from request to approval, and how often staff override the top suggestion. If they override it a lot, the rules are missing something staff know, and that’s where I’d go back and ask questions.
