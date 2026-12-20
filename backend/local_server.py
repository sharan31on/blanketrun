import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lambda"))

from handler import lambda_handler


class APIHandler(BaseHTTPRequestHandler):
    def handle_request(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length).decode("utf-8") if length else None

        event = {
            "httpMethod": self.command,
            "path": self.path.split("?")[0],
            "body": body,
        }

        result = lambda_handler(event, None)

        payload = result["body"].encode("utf-8")
        self.send_response(result["statusCode"])

        for key, value in result.get("headers", {}).items():
            self.send_header(key, value)

        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    do_GET = handle_request
    do_POST = handle_request
    do_PATCH = handle_request
    do_OPTIONS = handle_request

    def log_message(self, format, *args):
        print("[API]", format % args)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", 8000), APIHandler)
    print("BlanketRun API running at http://127.0.0.1:8000")
    print("Press CTRL+C to stop.")
    server.serve_forever()
