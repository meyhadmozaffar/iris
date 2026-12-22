# Shared "Want to see" plans

## What changed

Iris now helps friends go to shows together.

**1. See which friends want to see a show.** On a show's page, under the buttons, you'll see e.g. "**Maya and Ben** want to see this too", with their profile pictures. This uses the "Want to see" lists people already keep.

**2. Plan a visit.** Each show page has a **Plans** section with a **Plan a visit** button. It opens a sheet where you:
- pick a day (today through the next two weeks);
- add an optional note, like "Meet at the front steps at 2";
- invite friends. People you follow who want to see the show are ticked already.

**3. Friends join with one tap.** Invited friends:
- see the plan on Home under **Your plans** (marked "You're invited");
- get a line in **Activity**: "Alice invited you to see Krasner and Pollock (Tomorrow)".

They tap **I'm in** to join, and **Going ✓** again to leave. When someone joins, the person who made the plan gets "Ben is joining your visit to …" in Activity. The person who made the plan can **Cancel** it.

**Who sees a plan:** the person who made it, people invited or going, and people who follow its maker. Plans disappear after their day has passed.

## Example

Ben saves *Krasner and Pollock* to Want to see. Alice opens the show and sees "Ben wants to see this too". She taps **Plan a visit**, picks **Tomorrow** and writes "Front steps at 2". Ben is already ticked, so she taps **Make plan · invite 1**. Ben sees the plan on his Home and taps **I'm in**. Alice's Activity says "Ben is joining your visit". The plan card now reads "You and Ben are going".

Screenshots: [making a plan](plan-sheet.png) · [the plan on the show page](show-page.png) · [Your plans on Home](home.png)

## ⚠️ Before merging: publish the new Firebase rules

Plans are stored in a new part of the database, so Firebase needs updated rules first. Without them, making a plan fails with "Couldn't make the plan". Claude will give you the full rules text to paste into Firebase → Firestore → Rules → **Publish**, the same way as before. No new index is needed.

## How to try it (after merging)

1. Open a show you and a friend both saved to Want to see.
2. Tap **Plan a visit**, pick a day and tap **Make plan**.
3. On your friend's phone, open Home and tap **I'm in** on the plan.

## What I checked

- Typecheck, lint and unit tests pass.
- **Security rules:** 16 new checks (62 in total), all passing. Only the person who made a plan can change its day or cancel it. Others can only add or remove themselves. No one can sign someone else up.
- **Deleting an account:** it removes the plans that person made and takes them off friends' plans. The deletion test checks this.
- **Two-person browser test:**
  - want-to-see friends are pre-ticked;
  - making a plan;
  - Home and Activity invites;
  - joining;
  - the maker's Activity;
  - cancelling.
  No errors.
- The earlier sign-up, sign-in, typing and delete-account tests still pass.

## Limits

- There are no phone notifications yet. Invites show in Activity and on Home.
- You pick a day but not a time; put the time in the note.
- The people going can be changed only by each person themselves.
