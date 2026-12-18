// Renal "mega lectures" gather every lecture of one discipline into a single lesson. Students see only the
// separate lectures (owner, 2026-12-08, PR #517); the owner and admins can show the mega lectures for
// themselves with the "Mega lectures" admin setting. This small map is shared by the browser and the server
// (booklet slices), so it holds no lesson content.
export const renalMegaParts = Object.freeze({
 'REN-HISTO': Object.freeze(['REN-A5','REN-A6','REN-A9']),
 'REN-EMBRYO': Object.freeze(['REN-A8','REN-A10','REN-A14']),
});
