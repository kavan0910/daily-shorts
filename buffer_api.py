"""Posting through Buffer (an approved YouTube/TikTok partner). The key lives in the macOS Keychain."""
import base64, json, subprocess, time, urllib.error, urllib.request
from pathlib import Path

SERVICE = "daily-shorts-buffer"
UA = "daily-shorts/1.0"


class BufferError(Exception):
    pass


class Ambiguous(BufferError):
    """The request may have reached Buffer, so it must not be repeated blindly."""


def get_key():
    r = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", SERVICE, "-w"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def save_key(key):
    # `security -i` reads the command from stdin, which keeps the key out of the process list
    r = subprocess.run(["/usr/bin/security", "-i"], input=f'add-generic-password -U -a daily-shorts -s {SERVICE} -w "{key}"\n', capture_output=True, text=True)
    if r.returncode or get_key() != key:
        raise BufferError("Could not save the key in Keychain: " + r.stderr.strip())


def gql(key, query, variables=None):
    req = urllib.request.Request("https://api.buffer.com", json.dumps({"query": query, "variables": variables or {}}).encode(),
                                 {"Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": UA})
    try:
        body = json.load(urllib.request.urlopen(req, timeout=60))
    except urllib.error.HTTPError as e:
        msg = f"Buffer HTTP {e.code}: {e.read()[:300].decode(errors='replace')}"
        raise (Ambiguous if e.code >= 500 else BufferError)(msg)
    except (OSError, ValueError) as e:
        raise Ambiguous(f"No clear answer from Buffer: {e}")
    if body.get("errors"):
        raise BufferError("Buffer: " + "; ".join(x.get("message", "?") for x in body["errors"]))
    return body["data"]


def channels(key):
    out = []
    for org in gql(key, "query{account{organizations{id name}}}")["account"]["organizations"]:
        q = "query($o:OrganizationId!){channels(input:{organizationId:$o}){id name displayName service}}"
        out += [{**c, "org": org["id"]} for c in gql(key, q, {"o": org["id"]})["channels"]]
    return out


def upload(key, path, org):
    data = Path(path).read_bytes()
    if len(data) > 100 * 1024 * 1024:
        raise BufferError("Video is over 100 MB")
    b = lambda s: base64.b64encode(s.encode()).decode()
    req = urllib.request.Request("https://uploads.buffer.com/uploads", data, {
        "Authorization": f"Bearer {key}", "Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream",
        "Upload-Length": str(len(data)), "Upload-Metadata": f"filename {b(Path(path).name)},organizationId {b(org)}", "User-Agent": UA})
    for attempt in range(3):  # an unused duplicate upload is harmless, so this step may retry
        try:
            asset = json.load(urllib.request.urlopen(req, timeout=600))
            if asset.get("status") != "ready":
                raise BufferError(f"Buffer could not read the video: {asset}")
            return asset["id"]
        except urllib.error.HTTPError as e:
            if e.code < 500 or attempt == 2:
                raise BufferError(f"Upload failed, HTTP {e.code}: {e.read()[:300].decode(errors='replace')}")
        except OSError as e:
            if attempt == 2:
                raise BufferError(f"Upload failed: {e}")
        time.sleep(15 * (attempt + 1))


def post_input(channel, asset, meta, category):
    inp = {"channelId": channel["id"], "schedulingType": "automatic", "mode": "shareNow", "aiAssisted": True}
    if channel["service"] == "youtube":
        inp["text"] = meta["youtube_description"]
        inp["metadata"] = {"youtube": {"title": meta["title"], "categoryId": category, "privacy": "public", "madeForKids": False, "isAiGenerated": True, "type": "short"}}
        inp["assets"] = [{"video": {"id": asset}}]
    elif channel["service"] == "instagram":
        inp["text"] = meta["instagram_caption"]
        inp["metadata"] = {"instagram": {"type": "reel", "shouldShareToFeed": True, "isAiGenerated": True}}
        inp["assets"] = [{"video": {"id": asset, "metadata": {"thumbnailOffset": 1500}}}]
    else:
        inp["text"] = meta["tiktok_caption"]
        inp["metadata"] = {"tiktok": {"isAiGenerated": True}}
        inp["assets"] = [{"video": {"id": asset, "metadata": {"thumbnailOffset": 1500}}}]
    return inp


def create_post(key, inp):
    q = "mutation($i:CreatePostInput!){createPost(input:$i){__typename ... on PostActionSuccess{post{id}} ... on MutationError{message}}}"
    r = gql(key, q, {"i": inp})["createPost"]
    if r["__typename"] != "PostActionSuccess":
        raise BufferError(f"{r['__typename']}: {r.get('message')}")
    return r["post"]["id"]


def wait_sent(key, post_id, minutes=10):
    q = "query($i:PostInput!){post(input:$i){status externalLink error{message}}}"
    for _ in range(minutes * 3):
        p = gql(key, q, {"i": {"id": post_id}})["post"]
        if p["status"] in ("sent", "error"):
            return p
        time.sleep(20)
    return {"status": "sending", "externalLink": None, "error": None}
