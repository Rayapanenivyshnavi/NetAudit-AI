import hashlib, json
from app.models import AuditEvent
GENESIS = "0" * 64
def add(db, kind, payload):
    last = db.query(AuditEvent).order_by(AuditEvent.id.desc()).first()
    previous = last.event_hash if last else GENESIS
    body = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(f"{previous}|{kind}|{body}".encode()).hexdigest()
    event = AuditEvent(event_type=kind, payload=body, previous_hash=previous, event_hash=digest)
    db.add(event); db.flush()
def verify(db):
    previous = GENESIS
    events = db.query(AuditEvent).order_by(AuditEvent.id).all()
    for event in events:
        expected = hashlib.sha256(f"{previous}|{event.event_type}|{event.payload}".encode()).hexdigest()
        if event.previous_hash != previous or event.event_hash != expected:
            return {"valid": False, "checked": len(events), "failed_event_id": event.id}
        previous = event.event_hash
    return {"valid": True, "checked": len(events), "failed_event_id": None}
