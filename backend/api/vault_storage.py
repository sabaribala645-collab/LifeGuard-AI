"""Private blob storage. Keys are generated internally and never returned to clients."""
import os
from pathlib import Path
from uuid import UUID


def storage_backend():
    mode = os.getenv("VAULT_STORAGE", "local")
    if mode not in {"local", "s3"}:
        raise RuntimeError("Unknown VAULT_STORAGE")
    return mode


def local_path(key):
    base = Path(os.getenv("VAULT_DIR", str(Path(os.getenv("DATA_DIR", "var")) / "vault")))
    base.mkdir(mode=0o700, parents=True, exist_ok=True)
    return base / str(UUID(key))


def s3():
    import boto3
    from botocore.config import Config
    return boto3.client("s3", endpoint_url=os.getenv("S3_ENDPOINT_URL") or None, region_name=os.getenv("AWS_REGION") or None,
                        config=Config(connect_timeout=4, read_timeout=8, retries={"max_attempts": 2}))


def s3_key(key):
    return "private-documents/" + str(UUID(key))


def put(mode, key, content, mime):
    if mode == "local":
        path = local_path(key)
        with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "wb") as out:
            out.write(content)
        return
    s3().put_object(Bucket=os.environ["S3_BUCKET"], Key=s3_key(key), Body=content, ContentType=mime,
                    ServerSideEncryption="AES256", CacheControl="private, no-store")


def get(mode, key):
    if mode == "local":
        return local_path(key).read_bytes()
    response = s3().get_object(Bucket=os.environ["S3_BUCKET"], Key=s3_key(key))
    try:
        return response["Body"].read()
    finally:
        response["Body"].close()


def discard(mode, key):
    if mode == "local":
        local_path(key).unlink(missing_ok=True)
    else:
        s3().delete_object(Bucket=os.environ["S3_BUCKET"], Key=s3_key(key))
