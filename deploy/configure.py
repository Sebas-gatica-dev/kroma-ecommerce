"""Create server-specific private configuration; never prints credentials."""
import argparse
import json
import os
from pathlib import Path
import re
import secrets
import sys
from urllib.parse import urlsplit


def url(value: str) -> str:
    if re.search(r"\s|[\x00-\x1f]", value):
        raise argparse.ArgumentTypeError("Origins cannot contain whitespace or control characters.")
    parsed = urlsplit(value)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in {"", "/"}:
        raise argparse.ArgumentTypeError("Use an http(s) origin without credentials, path or query.")
    return value.rstrip("/")


def configure(directory: Path, store_url: str, wordpress_url: str, admin_email: str, environment: str, tls_email: str = "", project: str = "kroma-vps") -> None:
    if not re.fullmatch(r"[a-z][a-z0-9-]{1,40}", project):
        raise ValueError("Invalid Compose project name.")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", admin_email):
        raise ValueError("A real administrator email is required.")
    if tls_email and not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", tls_email):
        raise ValueError("Invalid TLS contact email.")
    store = urlsplit(url(store_url))
    wordpress = urlsplit(url(wordpress_url))
    if store_url == wordpress_url:
        raise ValueError("Storefront and WordPress need distinct origins.")
    if environment == "production" and (store.scheme != "https" or wordpress.scheme != "https"):
        raise ValueError("Production requires two HTTPS origins.")
    if environment == "production" and any(p.port not in {None, 443} for p in (store, wordpress)):
        raise ValueError("The packaged public proxy supports HTTPS port 443.")
    if environment == "production" and any(p.hostname in {"localhost", "127.0.0.1", "::1"} for p in (store, wordpress)):
        raise ValueError("Production requires confirmed public domains.")
    state = directory / ".local"
    targets = [directory / ".env", state / "bootstrap.json", state / "db-backup.cnf"]
    if any(path.exists() for path in targets):
        raise ValueError("Configuration already exists. Preserve it; no credentials were replaced.")
    directory.mkdir(parents=True, exist_ok=True)
    state.mkdir(mode=0o700, exist_ok=True)
    db_password, root_password, admin_password = (secrets.token_hex(32) for _ in range(3))
    values = {
        "KROMA_PROJECT_NAME": project, "KROMA_ENVIRONMENT": environment,
        "KROMA_STORE_URL": store_url, "KROMA_WORDPRESS_URL": wordpress_url,
        "KROMA_STOREFRONT_PORT": "13000", "KROMA_WORDPRESS_PORT": "18180",
        "KROMA_STORE_DOMAIN": store.netloc if store.scheme == "https" else "",
        "KROMA_WORDPRESS_DOMAIN": wordpress.netloc if wordpress.scheme == "https" else "",
        "KROMA_TLS_EMAIL": tls_email,
        "MARIADB_DATABASE": "kroma", "MARIADB_USER": "kroma",
        "MARIADB_PASSWORD": db_password, "MARIADB_ROOT_PASSWORD": root_password,
        "KROMA_REVALIDATE_SECRET": secrets.token_hex(32),
    }
    bootstrap = {
        "admin": {"login": "kroma-admin", "password": admin_password, "email": admin_email},
        "catalog": {"login": "kroma-catalog", "password": secrets.token_hex(32)},
        "title": "KROMA", "currency": "ARS",
    }
    # Files contain only generated values and validated origins; no shell sourcing is needed.
    contents = ["".join(f"{key}={json.dumps(value)}\n" for key, value in values.items()), json.dumps(bootstrap, indent=2) + "\n", f"[client]\nuser=root\npassword={root_password}\n"]
    for path, content in zip(targets, contents):
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store-url", required=True, type=url)
    parser.add_argument("--wordpress-url", required=True, type=url)
    parser.add_argument("--admin-email", required=True)
    parser.add_argument("--environment", choices=["staging", "production"], default="staging")
    parser.add_argument("--tls-email", default="")
    parser.add_argument("--project", default="kroma-vps")
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parent)
    args = parser.parse_args()
    try:
        configure(args.directory.resolve(), args.store_url, args.wordpress_url, args.admin_email, args.environment, args.tls_email, args.project)
        print("Private server configuration created. No credentials were printed.")
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
