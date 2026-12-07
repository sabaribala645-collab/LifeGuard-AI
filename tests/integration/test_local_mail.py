"""Exercise account and reminder SMTP transports on an isolated loopback mailbox."""
from email import message_from_bytes, policy
from queue import Queue
from secrets import token_urlsafe
from socketserver import StreamRequestHandler, TCPServer
from threading import Thread
from types import SimpleNamespace
from test_identity import clients, register
from backend.worker.delivery import send_mail


def test_reset_and_reminder_reach_a_local_smtp_mailbox(clients, monkeypatch):
    mailbox = Queue()

    class Capture(StreamRequestHandler):
        def handle(self):
            self.wfile.write(b"220 localhost test mailbox\r\n")
            for line in self.rfile:
                verb = line.split(maxsplit=1)[0].upper()
                if verb == b"QUIT":
                    self.wfile.write(b"221 Bye\r\n")
                    return
                if verb == b"DATA":
                    self.wfile.write(b"354 End with dot\r\n")
                    content = bytearray()
                    for data in self.rfile:
                        if data == b".\r\n":
                            break
                        content.extend(data[1:] if data.startswith(b"..") else data)
                    mailbox.put(message_from_bytes(bytes(content), policy=policy.default))
                self.wfile.write(b"250 OK\r\n")

    with TCPServer(("127.0.0.1", 0), Capture) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
            monkeypatch.setenv("SMTP_PORT", str(server.server_address[1]))
            monkeypatch.setenv("SMTP_STARTTLS", "false")
            monkeypatch.delenv("SMTP_USER", raising=False)
            client, _, _ = clients
            profile, _ = register(client, "mailfixture")
            assert client.post("/api/auth/forgot", json={"email": profile["email"]}).is_success
            reset = mailbox.get(timeout=2)
            assert reset["Subject"] == "LifeGuard AI password reset"
            code = reset.get_content().strip().splitlines()[-1]
            assert client.post("/api/auth/reset", json={"token": code, "password": token_urlsafe(24)}).is_success
            send_mail(SimpleNamespace(email=profile["email"]), SimpleNamespace(id="test-reminder"))
            reminder = mailbox.get(timeout=2)
            assert reminder["Subject"] == "LifeGuard AI reminder"
            assert reminder["To"] == profile["email"]
        finally:
            server.shutdown()
            thread.join()
