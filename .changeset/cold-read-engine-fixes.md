---
'@brewflocktechnologies-ui/theme-engine': patch
---

Make the command line kinder to a first-time user. A file that starts with a byte order mark is read. A folder that does not exist says so and exits with 2. A bad tenant id is explained in a sentence. `check` says why it could not reach the app (for example, that nothing is listening). `report` lists the logo, favicon, font files and icons that were used, and its contrast table has a header for the last column. `validate --stage b` says that the platform has stage B switched off.
