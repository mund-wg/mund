import tempfile
import unittest
from pathlib import Path

from helpers import ROOT  # noqa: F401  (puts tools/ on the path)
from mundlib import site


class PageTests(unittest.TestCase):
    CONFIG = {"repository": "mund-wg/mund", "branch": "main", "siteUrl": "https://ribf.riken.jp/muon/"}

    def test_page_html(self):
        template = ('<title>Muon Nuclear Data</title><body data-page=""><a class="brand" href="./">x</a><link href="assets/a.css">'
                    '<a href="https://x.org/">e</a><a href="#top">t</a><main id="main"><p>Loading</p></main>')
        text = site.page_html(template, "docs/data-format", self.CONFIG, "<article>doc</article>", "Format")
        self.assertIn('<title>Format – Muon Nuclear Data</title>', text)
        self.assertIn('<body data-page="docs/data-format">', text)
        self.assertIn('class="brand" href="../../"', text)
        self.assertIn('href="../../assets/a.css"', text)
        self.assertIn('href="https://x.org/"', text)
        self.assertIn('href="#top"', text)
        self.assertIn("<main id=\"main\">\n<article>doc</article>\n</main>", text)

    def test_document_links(self):
        link = lambda href, page="docs/data-format": site.document_link(href, page, self.CONFIG)  # noqa: E731
        self.assertEqual(link("id-definition.md"), "../../docs/identifiers/")
        self.assertEqual(link("versioning.md#citing"), "../../docs/versions/#citing")
        self.assertEqual(link("README.md"), "../../docs/")
        self.assertEqual(link("api.md", "api"), "../api/")
        self.assertEqual(link("../schema/v1/lt.schema.json"), "../../schema/v1/lt.schema.json")
        self.assertEqual(link("../schema/v1"), "https://github.com/mund-wg/mund/tree/main/schema/v1")
        self.assertEqual(link("admin-guide.ja.md"), "https://github.com/mund-wg/mund/blob/main/docs/admin-guide.ja.md")
        self.assertEqual(link("https://ribf.riken.jp/muon/downloads/", "api"), "../downloads/")
        self.assertEqual(link("https://doi.org/10.1/x"), "https://doi.org/10.1/x")
        self.assertEqual(link("#section"), "#section")

    def test_render_document(self):
        """The title, then the list of the sections (two or more) once, then the text and the line naming the
        source file once; a shorter document has no list."""
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "docs").mkdir()
            doc = Path(tmp) / "docs" / site.DOCUMENTS["docs/versions"]
            doc.write_text("# Versions\n\nLead.\n\n## Quick start\n\nText.\n\n## Addresses & rules\n\nMore.\n", encoding="utf-8")
            body, title = site.render_document(Path(tmp), "docs/versions", self.CONFIG)
            self.assertEqual(title, "Versions")
            self.assertEqual(body.count('class="doc-toc"'), 1)
            self.assertIn('<li><a href="#quick-start">Quick start</a></li><li><a href="#addresses--rules">Addresses &amp; rules</a></li>', body)
            self.assertLess(body.index("</h1>"), body.index('class="doc-toc"'))
            self.assertLess(body.index('class="doc-toc"'), body.index('<div class="doc-body">'))
            self.assertLess(body.index('<div class="doc-body">'), body.index("<p>Lead.</p>"))
            self.assertIn("On this page", body)
            self.assertEqual(body.count('class="doc-source'), 1)
            doc.write_text("# Versions\n\nLead.\n\n## Only one\n\nText.\n", encoding="utf-8")
            body, _ = site.render_document(Path(tmp), "docs/versions", self.CONFIG)
            self.assertNotIn("doc-toc", body)
            self.assertIn('<div class="doc-body">', body)
            self.assertEqual(body.count('class="doc-source'), 1)

    def test_the_api_page_is_a_lookup_page(self):
        """The API page has neither the list "On this page" nor the line naming its source file, whatever its sections."""
        self.assertEqual(site.LOOKUP_DOCUMENTS, {"api"})
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "docs").mkdir()
            doc = Path(tmp) / "docs" / site.DOCUMENTS["api"]
            doc.write_text("# API\n\nLead.\n\n## Files\n\nText.\n\n## Usage\n\nMore.\n", encoding="utf-8")
            body, title = site.render_document(Path(tmp), "api", self.CONFIG)
            self.assertEqual(title, "API")
            self.assertNotIn("doc-toc", body)
            self.assertNotIn("On this page", body)
            self.assertNotIn("doc-source", body)
            self.assertNotIn("This page is made from", body)
            self.assertLess(body.index("</h1>"), body.index('<div class="doc-body">'))
            self.assertIn("<p>More.</p>\n</div>", body)

if __name__ == "__main__":
    unittest.main()
