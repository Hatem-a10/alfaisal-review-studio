# Admin Control Center

The control center runs on independent Cloudflare deployments. Use synthetic accounts in staging and preserve the separate production D1 and R2 bindings.

## Roles and access

| Role | Access |
| --- | --- |
| Owner | All sections, student account operations, grants, revision approval, site controls |
| Creator | No Control Center. Posts Bite-sized videos, Bite-sized questions and lab questions in Creator Studio, and edits or deletes their own posts until they are approved |
| Student | Own study account, approved resources and notices, own reports |

Better Auth verifies the session and subject. The deployment's immutable owner subject determines ownership. `REVIEW_STUDIO_CO_OWNER_IDS` (Worker secret, comma-separated account IDs) adds co-owners with the same access; each still unlocks with the Admin phrase, and no owner can edit, suspend or delete another. D1 assigns and revokes staff roles. An owner enters the Admin phrase once per account. That unlock is stored in D1 (`review_accounts.admin_panel_unlocked`), covers every owner action on any device, and stays when the phrase is replaced: set the column to 0 to ask again. Production also needs a sign-in proof from the last ten minutes for owner writes (`REVIEW_STUDIO_OWNER_REAUTH=1`, a code sent by email). Leave `REVIEW_STUDIO_OWNER_REQUIRE_MFA` unset. The current verification flow uses email codes. Site controls use same-origin POSTs. Changing the owner subject, the phrase verifier or MFA policy requires normal secret management outside the browser.

The older account-directory endpoint is retired in managed deployments. Account views show identity, assignment, dates, onboarding, status and storage totals. They do not return private document listings, snapshots, individual answers or Anki content. Suspension blocks server access, including previously signed-in sessions. Session revocation uses the Better Auth session table in D1. Restoring access is independent from restoring a revoked session. An onboarding reset asks the student to revisit their profile and leaves academic results and existing files intact.

Only owners use the Control Center. They grant and remove the Creator role under **Creators & roles** or **Students → Actions → Change role** (stored in D1 `control_settings` as `staff-admin:<account id>` = `creator`). The Admin, Content Editor and Moderator roles were removed in December 2026: rows saved under those roles are ignored and give no access.

**Course Coverage** opens on REN 123. It compares shared slides, transcripts, recordings, usable topic questions and reviewed booklet MCQs by lecture. Use **Show gaps only** to narrow the list and open the corresponding lesson section. The view shows catalog coverage. Use **Storage & Backups** to check the stored files.

Lecture change log and Weak areas are off by default. Owners can enable either under **Overview → My study tools**.

## Academic publishing and moderation

Use Academic Management to preview and validate a draft, publish it, or restore an earlier revision. Assignments and targeted notices use the effective class, section and lab group. Overrides are reversible and preserve existing study history. Schedule changes require verified time and audience details, and overlapping entries are rejected.

The resource catalog stores approved PDFs, images and Anki packages in private R2. It detects duplicate active uploads by SHA-256, records replacements, supports archival and checks registered objects for missing links. Student access uses authenticated downloads. Existing academic assets continue through their existing catalog paths.

Report Question is available in question views, including Examplify, with no answer disclosure during an active exam. Approved wording and explanation updates are visible in question review. Changes to choices and correct answers are recorded for a reviewed question-bank release, so a correction cannot change an existing attempt's scoring key.

Announcements can be drafted, previewed, scheduled, updated and archived. Delivery is filtered by the student's verified assignment and the publication window.

### Question Editor

Owners edit questions directly in the site. Open **Content → Question Editor** in the Control Center, the **Edit** tile beside a set on a lecture's Questions page (Booklet, Lecture questions, Anzhelika's, Past TBL, Bite-sized), or the **Edit** chip on a question in practice. Creators and students see none of these, and the server rejects their requests.

