"""Portable developer entry points for Python 3.12+, Node and optional Compose."""
import argparse
import os
from pathlib import Path
from urllib.parse import quote
import secrets
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "frontend"
PYTHON = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def environment():
    settings = os.environ.copy()
    path = ROOT / ".env"
    if path.exists():
        for line in path.read_text().splitlines():
            key, sep, value = line.strip().partition("=")
            if sep and key.isidentifier():
                settings.setdefault(key, value.strip('"').strip("'"))
    mode = settings.get("LIFEGUARD_DB_MODE", "postgres")
    if mode not in {"postgres", "sqlite"}:
        raise ValueError("LIFEGUARD_DB_MODE must be postgres or sqlite.")
    if not settings.get("DATABASE_URL") and mode == "postgres" and settings.get("POSTGRES_PASSWORD"):
        password = quote(settings["POSTGRES_PASSWORD"], safe="")
        db_port = int(settings.get("DB_PORT", "5434"))
        settings["DATABASE_URL"] = f"postgresql+psycopg://lifeguard:{password}@127.0.0.1:{db_port}/lifeguard"
    return settings


def run(args, cwd=ROOT, settings=None):
    subprocess.run(args, cwd=cwd, env=settings or environment(), check=True)


def setup():
    if not PYTHON.is_file():
        run([sys.executable, "-m", "venv", ROOT / ".venv"])
    run([PYTHON, "-m", "pip", "install", "-r", "backend/requirements.txt"])
    run([npm(), "ci"], WEB)
    initialize_environment()


def initialize_environment():
    envfile = ROOT / ".env"
    if not envfile.exists():
        text = (ROOT / ".env.example").read_text().replace(
            "POSTGRES_PASSWORD=\n", f"POSTGRES_PASSWORD={secrets.token_urlsafe(32)}\n", 1
        )
        with open(envfile, "x", opener=lambda name, flags: os.open(name, flags, 0o600)) as output:
            output.write(text)


def npm():
    executable = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not executable:
        raise SystemExit("Install Node.js with npm before running this command.")
    return executable


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=[
        "setup", "init-env", "infra", "compose", "migrate", "api", "web", "worker", "test", "demo"
    ])
    action = parser.parse_args().action
    if action == "setup":
        return setup()
    if action == "init-env":
        return initialize_environment()
    initialize_environment()
    settings = environment()
    if action in {"infra", "compose"}:
        args = ["docker", "compose"]
        if action == "compose":
            args += ["--profile", "app", "up", "--build", "-d"]
        else:
            args += ["up", "-d", "--wait", "db"]
        return run(args)
    if action in {"migrate", "api", "worker", "test"} and not settings.get("DATABASE_URL") and settings.get("LIFEGUARD_DB_MODE", "postgres") != "sqlite":
        raise SystemExit("Set DATABASE_URL or POSTGRES_PASSWORD in .env, or select LIFEGUARD_DB_MODE=sqlite for local SQLite.")
    if action == "web":
        return run([npm(), "run", "dev", "--", "--port", settings.get("WEB_PORT", "3000")], WEB)
    if not PYTHON.is_file():
        raise SystemExit("Run python scripts/manage.py setup first.")
    if action == "demo":
        import urllib.request
        url = settings.get("API_ORIGIN", "http://127.0.0.1:8100") + "/api/auth/demo"
        request = urllib.request.Request(url, method="POST")
        with urllib.request.urlopen(request, timeout=30) as response:
            print("Created an isolated synthetic workspace (HTTP %d)." % response.status)
        print("Use Explore demo in the browser to create a signed-in browser demo.")
    elif action == "migrate":
        run([PYTHON, "-m", "alembic", "upgrade", "head"])
    elif action == "api":
        run([PYTHON, "-m", "uvicorn", "backend.api.main:app", "--host", "127.0.0.1",
             "--port", settings.get("API_PORT", "8100")])
    elif action == "worker":
        run([PYTHON, "-m", "backend.worker.main"])
    elif action == "test":
        run([PYTHON, "-m", "pytest", "-q"])
        for command in ("lint", "typecheck", "test"):
            run([npm(), "run", command], WEB)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        sys.exit(error.returncode)
