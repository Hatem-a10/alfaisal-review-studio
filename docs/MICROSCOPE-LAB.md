# Microscope Lab

Labs → Microscope Lab follows the selected course. GIT 113 is the default. The five histology lesson shortcuts put the relevant group first and include a return to the lesson. The Renal catalog opens when REN 123 is the course chosen in Learn. OpenSeadragon loads on first use and reads the tiles needed at the current magnification from authenticated, range-enabled storage.

## MSK 112

The 18th Batch lab presentations contain embedded OneDrive links. Follow these links during intake and inspect the companion directories before deciding whether a scan is available. Never include private share URLs in the app.

The private `materials/msk112/microscope/catalog-v1.json` contains 13 scan views. A2 and A6 share skeletal muscle. A11 covers cartilage, A13 covers bone structure and A16 covers ossification and related specimens. The two transverse compact bone scans show the same section under different acquisition settings. The stacked scan uses its central focal plane. The disc uses the full-resolution single-plane series. The viewer supports zoom and pan on one plane per view.

The special-stain elastic cartilage scan captured a narrow strip without identifiable tissue at high resolution. Two other bone files lacked matching companion folders. The separate skin collection requires additional access. Recheck these sources before adding further cards.

## GIT 113

The private `materials/git113/microscope/catalog-v1.json` contains 19 whole-slide specimens. The groups for GIT-H1 through GIT-H5 cover the oral cavity and salivary glands (6), esophagus and stomach (4), small intestine and pancreas (4), large intestine (3), and liver and biliary tract (2). The lab guide also lists a glass slide of foliate papillae. The shared folders have no corresponding digital scan.

Keep the Olympus VSI and corresponding ETS files together. Validate the full tissue series with Bio-Formats. The converted scans use a 512-pixel grid with zero overlap, retaining the native JPEG tissue tiles. Each catalog group has a `lectureId`. Each slide has a stable `git-` ID, `course` set to `GIT`, the lecture ID, accession, specimen name, byte size and ordered parts. For `overview`, record the absolute byte offset and length of the single tile at level 9, including the four-byte prefix and index length in the offset. The picker reads this tile directly from the scan. Keep source files and the private catalog out of Git and register only paths, byte counts and hashes.

## Renal archive

The Renal catalog uses the professor’s [Kidney and Lower Urinary Tract folders](https://drive.google.com/drive/folders/1xIYZylMv6aaEjZEw_WGc4qfew6tUyKdu?usp=sharing). Each specimen card uses its original embedded overview image. The displayed title and accession follow the photographed label when legible. One card can open several tissue scans. Scan 1 stays in the cover area. If there is no tissue scan beyond the label, the card shows a cover without a viewer action. Capillaries of Kidney Scan 2 is delivered in ordered range-readable parts. The viewer opens at fit zoom and uses that as its minimum zoom. Cover images and the catalog use the same private asset bindings as scan tiles.

## Import another Olympus slide

Keep the `.vsi` file beside the original `_<slide>_` directory, including its `.ets` files. Bio-Formats reads those files together. Use Java with the [Bio-Formats package](https://bio-formats.readthedocs.io/en/stable/users/comlinetools/conversion.html) and Python with `pyvips` and libvips.

1. Run `python scripts/prepare-microscope-slide.py source.vsi out.rslide --bioformats /path/to/bioformats_package.jar --list-series` to identify tissue scans and distinguish them from label thumbnails.
2. Run the same command with `--series N` in place of `--list-series`. The conversion reads the full-resolution pixels for that scan and produces a JPEG tile pyramid with libvips.
3. Open the output with **Open a local slide** to verify the crop, magnification and source identity. The viewer also opens local JPEG, PNG and WebP files. Local selections remain on the device.
4. For shared slides, add the reviewed name and source grouping to the private microscope catalog. Register exact byte counts and SHA-256 digests in `lib/microscope-assets.json`. If the package exceeds the upload bound, split it into ordered binary chunks and list their individual URLs and sizes under `parts`. The viewer reads the chunks as one address space. Store the catalog and slide packages or chunks in the approved private bucket with the [standard content-addressed asset transfer](cloudflare/ASSET-TRANSFER.md).
5. Check authenticated byte-range access in staging and exercise pan, pinch, zoom and fit in the browser before a reviewed release. Keep original academic scans, package files and the catalog out of Git.
