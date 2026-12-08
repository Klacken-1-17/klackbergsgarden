# Form handler (Google Apps Script)

Saves form submissions in a Google Sheet and emails them to the hotel. Guests get no automatic email.

## Set up

1. Log in to the Google account that should send the emails. Open https://script.google.com and create a new project.
2. Replace the contents of `Code.gs` with this folder's `Code.gs` and save.
3. Select the function `setup`, click **Run** and approve the permissions. The log shows the link to the Sheet.
4. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**.
5. Put the URL (ending in `/exec`) in `form_endpoint` in `_config.yml`.

## Change who receives the submissions

**Project settings > Script properties > `NOTIFY_EMAIL`**. Takes effect immediately. It starts as the account's own address.

## Change the code

**Deploy > Manage deployments > Edit > Version: New version**. This keeps the same URL.

## Move to another Google account

Repeat the set up in the new account, set `NOTIFY_EMAIL`, update `form_endpoint`, then archive the old deployment.
