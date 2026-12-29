# Microsoft sign-in with Better Auth

Use the existing Alfaisal.Review registration in Microsoft Entra. Check the approved Web redirect URI for each environment. Production uses `https://alfaisal.review/api/auth/callback/microsoft`. Staging uses the same path on its own origin.

Store the Application ID as `MICROSOFT_CLIENT_ID` and the secret value as `MICROSOFT_CLIENT_SECRET` in the target Worker configuration. Keep credentials and expiry reminders private. Obtain approval before changing live authentication.

Check that the public auth configuration lists Microsoft, the sign-in button opens the correct application, and a returning account still sees its own progress. Test sign-out and a fresh session. Keep unrelated registrations and callback URLs intact.
