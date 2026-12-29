"""Offline checks for sign-in, daily limits and moved museum pictures. No model or index needed."""
import datetime
import io
import os
import tempfile
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from fastapi import HTTPException
from fastapi.testclient import TestClient
from google.auth import crypt, jwt
from PIL import Image

import access
import server


def signing_key():
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "test")])
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(1).not_valid_before(now - datetime.timedelta(days=1))
            .not_valid_after(now + datetime.timedelta(days=1)).sign(key, hashes.SHA256()))
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL,
                            serialization.NoEncryption())
    return crypt.RSASigner.from_string(pem, "k1"), cert.public_bytes(serialization.Encoding.PEM).decode()


SIGNER, CERT = signing_key()
STRANGER, _ = signing_key()


def token(signer=SIGNER, **changes):
    now = int(time.time())
    claims = {"iss": "https://securetoken.google.com/" + access.PROJECT, "aud": access.PROJECT,
              "sub": "maya", "iat": now - 5, "exp": now + 600}
    return "Bearer " + jwt.encode(signer, {**claims, **changes}).decode()


class AccessTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        for change in (patch.dict(os.environ), patch.dict(access.certs, keys={"k1": CERT}, until=time.monotonic() + 600),
                       patch.object(server, "identify", return_value=[]),
                       patch.object(server, "contribute", return_value={"id": 1, "status": "pending"})):
            change.start()
            self.addCleanup(change.stop)
        os.environ.pop("IRIS_LOCAL", None)
        self.usage = server.app.state.usage = access.Usage(os.path.join(folder.name, "usage.sqlite3"))
        server.app.state.shows = SimpleNamespace(works={"e1": [{"title": "One"}]})
        self.client = TestClient(server.app)

    def scan(self, login=None, client=None):
        headers = {"Content-Type": "application/octet-stream", **({"Authorization": login} if login else {})}
        return (client or self.client).post("/scan", content=b"photo", headers=headers).status_code

    def test_only_iris_accounts(self):
        self.assertEqual(self.scan(token()), 200)
        past = int(time.time()) - 60
        for bad in (None, "Bearer nonsense", "Basic abc", token(STRANGER), token(aud="another-app"),
                    token(iss="https://example.com"), token(sub=""), token(exp=past, iat=past - 60)):
            self.assertEqual(self.scan(bad), 401)
        self.assertEqual(self.client.post("/references", content=b"{}").status_code, 401)
        self.assertEqual(self.client.get("/exhibitions/e1/works").status_code, 401)
        self.assertEqual(self.client.get("/exhibitions/e1/works", headers={"Authorization": token()}).status_code, 200)

    def test_submissions_start_switched_off(self):
        send = lambda: self.client.post("/references", headers={"Authorization": token(), "Content-Type": "application/json"}, json={
            "exhibition": "e1", "showTitle": "Show", "title": "One", "artist": "Maya", "method": "ocr",
            "permission": True, "image": "abcd"}).status_code
        with patch.object(server, "SUBMISSIONS", False):
            self.assertEqual(send(), 403)
        with patch.object(server, "SUBMISSIONS", True):
            self.assertEqual(send(), 200)

    def test_local_mode_stays_local(self):
        os.environ["IRIS_LOCAL"] = "1"
        self.assertEqual(self.scan(client=TestClient(server.app, client=("127.0.0.1", 1))), 200)
        self.assertEqual(self.scan(client=TestClient(server.app, client=("10.0.0.8", 1))), 403)

    def test_daily_limits(self):
        with patch.dict(access.LIMITS, scan=(2, 3), submit=(1, 1)):
            self.assertEqual([self.scan(token()) for _ in range(3)], [200, 200, 429])
            self.assertEqual([self.scan(token(sub="noor")) for _ in range(2)], [200, 429])
            # Scans do not use up submissions, and a new day starts again.
            self.usage.count("maya", "submit")
            with patch.object(access, "datetime") as clock:
                clock.now.return_value = datetime.datetime(2100, 1, 1)
                self.assertEqual(self.scan(token()), 200)

    def test_simultaneous_requests_cannot_pass_the_limit(self):
        def once(_):
            try:
                self.usage.count("maya", "scan")
                return 1
            except HTTPException:
                return 0
        with patch.dict(access.LIMITS, scan=(5, 100)), ThreadPoolExecutor(8) as pool:
            self.assertEqual(sum(pool.map(once, range(20))), 5)

    def test_browser_may_send_login(self):
        answer = self.client.options("/scan", headers={
            "Origin": "http://localhost:8081", "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type"})
        self.assertEqual(answer.status_code, 200)

    def test_keys_unavailable(self):
        access.certs.update(keys=None, until=0)
        with patch("access.requests.get", side_effect=access.requests.ConnectionError):
            self.assertEqual(self.scan(token()), 503)


class MovedPictureTest(unittest.TestCase):
    def fetch(self, moved):
        buffer = io.BytesIO()
        Image.new("RGB", (40, 40)).save(buffer, "JPEG")

        def get(url, **_):
            here = url.startswith("https://images2.")
            answer = MagicMock(status_code=200 if here else 302, is_redirect=not here,
                               headers={} if here else {"location": moved})
            answer.__enter__.return_value = answer
            answer.raw.read.return_value = buffer.getvalue()
            return answer
        server.preview_bytes.cache_clear()
        self.addCleanup(server.preview_bytes.cache_clear)
        with patch("server.requests.get", side_effect=get) as calls:
            return server.preview_bytes("https://images.metmuseum.org/CRDImages/a.jpg"), calls.call_count

    def test_follows_the_met_only(self):
        data, calls = self.fetch("https://images2.metmuseum.org/CRDImages/a.jpg")
        self.assertTrue(data)
        self.assertEqual(calls, 2)
        for elsewhere in ("https://example.com/CRDImages/a.jpg", "http://127.0.0.1/a.jpg"):
            self.assertEqual(self.fetch(elsewhere), (b"", 1))


if __name__ == "__main__":
    unittest.main()
