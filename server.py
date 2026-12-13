import json
import mimetypes
import os
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import image_handler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UI_DIR = os.path.join(BASE_DIR, "ui")
PORT = 8000


class ChromaHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        rel = "index.html" if self.path in ("/", "") else self.path.lstrip("/")
        rel = rel.split("?")[0]
        target = os.path.normpath(os.path.join(UI_DIR, rel))
        if not target.startswith(UI_DIR) or not os.path.isfile(target):
            self.send_error(404)
            return
        mime, _ = mimetypes.guess_type(target)
        with open(target, "rb") as file_obj:
            data = file_obj.read()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        payload = json.loads(self.rfile.read(length).decode("utf-8"))
        rounds = payload.get("rounds", 1)

        if self.path == "/api/encrypt":
            result = image_handler.run_encrypt_pipeline(
                payload["rgb"],
                payload["width"],
                payload["height"],
                payload["password"],
                payload["mode"],
                rounds,
            )
            self.send_json(result)
            return

        if self.path == "/api/decrypt":
            result = image_handler.run_decrypt_pipeline(
                payload["rgb"],
                payload["width"],
                payload["height"],
                payload["password"],
                payload["mode"],
                rounds,
            )
            self.send_json(result)
            return

        if self.path == "/api/avalanche":
            result = image_handler.run_avalanche_test(
                payload["rgb"],
                payload["width"],
                payload["height"],
                payload["password"],
                payload["mode"],
                rounds,
            )
            self.send_json(result)
            return

        if self.path == "/api/e2e":
            result = image_handler.run_e2e_simulation(
                payload["rgb"],
                payload["width"],
                payload["height"],
                rounds,
            )
            self.send_json(result)
            return

        self.send_json({"error": "Not found"}, status=404)


def launch():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), ChromaHandler)
    url = f"http://127.0.0.1:{PORT}"
    print(f"Chroma Studio running at {url}")
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    launch()
