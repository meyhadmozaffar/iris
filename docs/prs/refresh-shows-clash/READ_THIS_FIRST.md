# The weekly show refresh no longer fails when something else is merged

## What changed

Every Monday, the **Refresh shows** job pulls the latest shows from Artforum, saves the new list and publishes it to the beta. If another change was merged while the job was running, GitHub refused to save the list and the job stopped.

Now the job adds its new list on top of the other change and tries again, up to three times.

## Why it matters

This happened on Monday, December 28. The job pulled 373 shows, but "City stamps and Passport" was merged 17 seconds after it started. The new list was thrown away, and the beta kept the list from December 23.

**Example:** with this change, the same Monday would have ended with both the city stamps and the new shows on the beta.

## How to try it

There's nothing new to see in the app. After merging, go to GitHub → **Actions** → **Refresh shows**. Monday's run should have a green tick, even if you merged something at the same time.

## What I checked

- I read the log of the failed run to confirm the cause.
- I ran the job's new save step against a practice copy of a project, with another change merged midway. Both changes were kept.
- I also tried it with the other change editing the same line of the show list. The job stopped without overwriting anything, as it should.
- Typecheck and lint pass.

## Limits

- If someone edits the show list itself while the job is running, the job can still fail. That's deliberate: it won't guess which version is right. The list is only meant to be changed by the job, so this should be rare.
- The practice run wasn't on GitHub itself. The retry will first be used for real the next time a merge lands during a refresh.
