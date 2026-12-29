"""Small loopback client shared by scanner diagnostics and integration tests."""
import base64
import io

import requests

URL = "http://127.0.0.1:8765"


def post(body):
    return requests.post(URL + "/scan", data=body, timeout=20,
                         headers={"Content-Type": "application/octet-stream"})


def scan(image):
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=70)
    response = post(base64.b64encode(buffer.getvalue()))
    response.raise_for_status()
    return response.json()["matches"]
