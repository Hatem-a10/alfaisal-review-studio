# Add a course in staging

Sign in as the staging owner, unlock Admin Settings and open **Admin Control Center → Courses → Course Builder**. Built-in subjects continue to use the source registry. The builder manages the courses you create here.

1. In **Course manager**, choose New course. Give it a unique permanent code such as BIO123, a short label, a full name, a batch, an icon and a color. Save with visibility off for an owner-only draft. Use Save to staging regularly. You can restore the previous saved revision, including its visibility.
2. In **Lecture editor**, add lectures, group them by subject and enter an overview. Add an objective, teaching notes and the relevant slide number for each topic. Attach the original slides and transcription as PDFs up to 32 MB each. Adjust lecture order in Course manager. Renaming an existing lecture keeps its ID.
3. In **Assessments**, add one set per booklet chapter or extra question bank and link it to the relevant lecture. Add each official exam or TBL as a separate set with its own title and batch. Paste text or read a text PDF. Review the result against the original, correct extraction errors, apply the questions and confirm the official source. Previous exams & TBLs only displays interactive official papers. Keep mocks, practice questions and booklets separate.

   Use this format, with each choice on its own line.

   ```text
   Page 2
   1. Which number is even?
   A. Three
   B. Four
   Answer: B
   Explanation: Four is divisible by two.

   2. Give an example of an even number.
   Model answer: Four.
   ```

   Written responses are for official papers. The importer reads selectable text. Check missing diagrams, scanned pages, mathematical notation and answer tables manually. Changing a question, option or key gives it a fresh identity so existing answers cannot silently change meaning.
4. In **Lab manager**, choose the lecture and name the item. For OLYVIA, select the enclosing directory containing the .vsi and its matching _specimen_/stack10002/frame_t.ets tissue stack, or select the two files together. The importer supports single-plane 512-pixel JPEG pyramids and prepared .rslide files. Check the tissue preview. For anatomy, supply a licensed, self-contained binary glTF 2 (.glb) up to 32 MB with unique, descriptive mesh node names, without textures or compression. Include attribution and license. Use a WebGL-capable browser. Check the atlas colors and framing. Click **Attach to lecture** and keep the page open while uploading. Save after attaching.
5. In **Academic settings**, check grade thresholds, syllabus weights, mock size and time limit, subject percentages and spaced review intervals. Each populated weight table must total 100%. Blank tables keep student-defined grade weights or random mock selection.

To check the result, enable **Visible to staging students**, save, reload and use the existing Student view. This makes the course available to staging accounts. Check Learn, Library, Practice, both lab shortcuts and Examplify. To hide it again, clear visibility and save. Production is separate.
