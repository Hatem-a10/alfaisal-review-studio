"""Run with the same BodyParts3D 4.3 checkout and dependencies as build-lecture-models.py."""
from pathlib import Path
import runpy
import sys

builder = runpy.run_path(str(Path(__file__).with_name('build-lecture-models.py')))
source = builder['Source'](sys.argv[1])
red, blue, muscle, bone, gut = [builder[k] for k in ['RED', 'BLUE', 'MUSCLE', 'BONE', 'GUT']]
gold, pink, green, liver = [builder[k] for k in ['PANCREAS', 'STOMACH', 'GALL', 'LIVER']]
violet = (.48, .36, .62)
pelvis = [('Right hip bone', '3152', bone), ('Left hip bone', '3288', bone)]
duodenum = ('Duodenum', '2573', gut)
pancreas = ('Pancreas', '2629', gold)
stomach = ('Stomach', '2564', pink)
spleen = ('Spleen', '2561', builder['SPLEEN'])
portal = ('Portal vein', '3082', blue)
gall = ('Gallbladder', '2817', green)
scenes = {
 'git-wall': [
  *pelvis, ('Linea alba', '1448', bone), ('Right external oblique', '1452', muscle),
  ('Left external oblique', '1452M', muscle), ('Right inguinal ligament', '7307', gold), ('Left inguinal ligament', '7211', gold),
  ('Right inferior epigastric artery', '3604', red), ('Left inferior epigastric artery', '3511', red),
  ('Right external iliac artery', '3567', red), ('Left external iliac artery', '3466', red)],
 'git-oral': [
  ('Mandible', '3289 6399', bone), ('Hyoid bone', '3201', bone), ('Tongue', '2761', pink),
  ('Genioglossus', '2738 2750', muscle), ('Mylohyoid', '1562 1583', builder['MUSCLE_3']),
  ('Geniohyoid', '1559 1580', muscle), ('Sublingual glands', '2765 2767 4643', gold),
  ('Submandibular glands', '2766 2768', green), ('Superior pharyngeal constrictor', '2747 2759', muscle),
  ('Middle pharyngeal constrictor', '2742 2754', builder['MUSCLE_2']), ('Inferior pharyngeal constrictor', '2740 2752', muscle)],
 'git-foregut': [
  ('Esophagus', '2563', gut), stomach, duodenum, pancreas, spleen, ('Celiac trunk', '3421', red),
  ('Left gastric artery', '3499', red), ('Right gastric artery', '3594', red), ('Splenic artery','3420 3544 3640',red),
  ('Common hepatic artery', '3078', red), ('Superior mesenteric artery', '3644', red), portal, ('Splenic vein', '3641', blue)],
 'git-bowel': [
  duodenum, ('Jejunum', ' '.join(map(str,range(2606,2629))), pink), ('Ileum', ' '.join(map(str,range(2574,2606))), gut),
  ('Mesentery of the small intestine','4650',gold), ('Appendix', '2565', violet),
  ('Ascending colon', '2566', builder['MUSCLE_2']), ('Transverse colon', '2572', muscle),
  ('Descending colon', '2567', builder['MUSCLE_3']), ('Rectum', '2571', pink),
  ('Superior mesenteric artery', '3644', red), ('Inferior mesenteric artery', '3442', red)],
 'git-portal': [
  ('Liver', '1858 2409 2816 2818 2819 2820 2821 2822 2823 2824', liver), gall,
  ('Cystic duct', '3080 4526', green), ('Common hepatic duct', '3079', green),
  ('Right hepatic duct', '3123', green), ('Hepatic artery proper', '3081', red),
  ('Right portal vein', '3122', blue), ('Left portal vein','3102',blue), portal,
  ('Splenic vein','3641',blue), ('Superior mesenteric vein','3647',blue), ('Inferior mesenteric vein','3443',blue),
  ('Left gastric vein','3500',violet), ('Right gastric vein','3595',violet), pancreas, spleen, duodenum],
 'git-pelvic-floor': [
  *pelvis, ('Rectum', '2571', pink), ('External anal sphincter', '1450 1450M', muscle),
  ('Puborectalis', '2546 2551', gold), ('Pubococcygeus', '2545 2550', builder['MUSCLE_3']),
  ('Iliococcygeus', '2544 2549', builder['MUSCLE_2'])],
}
for key, spec in scenes.items():
    if sys.argv[2:] and key not in sys.argv[2:]:
        continue
    parts, labels = [], {}
    for label, ids, colour in spec:
        name = label.lower().replace(' ', '-')
        limit = 18000 if label in ('Jejunum', 'Ileum', 'Liver') else 5500
        parts.append((name, *source.part(['FJ'+i for i in ids.split()], limit), colour))
        labels[name] = label
    builder['write'](key, builder['fit'](parts), builder['BP3D_CREDIT'], labels)
