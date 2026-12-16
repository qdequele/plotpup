# PlotPup on the App Store

## Version 1.0 release checklist · 2026-12-16

[App Store Connect](https://appstoreconnect.apple.com/apps/6845740532/distribution)
uses bundle ID `com.qdequele.Cinemax`. The draft has build 32 (1.0.0) selected.
Automatic release remains enabled. Approval by Apple will trigger release after submission.

- [x] Check the five listings against `store.config.json` and open all 15 localized marketing, support
  and privacy links for en-US, fr-FR, es-ES, de-DE and it.
- [x] Set copyright and free pricing. Verify 174 current storefronts are available on release.
  Mainland China is excluded. Future storefronts need a separate decision.
- [x] Verify production migrations and deploy the account deletion function. A signed-out
  request returned 401. This check did not delete an account.
- [x] Save the private review contact, password login and reviewer notes in App Store Connect.
  Keep downloaded review metadata outside source control because it can contain the password.
- [x] Verify three processed iPhone screenshots for each of the five locales.
- [x] Save the confirmed content rights declaration and draft all eight App Privacy disclosures.
- [x] Save the age questionnaire with Apple’s calculated rating and regional classifications.
- [ ] Review and publish App Privacy separately when authorized.
- [ ] Verify support email delivery, email sign-in branding and daily moderation coverage.
- [ ] Check the demo login and library restore on TestFlight. Test account deletion separately
  with a disposable account, including Sign in with Apple revocation and public search removal.
- [ ] Review the final draft and obtain submission approval.

## App information

| Field | Value |
| --- | --- |
| Name | PlotPup |
| Subtitle (30) | TV & movie tracker |
| Primary category | Entertainment |
| Secondary category | Lifestyle |
| Content rights | Third-party content includes TMDB images and data and JustWatch availability. The publisher confirmed rights in all launch territories. |
| Age rating | 13+ in 172 regions, 16+ in Brazil and Vietnam, 12+ in South Korea |
| Privacy policy URL | https://plotpup.com/privacy?lang=en |
| Support URL | https://plotpup.com/support?lang=en |
| Marketing URL | https://plotpup.com/?lang=en |
| Copyright | 2026 QFactory |
| Price | Free |

### Age rating questionnaire

Profiles and recommendation notes count as user-generated content and messaging. The app has
no social feed or age assurance mechanism. Occasional mature references, suggestive material
and violence in catalogue images and descriptions were classified as infrequent. Review these
assumptions if the catalogue changes. The privacy policy excludes children under 13 even where
the local storefront classification is lower.

## Listing text

Use the five localized entries in [store.config.json](../store.config.json) as the source for copy and links.
Review the changes before running `npx eas-cli@latest metadata:push`.

## App Privacy working notes

Apple has an unpublished draft. All eight categories are linked to the account, used for app
functionality and excluded from tracking. The publisher confirmed no advertising, cross-app tracking
or retention of identifiable searches or diagnostics. Revisit these answers if providers change.

| Apple data type | What it is in PlotPup | Purposes |
| --- | --- | --- |
| Contact Info → Email Address | Sign-in email, or Apple's relay address | App Functionality |
| Contact Info → Name | Display name (from Apple on first sign-in, or typed) | App Functionality |
| Identifiers → User ID | Account id, username | App Functionality |
| User Content → Other User Content | Watch history, ratings, favourites, reactions, cards, bio | App Functionality |
| Contacts | In-app friendships (social graph). No phone address book access. | App Functionality |
| User Content → Emails or Text Messages | Recommendations with notes, sender and recipient | App Functionality |
| Usage Data → Product Interaction | Synced viewing progress | App Functionality |
| User Content → Customer Support | Reports about other users | App Functionality |

## Review account and screenshots

The dedicated reviewer signs in with a password without an email code. A fresh backend sign-in
returned two shows and six movies, including three watched movies. Keep this account available for review.

Each locale under `store/screenshots/` has three 1320 × 2868 iPhone screenshots, ordered by filename.
The simulator used a sample library with sync disabled and timed navigation between Watch Next,
Movies and Cards. The movie and episode titles use the original sample catalogue. Legacy images
are in `store/archive/showframe/` and should stay out of uploads.

## Review risks

- Confirm the account requirement is justified by library backup and social features.
- Verify [Apple token revocation](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple)
  on a disposable account before submission. See the rollout notes below.
- Reports arrive in the Supabase `reports` table. Assign someone to handle them within the time
  promised on the support page.

## Apple account deletion rollout

On 2026-12-16 Apple processed TestFlight build 32 and Supabase deployed function version 3.
Both signing secrets were verified by digest. A signed-out request returned HTTP 401.
The physical-device deletion test remains pending.

Build 32 requests a fresh Apple authorization code at deletion time for accounts linked to Apple.
This works for existing accounts without saving a refresh token at sign-in. Earlier builds
cannot supply the code and will need an update to delete an Apple-linked account.

1. Use a Sign in with Apple key for the primary App ID associated with `com.qdequele.Cinemax`.
   Set `APPLE_SIGN_IN_KEY_ID` and `APPLE_SIGN_IN_PRIVATE_KEY` in Supabase Edge Function secrets.
   The private key is the full PKCS#8 PEM. Keep it out of the app, source control and build logs.
2. Deploy `supabase functions deploy delete-account` to the linked production project after
   configuring the key. Retain JWT verification. The server verifies the Apple identity and
   revokes the grant before deleting the Supabase account. A failed exchange or revocation
   must leave the account intact.
3. On a physical iPhone, cancel Apple confirmation and check the account is still usable.
   With a disposable Apple-linked account, confirm deletion and verify that PlotPup no longer
   appears as authorized in Apple Account settings. Verify email-only deletion separately.
   Never use the App Review account for these tests.
