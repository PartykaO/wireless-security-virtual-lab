#!/usr/bin/env python3
"""Сервер лабораторії ТБЗЗ: віддає сайт і тримає спільні зміни для навчання на вузлі «Явір».

Запуск:  python3 server.py               (доступ лише з цього комп'ютера, порт 8080)
         python3 server.py --host 0.0.0.0 (доступ з мережі)
Потрібен лише Python 3.9 або новіший. Імен, паролів та інших персональних даних сервер не збирає.
"""
import argparse, json, os, re, secrets, sys, threading, time
from collections import deque
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

HERE = os.path.dirname(os.path.abspath(__file__))
ACTIONS = {"locate", "band", "clock", "pmf", "cert", "vlan", "mfa", "fcnt", "revoke", "gate", "source", "notify"}
CHECK = re.compile(r"^chk:([1-9]|[12]\d|3[0-5])$")
CODE = re.compile(r"^[A-HJ-NP-Z2-9]{6}$")
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
TURNS, MAX_ROOMS, LIFE, WAIT, MAX_WAITING = 12, 300, 12 * 3600, 20, 400

rooms, changed, waiting, hits = {}, threading.Condition(), 0, {}


def limited(ip, limit=1200, window=60):
    """Ціла аудиторія часто виходить у мережу з однієї адреси, тому межа висока."""
    now = time.time()
    with changed:
        if len(hits) > 5000:
            hits.clear()
        q = hits.setdefault(ip, deque())
        while q and q[0] < now - window:
            q.popleft()
        q.append(now)
        return len(q) > limit


def public(code, r):
    return {"code": code, "rev": r["rev"], "v": r["v"], "log": r["log"], "cur": r["cur"], "begun": r["begun"]}


def apply(r, op):
    """Повертає текст помилки або None. Правила гри перевіряє модель у браузері, тут лише форма даних."""
    kind = op.get("op")
    if kind == "begin":
        r["begun"] = True
    elif kind == "restart":
        r.update(log=[], cur=[], begun=True)
    elif kind in ("do", "end"):
        if not r["begun"] or op.get("turn") != len(r["log"]) or len(r["log"]) >= TURNS:
            return "Хід уже завершено, стан оновлено."
        if kind == "end":
            r["log"].append(r["cur"])
            r["cur"] = []
        else:
            d = op.get("d")
            if not isinstance(d, str) or not (d in ACTIONS or CHECK.match(d)):
                return "Невідома дія."
            if d in r["cur"]:
                if d in ACTIONS:
                    r["cur"].remove(d)
            elif len(r["cur"]) < 3:
                r["cur"].append(d)
            else:
                return "На цей хід часу більше немає."
    else:
        return "Невідома команда."
    r["rev"] += 1
    r["used"] = time.time()
    return None


class Handler(SimpleHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = "TBZZ", "", "HTTP/1.1", 40

    def ip(self):
        # X-Real-IP беремо лише тоді, коли запит прийшов від nginx на цьому ж сервері.
        a = self.client_address[0]
        return self.headers.get("X-Real-IP", a) if a in ("127.0.0.1", "::1") else a

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "same-origin")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, *a):
        pass

    def do_HEAD(self):
        if self.hidden():
            return self.send_error(404)
        super().do_HEAD()

    def hidden(self):
        return any(p.startswith(".") for p in urlsplit(self.path).path.split("/") if p)

    def do_GET(self):
        global waiting
        u = urlsplit(self.path)
        if not u.path.startswith("/api/"):
            if self.hidden():
                return self.send_error(404)
            if u.path == "/":
                self.send_response(302)
                self.send_header("Location", "/index.html")
                self.send_header("Content-Length", "0")
                return self.end_headers()
            return super().do_GET()
        if limited(self.ip()):
            return self.reply(429, {"error": "Забагато запитів. Зачекайте хвилину."})
        if u.path == "/api/health":
            return self.reply(200, {"ok": True})
        m = re.fullmatch(r"/api/room/([A-Z0-9]{6})", u.path)
        if not m or not CODE.match(m[1]):
            return self.reply(404, {"error": "Такої зміни немає."})
        try:
            rev = int(parse_qs(u.query).get("rev", ["-1"])[0])
        except ValueError:
            rev = -1
        with changed:
            r = rooms.get(m[1])
            if r and r["rev"] == rev and waiting < MAX_WAITING:
                waiting += 1
                try:
                    changed.wait_for(lambda: rooms.get(m[1]) is not r or r["rev"] != rev, WAIT)
                finally:
                    waiting -= 1
                r = rooms.get(m[1])
            data = public(m[1], r) if r else None
        self.reply(200, data) if data else self.reply(404, {"error": "Такої зміни немає або її строк минув."})

    def do_POST(self):
        if limited(self.ip()):
            self.close_connection = True
            return self.reply(429, {"error": "Забагато запитів. Зачекайте хвилину."})
        try:
            n = int(self.headers.get("Content-Length", ""))
            if not 0 < n <= 2000 or "application/json" not in self.headers.get("Content-Type", ""):
                raise ValueError
            op = json.loads(self.rfile.read(n))
            if not isinstance(op, dict):
                raise ValueError
        except (ValueError, RecursionError):
            self.close_connection = True
            return self.reply(400, {"error": "Неправильний запит."})
        path = urlsplit(self.path).path
        with changed:
            now = time.time()
            for c in [c for c, r in rooms.items() if now - r["used"] > LIFE]:
                del rooms[c]
            if path == "/api/room":
                v = op.get("v")
                if type(v) is not int or not 1 <= v <= 99:
                    return self.reply(400, {"error": "Варіант має бути від 1 до 99."})
                if len(rooms) >= MAX_ROOMS:
                    return self.reply(503, {"error": "Забагато відкритих змін. Спробуйте пізніше."})
                code = "".join(secrets.choice(ALPHABET) for _ in range(6))
                while code in rooms:
                    code = "".join(secrets.choice(ALPHABET) for _ in range(6))
                rooms[code] = {"v": v, "log": [], "cur": [], "begun": False, "rev": 0, "used": now}
                return self.reply(201, public(code, rooms[code]))
            m = re.fullmatch(r"/api/room/([A-Z0-9]{6})", path)
            r = rooms.get(m[1]) if m else None
            if not r:
                return self.reply(404, {"error": "Такої зміни немає або її строк минув."})
            error = apply(r, op)
            data = public(m[1], r)
            if error:
                return self.reply(409, {**data, "error": error})
            changed.notify_all()
        self.reply(200, data)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128

    def handle_error(self, request, client_address):
        # Закрита вкладка браузера не є помилкою сервера.
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            super().handle_error(request, client_address)


def main():
    for out in (sys.stdout, sys.stderr):  # консоль Windows не завжди має українські літери
        if hasattr(out, "reconfigure"):
            out.reconfigure(errors="replace")
    p = argparse.ArgumentParser(description="Сервер лабораторії ТБЗЗ")
    p.add_argument("--host", default="127.0.0.1", help="0.0.0.0 відкриває доступ з мережі")
    p.add_argument("--port", type=int, default=8080)
    p.add_argument("--site", default=os.path.join(HERE, "site"))
    a = p.parse_args()
    if not os.path.isfile(os.path.join(a.site, "wireless", "labs.html")):
        raise SystemExit("Не знайдено папку сайту: " + a.site)
    s = Server((a.host, a.port), lambda *x: Handler(*x, directory=a.site))
    print(f"Лабораторія працює: http://{'localhost' if a.host == '127.0.0.1' else a.host}:{a.port}/  Зупинити: Ctrl+C", flush=True)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
