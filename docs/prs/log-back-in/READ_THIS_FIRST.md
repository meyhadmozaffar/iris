# Logging back in to your account

## Why

Iris could already save an account with an email and password, but the option was tucked away in Settings and nothing asked people to use it. Anyone who hadn't added an email had nothing to log back in with. There was also no way to log out.

## What changed

- **"Save your account" reminder:** people without an email see a card at the top of Home and on their own profile ([screenshot](save-your-account.png)). **Add email** opens the form. **Later** hides the Home card for a week. Both disappear once an email is added.
- **Log in button:** the first screen now has a clear **Log in** button beside "Already have an account?".
- **Log out:** it's in Settings, under Account. Next time, Iris opens on the login form ([screenshot](log-in.png)).
- **A warning before you lose a profile:** logging out without an email says you won't be able to get back in, and offers to save the account first ([screenshot](log-out-warning.png)).
- **Clearer messages:** if you try to add an email that already has an account, Iris tells you to log out and log in with it.
- **On a shared phone:** logging out clears your unfinished visit and recent searches. Your profile and visits stay in your account.

Example: Maya makes a profile on her laptop and taps **Add email**. On her phone she opens Iris, taps **Log in**, and sees the same profile and visits.

## How to try it

1. Open Iris and tap **Add email** on Home. Enter an email and a password.
2. Go to Settings and tap **Log out**.
3. Log back in. Your profile should be the same.

## What I checked

- A browser test with three separate "phones" against a practice copy of Firebase: saving, logging out, a wrong password, logging back in, logging in on a second and third phone, and the warning. No page errors.
- Email login is already switched on in the live Firebase project.
- Typecheck, lint, unit tests and the existing account test pass. No Firebase rules change is needed.

## Limits

- **Profiles with no email can't be recovered** if the browser's data is already gone. This only helps from now on.
- **Not yet tried on an iPhone build.**
- **Password reset emails** come from Firebase's standard address and may land in spam. A real one hasn't been tested.
- There is no "Sign in with Google" or "Sign in with Apple" yet.
