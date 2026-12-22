# Followers, following, Find friends and a Back button

## What changed

**1. Tap "followers" or "following" on any profile to see the people.**
It works like Instagram. The numbers under a profile ("2 followers · 3 following") are now tappable. They open a list with two tabs: **Followers** and **Following**.
- Each person has a **Follow** / **Following** button, so you can follow someone straight from the list.
- People who follow you but you don't follow back are marked **Follows you**.
- A search box filters the list by name or @handle.
- The newest connections are at the top.
- It works on your own profile and on anyone else's.

**2. Every "add friends" button goes straight to one Find friends screen.**
Before, Home's **Find friends** button opened the Search tab, and the friends list was below the "On view now" shows, so you had to scroll to find it. Now **Find friends** opens its own screen, with:
- a search box for names and @handles;
- the **Invite friends** link button;
- **Follow back**: people who follow you that you don't follow yet;
- **Friends of friends**: people your friends follow, with who, e.g. "Followed by Cara";
- **More people on Iris**: everyone else, newest members first.

You can reach it from:
- Home: **Find friends** (shown when your friends feed is empty);
- your profile: a new **Find friends** button next to Edit profile (it replaces the Invite button there; inviting is on the Find friends screen);
- Search: **See all** next to the "Find friends" heading. Search now shows 3 suggestions instead of 8, to keep that page short.

**3. A Back button in the top-left corner of every page except the main tabs.**
Home, Search, Log a visit, Activity and Profile have no Back button. Every other page now has a **‹ Back** button in the top-left corner, including a post, a show, someone's profile, Settings, Find friends, the followers lists, and the Edit profile / Edit visit pop-ups.
- It goes back to the page you came from.
- If there's nowhere to go back to (for example, you opened a shared link or refreshed the page), it takes you Home instead of leaving you stuck. Before, those pages had no way back.

## Example

Alice is followed by Ben and Cara, and follows Ben.
- Alice taps **2 followers** and sees Cara (marked "Follows you", with a Follow button) and Ben (Following).
- She taps **Follow** next to Cara, and Cara is now a friend.
- Dave follows Cara, then taps **Find friends** on Home. He sees Alice under **Friends of friends**, "Followed by Cara".

Screenshots from the test: [followers list](followers.png) · [Find friends](find-friends.png) · [Back button](back-button.png)

## How to try it

1. Open your profile and tap the **followers** number.
2. Switch to the **following** tab and back.
3. Open a friend's profile and tap their counts.
4. Tap **Find friends** on your profile and follow someone from the list.
5. Tap **‹ Back** in the top-left corner. You should land on your profile again.

## What I checked

- Typecheck, lint and unit tests pass.
- A browser test with four people checks:
  - the lists, tabs, "Follows you" labels and search;
  - following someone back from the list;
  - viewing someone else's lists;
  - the Friends of friends suggestion;
  - all three ways into Find friends.
  No errors.
- The Back button test opens every page directly from a link:
  - the five main tabs have no Back button;
  - every other page (11 of them) has exactly one, and it goes Home;
  - going Search → Find friends → Back returns to Search.
- The earlier tests (sign-up, posting, typing) still pass.
- No database or rules changes are needed: Iris already loads follows.

## Limits

- Lists show everyone at once. That's fine for the beta's size, but if Iris grows to thousands of people, they should load in pages.
- Phone contacts aren't used for suggestions.
- Tested in the web version. The iPhone app gets it with the next TestFlight build.
