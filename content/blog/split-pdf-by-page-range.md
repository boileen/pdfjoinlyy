---
title: "How to Split a PDF Into Page Ranges"
description: "Separate chapters or document sections using precise PDF page ranges, with checks for missing and overlapping pages."
keyword: "split pdf by page range"
category: "Page extraction and splitting"
slug: "split-pdf-by-page-range"
primaryTool: "/split-pdf"
related: ["split-pdf-every-page", "how-to-extract-pages-from-pdf"]
pilot: true
draft: false
publishedAt: "2026-12-01"
updatedAt: "2026-12-01"
---

Splitting a PDF by page range creates separate documents from groups of pages. It is useful when a manual contains several chapters, a scanned file contains multiple receipts or a report must be delivered as separate sections. A range-based split is different from extracting unrelated pages into one new file.


## Plan the ranges before splitting

Open the PDF and note the first and last physical page of each section. A printed page number may not match the physical position if the document has a cover or preliminary material. Use the thumbnail list to check boundaries. Decide whether every page must appear exactly once or whether particular sections should overlap deliberately.


## Create multiple files from the ranges

1. Save a working copy and open it in a PDF splitter that supports custom page ranges.

2. Enter the first range, such as 1-5, then add the next range, such as 6-12. Use the syntax the selected tool supports.

3. Choose separate output files rather than combining all ranges into one. If the tool supports only one extraction at a time, repeat the operation from the original.

4. Save the files with clear names that identify their contents, not just their numeric position.

5. Reopen each file, confirm the start and end pages, and compare the total page count to the intended selection.


## Example: split a 30-page training manual

The introduction occupies pages 1-3, module one pages 4-14, module two pages 15-24, and the appendix pages 25-30. The resulting files should contain 3, 11, 10 and 6 pages respectively. Together they account for all 30 pages. If the appendix starts on page 24, adjust the ranges to avoid omitting or duplicating a page.


## Common mistakes and troubleshooting


### The range includes the wrong pages

Check physical positions instead of printed labels. If you have a PDF with a table of contents, compare the chapter opening against the selected first page.


### A chapter has broken links

Cross-document links and bookmarks may refer to pages outside the split output. Check them and retain the complete manual for reference.


### The recipient has a file size limit

A page range does not guarantee a particular byte size; one photo-heavy chapter may be larger than another. If necessary, compress the individual outputs and verify their readability.


## FAQs

Can ranges overlap? Some tools permit it; use this only when duplication is intended.

Can I split by bookmarks? Some PDF applications support top-level bookmarks. Verify that the bookmark structure matches the chapter boundaries.

Does splitting remove pages from the original? Not if you save separate outputs and do not select a destructive editing option.


## Conclusion

Define the boundaries, create named outputs and check that the selected ranges cover the right pages. Keep the original complete document.
