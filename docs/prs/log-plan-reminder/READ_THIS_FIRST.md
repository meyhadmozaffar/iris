# "Log your visit" reminder after a group visit

## What changed

- **When the card appears:** after a plan's time has passed, everyone who said **Going** sees a small card at the top of Home, in the "Your plans" row ([screenshot](home-reminder.png)). It looks like a plan card, but in gold:
  - the day it happened (for example "Yesterday · Morning");
  - the show and the museum or gallery;
  - "How was it? Log your visit while it's fresh."
  - "You went with Alice" (whoever else was going);
  - a big **Log your visit** button.
- **Logging from the card:** tapping it opens Log a visit with the show, the day and the friends who went **already filled in** ([screenshot](log-filled-in.png)). Once it's posted, the card goes away.
- **Dismissing:** the **×** in the corner hides the card for good.
- **When "over" is:** Morning plans end at 12, Afternoon at 4, Evening at 8, exact times two hours after the start, and "Any time" at the end of the day. The card stays for a week, then disappears by itself.
- **When it doesn't show:** if you already logged that show on or after the plan's day, there's no card.

## What I checked

- **Browser test with two people:**
  - Alice plans "Today · Morning" and Ben says Going. No card yet.
  - The plan is moved to yesterday. Ben now sees the card with "You went with Alice".
  - Ben taps it. The show, "Yesterday" and Alice are filled in, and the saved visit has yesterday's date with Alice as a companion.
  - The card is gone after posting.
  - Alice dismisses hers, and it stays gone after reloading.
  - No page errors.
- The earlier plans, sign-up, sign-in and typing tests still pass. Typecheck, lint, unit tests and the iPhone build pass.
- **No Firebase rules change is needed.**

## What still needs checking

- **On a phone:** try it on the next TestFlight build.
- **Dismissing is per device:** if you dismiss the card on your phone, it can still show on the website.
