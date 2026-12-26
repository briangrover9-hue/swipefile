---
title: Row that opens in place instead of jumping to a new page
author: "@example_designer"
date: 2026-01-15
filed: 2026-01-16
link: https://x.com/example_designer/status/1234567890123456789
kind: x
category: tables
tags: Example Designer, @example_designer, tables, accordion, motion
idea: open a row in place with an accordion built on grid rows
fits: order history table in the admin app
verdict: Adapt
viewed: yes
---

This is a made-up note that shows the format. Delete it when you have real ones.

## What it shows

A 6 second screen recording of a data table. Clicking a row opens a detail area under it. The rows below slide down
together, and the detail text fades in a moment after the space opens. Clicking again closes it the same way.

Viewed: 12 frames, one every 0.5 s, on one contact sheet.

## The idea

Accordion disclosure built on CSS grid rows, so the height animates without measuring the content in JavaScript.

## How to build it

- Wrap the detail in a grid container with `grid-template-rows: 0fr`, and set it to `1fr` when open.
- Give the inner element `overflow: hidden` and `min-height: 0`.
- Transition `grid-template-rows` over about 200 ms with an ease-out curve. Fade the text in about 60 ms later.
- Timings were read from frames half a second apart, so treat them as starting values and tune by eye.

## Where it fits

The order history table: people open a row to see line items, then close it and open the next. Opening in place
keeps their spot in the list. Not a fit for the dashboard cards, which have no detail to open.

## Before using it

- How often is it seen? Many times a session, so it has to stay short. Over 300 ms would feel slow by the tenth row.
- What could go wrong? A very long detail area pushes the next row off screen. Cap the height and scroll inside.

## Verdict

Adapt. The mechanism is right for the table, and the timing needs tuning on real data.
