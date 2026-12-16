import importlib.util
import json
import os
from pathlib import Path
import stat
import tempfile
import unittest

MODULE_PATH = Path(__file__).resolve().parents[1] / "configure.py"
SPEC = importlib.util.spec_from_file_location("kroma_deploy_configure", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PrivateConfigurationTests(unittest.TestCase):
    def create(self, directory):
        MODULE.configure(Path(directory), "http://127.0.0.1:13000", "http://127.0.0.1:18180", "operator@example.test", "staging")

    def test_creates_private_independent_server_credentials(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            self.create(a)
            self.create(b)
            first = json.loads((Path(a) / ".local/bootstrap.json").read_text())
            second = json.loads((Path(b) / ".local/bootstrap.json").read_text())
            self.assertNotEqual(first["admin"]["password"], second["admin"]["password"])
            self.assertGreaterEqual(len(first["admin"]["password"]), 64)
            self.assertNotEqual(first["admin"]["password"], first["catalog"]["password"])
            if os.name != "nt":
                self.assertEqual(stat.S_IMODE((Path(a) / ".env").stat().st_mode), 0o600)
                self.assertEqual(stat.S_IMODE((Path(a) / ".local/bootstrap.json").stat().st_mode), 0o600)
            self.assertNotIn("FIGMA", (Path(a) / ".env").read_text())

    def test_refuses_existing_configuration_without_changes(self):
        with tempfile.TemporaryDirectory() as directory:
            self.create(directory)
            path = Path(directory) / ".env"
            previous = path.read_bytes()
            with self.assertRaisesRegex(ValueError, "already exists"):
                self.create(directory)
            self.assertEqual(path.read_bytes(), previous)

    def test_production_rejects_http_localhost_and_same_origin(self):
        for store, wordpress in [("http://shop.example.test", "https://cms.example.test"), ("https://localhost", "https://cms.example.test"), ("https://shop.example.test", "https://shop.example.test")]:
            with tempfile.TemporaryDirectory() as directory:
                with self.assertRaises(ValueError):
                    MODULE.configure(Path(directory), store, wordpress, "operator@example.test", "production")
                self.assertFalse((Path(directory) / ".env").exists())

    def test_origin_rejects_credentials_query_and_controls(self):
        for value in ["https://user:password@example.test", "https://example.test?token=abc", "https://example.test/path", "https://example.test\nother"]:
            with self.assertRaises(Exception):
                MODULE.url(value)


if __name__ == "__main__":
    unittest.main()
