import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from app.config import settings

_s3_client = None


def _get_client():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            endpoint_url=settings.R2_ENDPOINT_URL,
            aws_access_key_id=settings.R2_ACCESS_KEY_ID,
            aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
            region_name="auto",
            # Cloudflare R2's TLS cert is *.r2.cloudflarestorage.com (one level), so
            # the default virtual-hosted style (bucket.<acct>.r2...) fails the SSL
            # handshake. Force path-style (<acct>.r2.../bucket/key) and SigV4.
            config=Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
            ),
        )
    return _s3_client


def upload_file(key: str, data: bytes, content_type: str) -> str:
    _get_client().put_object(
        Bucket=settings.R2_BUCKET,
        Key=key,
        Body=data,
        ContentType=content_type,
    )
    return key


def download_file(key: str) -> bytes:
    response = _get_client().get_object(Bucket=settings.R2_BUCKET, Key=key)
    return response["Body"].read()


def generate_signed_url(key: str, expires_in: int = 3600) -> str:
    if not key:
        return ""
    try:
        url = _get_client().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.R2_BUCKET, "Key": key},
            ExpiresIn=expires_in,
        )
        # Replace internal Docker hostname with browser-accessible public URL
        return url.replace(settings.R2_ENDPOINT_URL, settings.R2_PUBLIC_URL)
    except ClientError:
        return ""
