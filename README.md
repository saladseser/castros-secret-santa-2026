# The Castros' Secret Santa 2026 🎁

A little website where everyone in the family adds what they want for Christmas
and browses everyone else's list. No accounts needed: open the link, type your
name, add wishes.

Plain HTML, CSS and JavaScript, hosted free on GitHub Pages, with wishes saved
in a free Firebase (Firestore) database.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | The look |
| `app.js` | Adding, editing and showing wishes |
| `firebase-config.js` | Your Firebase settings go here |
| `firestore.rules` | Who may read and write the database |

## Setup

### 1. Make a Firebase project (free)
1. Go to https://console.firebase.google.com and click **Create a project**.
   Name it something like `secret-santa`. You can turn off Google Analytics.
2. In the left menu open **Build → Firestore Database → Create database**.
   Pick a location near you, then choose **Start in production mode**.
3. Open the **Rules** tab, replace everything with the contents of
   `firestore.rules`, and click **Publish**.

### 2. Connect the site to it
1. In Firebase, click the gear ⚙ → **Project settings**.
2. Under **Your apps** click the **</>** (Web) icon, give it any nickname,
   and click **Register app** (no hosting needed).
3. Copy the values from `firebaseConfig` into `firebase-config.js`.

### 3. Turn on GitHub Pages
In the GitHub repo: **Settings → Pages → Build and deployment → Source: Deploy
from a branch**, pick `main` and `/ (root)`, and save. After a minute the site
is live at `https://<your-username>.github.io/<repo-name>/`.

## The private link
The page only works with the family code at the end of the link, after the `#`:

```
https://<your-username>.github.io/<repo-name>/#YOUR-FAMILY-CODE
```

The code is never stored in this repo, so reading the code here doesn't reveal
it, and the database rules refuse anyone who doesn't know it. Opening the site
without the code just says "This page is private." Search engines are asked not
to index it. Each device remembers the code after the first visit.

To make a new code (for example if the link gets out), use any random string of
20+ letters, digits, `-` or `_`. Wishes saved under the old code won't appear
under the new one.

## Good to know
- There are no logins, so anyone with the private link could change any list. It's for
  family, so the page simply asks people to only edit their own.
- Your name is remembered on your device, so you only type it once.
