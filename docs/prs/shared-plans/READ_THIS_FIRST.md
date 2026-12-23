# Shared "Want to see" plans

## What changed

Iris now helps friends go to shows together, from "who else wants to see this?" all the way to "it's in my calendar."

**1. See which friends want to see a show.** A show's page says, for example, "**Maya and Ben** want to see this too."

**2. Plan a visit.** Tap **Plan a visit** on a show page ([screenshot](options-sheet.png)), then:
- **Pick a day:** today through the next two weeks.
- **Pick a time:** **Any time**, **Morning**, **Afternoon** or **Evening**. Tap **Exact time…** for a specific half hour from 10 AM to 8 PM.
- **Not sure when?** Tap **Not sure? Offer 2–3 options** and add up to three day-and-time options. Friends then vote.
- **Add a note**, and **invite friends**. People who want to see the show are ticked already.

**3. Friends answer** ([screenshot](vote-and-suggest.png)). Invited friends see the plan on Home and in Activity, and on the plan itself they can:
- answer **Going**, **Maybe** or **Can't go**;
- **tick the options that work** for them, when the plan has options;
- tap **Suggest another time** to propose their own day and time.

**4. The person who made the plan decides** ([screenshot](host-picks.png)).
- **Votes:** each option shows who can make it. Tap **Pick** on one, or **Use** on a friend's suggestion. That sets the time for everyone.
- **Edit:** change the day, time, note or invites at any time.
- **Cancel:** called off.
- **Activity** tells them who's going, who might come, who can't, who voted for what and who suggested another time.

**5. Invite people who aren't on Iris** ([screenshot](share.png)). **Share** opens iPhone's share menu (iMessage, WhatsApp and so on) with a message like:

> Want to see Krasner and Pollock at The Met with me? Fri, Dec 25 · 6:30 PM. Join the plan on Iris: https://meyhadmozaffar.github.io/iris/plan/…

On the website it copies that message instead. Someone new who opens the link makes a quick profile and then lands **right on the plan**, where they can answer ([screenshot](shared-link.png)).

**6. Add to calendar** ([screenshot](add-to-calendar.png)). Once a time is set, everyone going gets **Add to calendar**.
- **On iPhone/Android:** it goes straight into the phone's calendar and **stays in sync**. If the time changes, the event moves. If the plan is cancelled or you stop going, it's removed.
- **On the website:** **Google Calendar**, or a file for **Apple Calendar or Outlook**. These copies don't update by themselves.
- **How long the event lasts:** Morning is 10–12, Afternoon 1–4, Evening 5–8, an exact time two hours, and "Any time" all day.

**7. Plans on Iris's own calendar** ([screenshot](search-calendar.png)). In Search → On view → Calendar, days with your plans get a **purple dot**. Tap the day to see them.

## Example

1. **Alice offers two options:** Ben wants to see *Krasner and Pollock*, so Alice offers "Tomorrow · Afternoon" and "Fri · 6:30 PM".
2. **Ben answers:** he ticks Friday, suggests "Tomorrow · Morning", and says **Maybe**.
3. **Alice picks:** her Activity shows all of that, and she taps **Pick** on Friday.
4. **Carol joins from a link:** Alice taps **Share** and texts the link to Carol, who isn't on Iris. Carol opens it, makes a profile, lands on the plan and taps **Can't go**.
5. **Ben confirms:** he taps **Going** and **Add to calendar**.
6. **Alice sees the result:** "You and Ben are going · 1 can't."

## ⚠️ Before merging

1. **Publish the new Firebase rules.** Plans are stored in a new part of the database. Without the rules, making a plan fails with "Couldn't make the plan". Claude will give you the text to paste into Firebase → Firestore → Rules → **Publish**. No new index is needed.
2. **A new TestFlight build is needed** (ask Ranjini; bump the build number). The phone-calendar feature uses a new built-in part of the app. Until then, the website version works fully.

## What I checked

- Typecheck, lint, unit tests and the iPhone build all pass.
- **Security rules:** 82 checks, all passing. Among them:
  - Only the person who made a plan can change its time or options, or pick one.
  - Everyone else can only set their **own** answer, vote and suggestion. Nobody can vote, answer or suggest for someone else.
  - Someone who arrives by a shared link becomes "Maybe" when they vote or suggest.
- **Deleting an account** removes the plans that person made, and takes their answers, votes, suggestions and invites off everyone else's plans. The deletion test checks this.
- **Three-person browser test** (Alice, Ben, and Carol arriving by link), covering:
  - offering options;
  - the invite in Activity, which opens the plan;
  - voting and suggesting, and the "Maybe" answer;
  - Alice's Activity;
  - picking an option, which clears the votes;
  - the Share message and link;
  - Carol signing up from the link and landing on the plan;
  - "Can't go", "Going", and Add to calendar.
  No page errors.
- **Two-person calendar test:**
  - the Google Calendar link and the calendar file (title, place, 2–4 PM);
  - the purple dot on the Search calendar;
  - editing the time, which the friend sees;
  - cancelling.
- The earlier sign-up, sign-in, typing and delete-account tests still pass.

## What still needs checking

- **On a real iPhone** (next TestFlight):
  - the share menu (iMessage, WhatsApp);
  - adding to the phone's calendar;
  - the event moving when the time changes.

  I can't run an iPhone here.
- There are no phone push notifications yet. Invites and replies show in Activity and on Home.
