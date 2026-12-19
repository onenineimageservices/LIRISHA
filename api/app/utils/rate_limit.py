"""
Simple in-memory sliding-window failure limiter (no extra dependencies).

Used for login brute-force protection. State is per-process: with the
current single-worker Gunicorn deployment this covers all traffic; if the
API is ever scaled to multiple workers/instances, move this to a shared
store (e.g. Redis) or enforce limits at the edge.
"""
import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict

_lock = threading.Lock()
_failures: Dict[str, Deque[float]] = defaultdict(deque)


def _prune(key: str, window_seconds: float, now: float) -> Deque[float]:
    bucket = _failures[key]
    cutoff = now - window_seconds
    while bucket and bucket[0] <= cutoff:
        bucket.popleft()
    return bucket


def is_rate_limited(key: str, max_failures: int, window_seconds: float) -> bool:
    """True when `key` already has >= max_failures failures in the window."""
    if max_failures <= 0:
        return False
    now = time.monotonic()
    with _lock:
        return len(_prune(key, window_seconds, now)) >= max_failures


def record_failure(key: str, window_seconds: float) -> None:
    now = time.monotonic()
    with _lock:
        _prune(key, window_seconds, now).append(now)


def clear_failures(key: str) -> None:
    with _lock:
        _failures.pop(key, None)


def reset_all() -> None:
    """Test helper."""
    with _lock:
        _failures.clear()
