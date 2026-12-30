const Diff = require("diff");
//This file compares two texts and shows what changed, for example an old resume version and a rewritten one. It uses the diff library.
function diffText(oldText, newText, mode = "words") {
    //if mode=lines it compares line by line otherwise words by words
  const fn = mode === "lines" ? Diff.diffLines : Diff.diffWordsWithSpace;
  const parts = fn(oldText || "", newText || "");  //now run the fn function
  return parts.map((p) => ({
    value: p.value,
    added: !!p.added,
    removed: !!p.removed,
  }));
}

//It loops over the pieces and totals their lengths. += means "add to the current value"
function summarize(parts) {
  let added = 0;
  let removed = 0;
  for (const p of parts) {
    if (p.added) added += p.value.length;
    else if (p.removed) removed += p.value.length;
  }
  return { added, removed };
}

module.exports = { diffText, summarize };