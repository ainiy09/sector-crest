"""Local development server. Requires Python 3, with no external packages."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from io import BytesIO
from pathlib import Path
from threading import Timer
from urllib.parse import urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"


def assemble_game():
    order = json.loads((SOURCE / "order.json").read_text(encoding="utf-8-sig"))
    blocks = []
    for name in order:
        file = (SOURCE / name).resolve()
        if SOURCE not in file.parents or file.suffix != ".js":
            raise ValueError(f"Недопустимый путь в src/order.json: {name}")
        code = file.read_text(encoding="utf-8-sig")
        blocks.append(f"// src/{name}\n{code}")
    return ("(() => {\n" + "\n".join(blocks) + "\n})();\n").encode("utf-8")


class ProjectHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_head(self):
        if urlsplit(self.path).path != "/game.js":
            return super().send_head()

        try:
            data = assemble_game()
        except (OSError, ValueError) as error:
            self.send_error(500, "See server console")
            print(f"Не удалось собрать game.js: {error}", flush=True)
            return None

        self.send_response(200)
        self.send_header("Content-Type", "text/javascript; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return BytesIO(data)


class ProjectServer(ThreadingHTTPServer):
    request_queue_size = 64


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    handler = functools.partial(ProjectHandler, directory=str(ROOT))
    try:
        server = ProjectServer(("127.0.0.1", args.port), handler)
    except OSError:
        server = ProjectServer(("127.0.0.1", 0), handler)

    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Сектор Крест — {url}\nВыход: Ctrl+C", flush=True)
        if not args.no_browser:
            Timer(0.25, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
