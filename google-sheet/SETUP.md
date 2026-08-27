# Sending both website forms into one Google Sheet

Two forms feed one spreadsheet, each on its own tab:

| Form | Where it lives | Tab it writes to |
| --- | --- | --- |
| Contact enquiry | `/contact-us/` | **Contact Enquiries** |
| Brochure download | "Download Brochure" in every footer | **Brochure Downloads** |

Both post to a single Google Apps Script Web App. Nothing else is needed — no
server, no paid form service, and the site stays a plain static build.

---

## Step 1 — Create the spreadsheet

Upload [`Anix-Website-Leads.xlsx`](Anix-Website-Leads.xlsx) — it is one
workbook already containing both tabs, with the headings in place, formatted
and frozen.

1. Open <https://drive.google.com> and drag the file in.
2. Double-click it, then **Open with → Google Sheets**.
3. **File → Save as Google Sheets** (this converts it from Excel to a real
   Sheet — the Apps Script can only write to a Google Sheet, not to an
   uploaded `.xlsx`). You can delete the leftover `.xlsx` in Drive afterwards.

You should now have one spreadsheet with two tabs: **Contact Enquiries** and
**Brochure Downloads**.

> Prefer to start from an empty sheet? Go to <https://sheets.new> and skip
> straight to step 2 — the script creates both tabs and their headings by
> itself the first time a form is submitted. The workbook above just lets you
> see the columns up front.
>
> Either way the tab names must stay exactly `Contact Enquiries` and
> `Brochure Downloads`; the script matches tabs by name.

## Step 2 — Add the script

1. In the spreadsheet: **Extensions → Apps Script**.
2. Delete the sample `function myFunction() {}`.
3. Paste the entire contents of [`Code.gs`](Code.gs).
4. Click the **Save** icon.

## Step 3 — Deploy it as a Web App

1. **Deploy → New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Fill in:
   - **Description**: `Anix website forms`
   - **Execute as**: **Me** (your account — it needs permission to write)
   - **Who has access**: **Anyone** ← must be *Anyone*, not "Anyone with Google account"
4. **Deploy**. Google asks you to authorise: **Review permissions → choose your
   account → Advanced → Go to (project) → Allow**. The "unverified app" warning
   is expected — it is your own script.
5. Copy the **Web app URL**. It looks like:

   ```
   https://script.google.com/macros/s/AKfycbx..................../exec
   ```

**Check it works:** paste that URL into a browser tab. You should see

```json
{"ok":true,"service":"Anix form collector","forms":["contact","brochure"]}
```

## Step 4 — Point the website at it

**Already done.** The live deployment URL is set in
[`assets/js/main.js`](../assets/js/main.js) at `SHEET_ENDPOINT`, in the "sheet
feed" section. Both forms read that one line:

```js
var SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxbQDR0.../exec';
var SHEET_TOKEN = '';
```

If you ever redeploy in a way that changes the URL (**Deploy → New deployment**
creates a *new* URL; **Manage deployments → edit → New version** keeps the old
one), replace it here.

The asset cache-buster is at `main.js?v=6`. Any time you edit `main.js` or
`styles.css`, bump it again in every `index.html` (`?v=7`, and so on) so
returning visitors do not keep a cached copy.

## Step 5 — Test

**Already done** — both forms were submitted against the live deployment and
both returned success. Two rows marked `TEST` / `DELETE THIS ROW` are sitting
in the spreadsheet; delete them whenever you like.

To repeat the test yourself at any time:

1. Open `/contact-us/`, fill the form, submit. You should see
   *"Thank you — your enquiry has been received."* and a new row on
   **Contact Enquiries**.
2. Click **Download Brochure** in any footer, fill name/email/phone, submit.
   The PDF downloads and a row lands on **Brochure Downloads**.

---

## The columns

Column order is set by the `FORMS` map at the top of `Code.gs`. Each entry is
`['payload key', 'Column heading']` — the payload key is the form field's
`name` attribute, so they map 1:1 with the HTML.

**Contact Enquiries**

| # | Heading | Form field |
| --- | --- | --- |
| 1 | Timestamp | *(added by the script)* |
| 2 | Subject | `subject` |
| 3 | Salutation | `salutation` |
| 4 | First Name | `first_name` |
| 5 | Last Name | `last_name` |
| 6 | Company | `company` |
| 7 | Company Type | `company_type` |
| 8 | Job Responsibilities | `job` |
| 9 | Email | `email` |
| 10 | Phone Country Code | `phone_code` |
| 11 | Phone | `phone` |
| 12 | Mobile Country Code | `mobile_code` |
| 13 | Mobile | `mobile` |
| 14 | Website | `website` |
| 15 | Street | `street` |
| 16 | Street No. | `street_no` |
| 17 | Zip Code | `zip` |
| 18 | City | `city` |
| 19 | Country | `country` |
| 20 | Language | `language` |
| 21 | Division | `division` |
| 22 | Brands | `brands` |
| 23 | Message | `message` |
| 24 | Consent | `consent` (Yes/No) |
| 25 | Page URL | *(added by the site)* |

**Brochure Downloads**

| # | Heading | Form field |
| --- | --- | --- |
| 1 | Timestamp | *(added by the script)* |
| 2 | Name | `name` |
| 3 | Email | `email` |
| 4 | Phone | `phone` |
| 5 | File | *(the PDF requested)* |
| 6 | Page URL | *(page they downloaded from)* |

### Changing or adding a column

Edit the `fields` list in `Code.gs`, then **Deploy → Manage deployments →
edit (pencil) → Version: New version → Deploy**. Existing rows keep their old
layout, so for a clean sheet delete the tab and let it rebuild.

---

## Good to know

- **Always redeploy as a *new version*** after editing `Code.gs`. Saving alone
  does not change what the live URL runs.
- **The `/exec` URL is the live one.** `/dev` only works while you are signed
  in and will fail for visitors.
- **Email alerts on every row:** in the spreadsheet, **Tools → Notification
  settings → Notify me when… any changes are made → immediately.**
- **If the sheet is unreachable**, the contact form automatically falls back to
  opening the visitor's mail client addressed to info@anixindustries.com, and
  the brochure still downloads. You lose the row, never the lead.
- **Spam:** the endpoint is public by design. If you start getting junk, set
  `TOKEN` in `Code.gs` to any random string and put the same string in
  `SHEET_TOKEN` in `main.js`. It stops drive-by bots, but since it ships in the
  page source it is a speed bump, not a secret.
- **Data protection:** the contact form already collects consent, and the
  brochure dialog states the details are used only to follow up. Keep the sheet
  restricted to people who need it.

## If a submission does not arrive

| Symptom | Cause | Fix |
| --- | --- | --- |
| Contact form opens the email app instead of confirming | `SHEET_ENDPOINT` is empty or the request failed | Re-check step 4; confirm the `/exec` URL loads the JSON from step 3 |
| Browser console shows a CORS error | Deployment access is not **Anyone** | Redeploy with "Who has access: Anyone" |
| `{"ok":false,"error":"unknown form: ..."}` | Payload `form` value does not match a key in `FORMS` | Should be `contact` or `brochure` |
| Nothing at all, no error | Old cached `main.js` | Bump `main.js?v=` and hard-reload |
