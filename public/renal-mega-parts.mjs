// Renal "mega lessons" gather every lecture of one discipline into a single lesson (owner, 2026-12-07:
// "combine all the histology lectures and all embryo together into 1 mega lesson for each one").
// The source lectures stay as they are, with their own IDs and progress. This small map is shared by the
// browser and the server (booklet slices), so it holds no lesson content.
export const renalMegaParts = Object.freeze({
 'REN-HISTO': Object.freeze(['REN-A5','REN-A6','REN-A9']),
 'REN-EMBRYO': Object.freeze(['REN-A8','REN-A10','REN-A14']),
});
