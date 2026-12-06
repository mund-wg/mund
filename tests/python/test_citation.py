import json
import re
import unittest

from helpers import ROOT
from mundlib.cite import BIB_ID_FORMS, ascii_name, citations


class CitationMetadataTests(unittest.TestCase):
    """What the site cites (site/config.json `paper` and `data`) is what CITATION.cff says."""

    def setUp(self):
        self.config = json.loads((ROOT / "site/config.json").read_text(encoding="utf-8"))
        self.cff = (ROOT / "CITATION.cff").read_text(encoding="utf-8")

    def test_the_paper(self):
        preferred = self.cff[self.cff.index("preferred-citation:"):]
        authors = re.findall(r"\{family-names: ([^,]+), given-names: ([^}]+)\}", preferred)
        paper = self.config["paper"]
        self.assertEqual([(a["family"], a["given"]) for a in paper["authors"]], [(f.strip(), g.strip()) for f, g in authors])
        self.assertIn('title: "%s"' % paper["title"], preferred)
        self.assertIn("year: %d" % paper["year"], preferred)
        self.assertIn('url: "%s"' % paper["url"], preferred)
        self.assertIn('value: "arXiv:%s"' % paper["arxiv"], preferred)

    def test_the_database(self):
        """CITATION.cff holds the ASCII form of the title and the author (it feeds BibTeX exports)."""
        head = self.cff[:self.cff.index("preferred-citation:")]
        self.assertIn('title: "%s"' % ascii_name(self.config["data"]["title"]), head)
        self.assertIn('- name: "%s"' % ascii_name(self.config["data"]["author"]), head)

    def test_the_name_is_mund_in_ascii_and_in_aps_text(self):
        """The text people read names the μND Working Group; CITATION.cff is pure ASCII and names
        the muND Working Group (the same check for the BibTeX of cite.js: tests/js/suite.js)."""
        self.assertTrue(self.cff.isascii())
        self.assertIn('- name: "muND Working Group"', self.cff)
        release = {"label": "v1", "version": "1.0.0", "kind": "release", "date": "2026-11-16"}
        database = citations(self.config, release)["database"]
        self.assertTrue(database.startswith("μND Working Group, μND: Muon Nuclear Data, version 1.0.0"), database)
        self.assertEqual(ascii_name("μND Working Group"), "muND Working Group")


class BibIdPatternTests(unittest.TestCase):
    """The bibId pattern of every schema is made of the forms in tools/mundlib/cite.py
    (the same check for cite.js: tests/js/suite.js)."""

    def test_every_schema_has_the_pattern_of_the_forms(self):
        pattern = r"^(%s)$" % "|".join("%s:%s" % form for form in BIB_ID_FORMS)
        lt, bibliography = (json.loads((ROOT / "schema" / "v1" / name).read_text(encoding="utf-8"))
                            for name in ("lt.schema.json", "bibliography.schema.json"))
        self.assertEqual([lt["$defs"]["bibId"]["pattern"],
                          bibliography["properties"]["references"]["items"]["properties"]["id"]["pattern"]],
                         [pattern, pattern])


if __name__ == "__main__":
    unittest.main()
