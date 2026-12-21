import re, pathlib, yaml

_DICT = yaml.safe_load((pathlib.Path(__file__).parent / "skills.yaml").read_text(encoding="utf-8"))
_PATTERNS = [
    (skill, re.compile(r"(?<![\w+#.])" + re.escape(alias) + r"(?![\w+#])", re.IGNORECASE))
    for skill, aliases in _DICT.items() for alias in aliases
]
ALLOWED = sorted(_DICT.keys())

def extract_dict(text: str) -> set[str]:
    text = text or ""
    return {skill for skill, pat in _PATTERNS if pat.search(text)}