- Browse course → lecture → set, filter lecture questions by topic, and search the set or every lecture question in the course.
- Edit the stem, choices, correct answer, extra accepted answers, per-choice explanations and the explanation, with a live preview. Ctrl/⌘ S saves; Alt ↑/↓ moves between questions.
- SAQs (short-answer and practical questions in the Booklet, Past TBL, Anzhelika's and Bite-sized sets) are edited too: the stem, the model answer and an optional explanation. Filter a set to MCQs or SAQs beside the set tabs. New questions in those sets can be either type; lecture question sets stay multiple choice. Students see SAQs as self-checks under the set and reveal the model answer.
- Images: add images above the question, below it, or under the explanation (Add image, drag and drop, or paste). Each image gets a description and can be moved or removed. Uploads are PNG, JPEG, WebP or GIF up to 5 MB, stored once in R2 under `admin/question-images/<sha256>` and served only to signed-in users from `/api/control-center/student/question-image/<sha256>.<ext>`. A question can have 12 images.
- Add questions with **Add question** at the top (Bite-sized sets start empty and are filled this way), delete them, and reorder a set or a lecture topic. **Delete question** takes a question away from students and keeps it, with its history, behind **Show deleted**, where **Restore question** brings it back.
- Every save keeps a version. **Undo last save**, **Version history → Restore** and **Restore original** go back; the last 25 versions are kept.

Edits are an overlay in D1 `control_settings` (`qedit:<question id>` and `qorder:<set>` keys, no schema change) on top of the static question data, and survive deploys. Question IDs and choice positions never change, so saved answers keep pointing at the same choice. The trash button beside a choice keeps it in `options` and lists its position in `removedChoices`; `ExamEngine.choices` leaves it, its letter and its reason out of what students see. **Restore** under the choices brings it back. The correct choice can't be deleted until another one is marked correct, and at least 2 choices stay. A student who had picked a deleted choice keeps any recorded result, and in an unfinished set the question opens unanswered again. Taken mock exams keep their own copy of each question. Signed-in students read the compact overlay from `/api/control-center/student/question-edits` (no history); `public/question-edits.js` applies it to the lesson bank, the MOL/REN and GIT/MOL 2 booklets and the lecture sets. Writes are rate-limited and audited (`question.edit`, `question.create`, `question.hide`, `question.restore`, `question.revert`, `question.order`); owner writes need an unlocked owner account like other owner writes. The CVP archive booklet and OSPE stations are not covered.

## Creator Studio

A sidebar tab under Library that only owners and creators can see (`public/creator-studio.mjs`; `lib/bite-videos.mjs` checks the role on every request and answers 404 to everyone else).

- Creators choose a course, subject and lecture, then upload an MP4, MOV or WebM file (up to 4 GB) or record the screen on a computer, with their face in a circle on it if they want. They pick its corner before recording, and can pause, pick another one and resume. There is no camera-only recording. The post waits for an owner.
- While recording, bars show the microphone level. The list of microphones beside them works at any moment and the choice is remembered in that browser. After 5 seconds of nothing the page says so. The finished file is read back too, and a recording without sound is flagged before it can be sent.
- A video can be trimmed before it is sent (`public/video-clipper.mjs`, with Mediabunny from `public/vendor/`): the start, the end and parts in the middle. The moments the recorder page was in the shared picture are cut as soon as a recording ends, found by a row of colours the page shows while recording (a second screen that is not shared changes nothing). Auto trim also takes out silences of 2 seconds or more and leaves half a second on each side (`quietParts`). Each cut can be put back. The browser makes the shorter video when the post is sent; the original is only read, so nothing is lost if a cut fails. It needs a browser with WebCodecs video and audio encoding.
- The lecture is chosen before the video can be picked or recorded. A video can carry the PowerPoint made for it (one .pptx, up to 50 MB). It is approved with the post and stays in Creator Studio: owners and its creator can open and download it, students never see it.
- Owners approve, deny, take down, delete and post their own videos. They can also edit a creator's video before deciding: approving publishes the edited version, denying sends it back with the note. The creator's own file is kept (and counts toward storage) until the approval or the creator's next upload; "Use the original" returns to it. Owner decisions need an unlocked owner account. An approval names the exact version the owner opened, so a video swapped in meanwhile is refused.
- Either side can add written or voice messages (up to 10 MB). Students never see them, or who made the video.
- Approved videos appear at the top of **Videos** on their lecture in Learn, under **Bite-sized videos**. A lecture with no video has no Videos button.

**Lab questions** follow the same rules. **New lab questions** opens the chosen Microscope Lab slide or 3D model with a question form beside it (`public/lab-question-maker.mjs`). On a slide, each question is one pointer (arrow, small dot or large dot) and students type the answer. On a model, the creator highlights structures and picks how students answer: they see them highlighted and type, they type while the place stays hidden, or they point to it. A set can be saved as a draft, which owners do not see, then sent for approval.

- The first approved set for a slide or model replaces all its built-in questions, and on a slide its built-in labels too. Nothing else has to be switched. More approved sets add to it. When the last one is taken down or deleted, the built-in questions come back.
- On a slide, "What is this structure?" questions also become its labels.
- A slide set applies only to a scan of the same size, so a replaced scan falls back to the built-in labels.
- The heart model keeps its own quiz and cannot take sets yet.

**Bite-sized questions** follow the same rules. **New Bite-sized questions** picks a lecture and opens the owners' question editor (`public/admin-question-editor.mjs`) with `target.set`: the same form, images and live preview, with a numbered button per question instead of the lecture list, question list and search. It saves the whole set to the post, never to the owners' `questions` routes, which refuse creators. Images go through `student/bite-videos/image` and are erased with the post unless another question uses the same file. Approved ones fill **Questions > Bite-sized questions** on that lecture.

- They reach students through the question-edits overlay as added questions (`lib/admin-questions.mjs`), with IDs `bite-<post>-<question>`, so practice, review and the question editor treat them like owner-added ones.
- After approval, owners change them in the question editor. Taking a set down moves those changes back into the post.

**Owners can edit** any waiting or returned set themselves (**Check and edit**), then save, or save and approve. Approved lab sets can be edited too, and change for students at once. If the creator has the same set open, the older copy is refused instead of overwriting the newer one. The post shows who edited it. Only owners see how much video storage is used.

A set is a post with `target` (`slide:<id>`, `model:<id>` or `lecture:<id>`) and `questions`. Labs read approved questions from `/api/control-center/student/bite-videos/questions/<target>`; if that fails, they use the built-in ones.

Videos are for watching on the site only. The player has no download, picture-in-picture, casting or right-click menu, and shows the viewer's email over the picture. The server refuses a request that does not come from a video player on this site and tells browsers not to store the file. This deters copying; it cannot stop a determined person or a screen recorder (that needs paid DRM). Safari's own full screen hides the email.

Posts are JSON in D1 `control_settings` (`bvideo:<post id>`), with no schema change. Files are private R2 objects under `bite-videos/<post id>/`. Uploads go up in 8 MB parts, because Cloudflare limits one request to 100 MB. All videos together can use 50 GB (`STORAGE_LIMIT`), counting uploads in progress. Delete erases the post, its messages and all its files at once; there is no trash. The next upload and a daily run (`sweepVideos`) finish deletes that failed and clear uploads abandoned for a day and files no post uses. Deleting an account erases its unapproved posts and keeps approved videos without the name.

## Analytics and operational data

Every student account automatically reports study counts. There is no opt-out. The dashboard counts accounts with received totals, including zero scores. The dashboard suppresses study totals for cohorts with fewer than five participating accounts. Operational counts and report categories are aggregate. Audit entries store role, operation, target reference and time, with a 90-day application retention window.

The storage dashboard distinguishes registered shared files, personal file totals, logical progress bytes and sampled R2 object sizes. Large listings disclose partial coverage. Unmatched objects are candidates for investigation. The dashboard has no deletion or restore operation. Provider-wide metrics, historical growth, encrypted backup jobs and verified restore receipts require separate configuration and operational authorization. Backup receipts report status only after an external job records a verified result for the current environment.

## Staging schema

Apply the additive scripts in order to the existing staging database after the Phase 1 and 2 schemas. They may be rerun.

1. `staging/admin-control.sql`
2. `staging/admin-academics.sql`
3. `staging/admin-content.sql`
4. `staging/admin-resources.sql`

Roll back code through the staging Worker deployment history. Keep additive tables and archived R2 revisions for later investigation. Production uses its own Better Auth configuration, D1 and private R2. Its approved owner policy requires recent first-factor verification and an account unlocked with the Admin phrase. Any change to that policy requires owner approval. See the [release runbook](PRODUCTION-READINESS.md) for recovery and production verification.

### Student account details

Students defaults to most recently active and shows academic group, account status and onboarding where relevant. The owner sees the Better Auth account avatar on each row and can open **View account** for audited recent sign-ins. The sign-in history uses browser and device labels supplied by Better Auth.

**Profile history** shows the owner the latest 30 recorded revisions per account, including in-app profile pictures, display name, academic assignment, English schedule, and changes to the verified email or sign-in name observed by Review Studio. A timestamp and previous and updated values appear for each revision. History starts when the feature is installed. Earlier records and changes to avatars made directly in Better Auth are unavailable. The additive `staging/profile-history.sql` schema must be applied to the appropriate database before rollout and separately approved for production.

**Edit information** lets the verified owner correct a Review Studio display name, student-number override, class, section, verified lab group and English schedule. Corrections are a reversible overlay. Better Auth email, identity and permissions stay separate. **Clear group correction** removes only the group fields. **Clear profile corrections** returns all fields to the student's selections.

Active time is estimated in five-second intervals while a tab is visible, focused and recently interacted with, or while visible video is playing. Simultaneous intervals across tabs and devices count once per account. Students shows the last observed study activity and the total tracked since the new measurement began. Older minute counters remain available as historical data in storage.

**People → Students → View account → Booklet progress** lets the unlocked owner read aggregate attempted and solved counts from the latest synced snapshot for all students. The server logs the lookup, checks the account-specific storage key and returns no questions or student responses. Solved matches Practice, including self-checked entries and grouped repeats. A missing save or unavailable pack is distinct from zero progress.

**Questions & reports → Reports** shows the sender’s current profile name or sign-in name to the owner, with the account identifier under Report details. Other roles and the report CSV omit sender fields.

**Trends** is available to the owner. It shows active accounts, time by feature, device family, operating system, browser, reported device models, and iOS and iPadOS version information over 7 or 30 days, grouped by Riyadh date. The owner’s own usage is excluded. Device and feature labels come from allowlisted categories and browser-reported fields. Exact Apple models and OS versions appear when provided, and estimates are labelled. The activity endpoint stores normalized labels and short-lived duplicate checks in the existing account JSON. Daily totals older than 30 days age out of Trends, and are dropped from an account’s JSON on its next activity report.

### Previous courses and active workspace

**Site Controls → Offer CVP 112 in Learn's course checklist** is enabled by default. CVP then sits in the checklist behind **Edit** on Home's Learn band with its original lesson, question, and material IDs, and has no active review due dates. Turning the setting off restores the previous course navigation and scheduling. Existing review timestamps, booklet attempts, files, and grades are retained.

REN 123 currently uses the verified autumn timetable, academic group rules, and official final and OSPE events already registered in the app. The first ten Renal sources are listed in [the source intake](../content-audits/renal-source-intake.md).
