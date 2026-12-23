# Shared "Want to see" plans

## What changed

Iris now helps friends go to shows together.

**1. See which friends want to see a show.** On a show's page, under the buttons, you'll see e.g. "**Maya and Ben** want to see this too", with their profile pictures. This uses the "Want to see" lists people already keep.

**2. Plan a visit.** Each show page has a **Plans** section with a **Plan a visit** button. It opens a sheet where you:
- pick a day (today through the next two weeks);
- pick a time: **Any time**, or every half hour from 10 AM to 8 PM;
- add an optional note, like "Meet at the front steps";
- invite friends. People you follow who want to see the show are ticked already.

**3. Friends join with one tap.** Invited friends:
- see the plan on Home under **Your plans** (marked "You're invited");
- get a line in **Activity**: "Alice invited you to see Krasner and Pollock (Tomorrow)".

They tap **I'm in** to join, and **Going ✓** again to leave. When someone joins, the person who made the plan gets "Ben is joining your visit to …" in Activity. The person who made the plan can **Edit** it (day, time, note, invites) or **Cancel** it.

**4. Add to calendar, for everyone going.** The person who made the plan and every friend who taps **I'm in** gets an **Add to calendar** button on the plan card.
- **On iPhone and Android:** the plan goes straight into the phone's calendar. The first time, the phone asks permission. After that, the card says **In your calendar**, and the event **stays in sync**:
  - if the day, time or note changes, the event updates;
  - if the plan is cancelled or you leave it, the event is removed.
- **On the website:** the button offers **Google Calendar** (opens it with everything filled in) or **Apple Calendar or Outlook**, which downloads a calendar file. Websites aren't allowed to change your calendar later, so these copies don't update by themselves.
- **Every calendar event has** the show and gallery as the title, the gallery as the location, who's going, your note, and a link back to the show on Iris. A plan with a time is two hours long; one without a time is all day.

**5. Plans on Iris's own calendar (Search tab).** Under **On view → Calendar**, days you have a plan get a **purple dot** ("Your plans" in the key). Tap the day and your plan cards appear above the shows that are open that day.

**Who sees a plan:** the person who made it, people invited or going, and people who follow its maker. Plans disappear after their day has passed.

## Example

Ben saves *Krasner and Pollock* to Want to see. Alice opens the show and sees "Ben wants to see this too". She taps **Plan a visit**, picks **Tomorrow** and **2:00 PM**, and writes "Front steps". Ben is already ticked, so she taps **Make plan · invite 1**. Ben sees "Tomorrow · 2:00 PM" on his Home and taps **I'm in**, then **Add to calendar**, and it's in his phone's calendar for 2–4 PM. Alice's Activity says "Ben is joining your visit". If Alice changes the time, Ben's calendar moves with it.

Screenshots: [making a plan, with the time](plan-sheet.png) · [the plan on the show page](show-page.png) · [Your plans on Home](home.png) · [Add to calendar on the website](add-to-calendar.png) · [plans on the Search calendar](search-calendar.png)

## ⚠️ Before merging: publish the new Firebase rules

Plans are stored in a new part of the database, so Firebase needs updated rules first. Without them, making a plan fails with "Couldn't make the plan". Claude will give you the full rules text to paste into Firebase → Firestore → Rules → **Publish**, the same way as before. No new index is needed.

## ⚠️ This one needs a new TestFlight build

Adding to the phone's calendar uses a new built-in part of the app, so the current TestFlight build can't do it. Ask Ranjini for a new build (bump the build number, as before). Until then, the website version works fully, and phones on the old build just won't show plans.

## How to try it (after merging)

1. Open a show you and a friend both saved to Want to see.
2. Tap **Plan a visit**, pick a day and tap **Make plan**.
3. On your friend's phone, open Home and tap **I'm in** on the plan.

## What I checked

- **New in this round:**
  - the time picker and "Tomorrow · 2:00 PM" labels;
  - Add to calendar for both the maker and a friend who joined;
  - the Google Calendar link (correct title, 2–4 PM, "With Alice");
  - the .ics file (correct start and end, title and place);
  - the purple dot and plan card on the Search calendar;
  - editing a plan (Alice moves it to 3:30 PM and Ben sees the new time);
  - 4 new security checks for the time (66 in total).
- **Not yet tried on a real phone:** adding to the phone's calendar and keeping it in sync. I can't run an iPhone here; the iPhone build compiles and has the permission message. Please try it on the next TestFlight build.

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
- Only the person who made a plan can edit it (**Edit** on the plan card: day, time, note and invites).
- Calendar copies added from the website don't update themselves; phone copies do.
- The people going can be changed only by each person themselves.
