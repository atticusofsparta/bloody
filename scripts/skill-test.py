#!/usr/bin/env python3
"""Tests what we tell agents about Bloody against the program itself, so that it cannot go stale.

    python3 scripts/skill-test.py [PROGRAM]

PROGRAM is a `bloody` that is built already. Without one, this builds it. For the skill in skills/bloody and for the AGENTS.md of a new
site this looks at four things:

  - every example in Markdown and AsciiDoc is put into a new site, which has to pass its check without a note
  - every example of a settings file or a `meta.json` is used in place of the site's own
  - every command and option that is named is one the program has, and none of its commands is missing
  - every component, and every setting of a page and of a `meta.json`, is explained
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) > 2 or "--help" in sys.argv:
    sys.exit(__doc__)
PROGRAM = os.path.abspath(sys.argv[1]) if len(sys.argv) == 2 else ""
wrong = []


def run(*args, at):
    return subprocess.run([PROGRAM, *args], cwd=at, capture_output=True, text=True, timeout=60)


def fences(text):
    """The code blocks of `text`, each as its language, its title and what is in it."""
    for m in re.finditer(r"^(`{3,})(\S*)([^\n]*)\n(.*?)^\1 *$", text, re.S | re.M):
        title = re.search(r'title="([^"]*)"', m[3])
        yield m[2], title[1] if title else "", m[4]


def new_site(work, name):
    made = run("new", name, "--title", "Tidy", at=work)
    assert made.returncode == 0, made.stderr
    return Path(work) / name


def check(site, what):
    found = run("check", "--json", at=site)
    said = json.loads(found.stdout)
    for one in said["problems"] + said["notes"]:
        wrong.append(f"{what}: {one['path']}:{one.get('line', 0)}: {one['message']}")
    if (found.returncode == 0) != said["ok"]:
        wrong.append(f"{what}: status {found.returncode}, but ok is {said['ok']}")


def try_examples(work, file, name):
    """Puts each example of `file` into a site of its own."""
    count = 0
    for lang, title, text in fences(file.read_text(encoding="utf-8")):
        if lang not in ("md", "asciidoc", "json"):
            continue
        count += 1
        site = new_site(work, f"{name}-{count}")
        what = f"{file.relative_to(ROOT) if file.is_relative_to(ROOT) else file.name}, example {count}"
        at = title or "content/docs/sample.md"
        if lang == "json" and not title:
            wrong.append(f"{what}: says of no file")
            continue
        if lang == "md" and not text.startswith("---\n"):
            text = f"---\ntitle: Sample\n---\n\n{text}"
        if at.startswith("content/docs/") and at.endswith((".md", ".adoc")):
            listed = site / "content/docs/meta.json"
            listed.write_text('{ "pages": ["index", "..."] }\n', encoding="utf-8")
        (site / at).parent.mkdir(parents=True, exist_ok=True)
        (site / at).write_text(text, encoding="utf-8")
        check(site, what)
    return count


def words_in(source, name):
    """The words of the constant `name` in the Blood file `source`."""
    text = (ROOT / source).read_text(encoding="utf-8")
    return re.search(rf'const {name}: str = "([^"]*)"', text)[1].split()


def main():
    global PROGRAM
    skill = ROOT / "skills/bloody"
    pages = {p.name: p.read_text(encoding="utf-8") for p in [skill / "SKILL.md", *sorted((skill / "references").iterdir())]}
    everything = "\n".join(pages.values())
    with tempfile.TemporaryDirectory() as work:
        if not PROGRAM:
            PROGRAM = os.path.join(work, "bloody")
            subprocess.run(["blood", "build", "bloody.cli.main", "--dev", "-o", PROGRAM], cwd=ROOT, check=True)
        fresh = new_site(work, "fresh")
        check(fresh, "a new site")
        agents = fresh / "AGENTS.md"
        count = try_examples(work, agents, "agents")
        for p in [skill / "SKILL.md", *sorted((skill / "references").iterdir())]:
            count += try_examples(work, p, p.stem.lower())
        listed = agents.read_text(encoding="utf-8")
        schema = json.loads(run("schema", at=work).stdout)
        help_text = run("help", at=work).stdout

    has = set(re.findall(r"^  ([a-z]+)\s", help_text.split("commands:")[1].split("options:")[0], re.M))
    options = set(re.findall(r"^  (--[a-z]+)", help_text, re.M)) | {"--title", "--blood"}
    for name, text in [("skills/bloody", everything), ("AGENTS.md of a new site", listed)]:
        for command in re.findall(r"`bloody ([a-z]+)", text):
            if command not in has:
                wrong.append(f"{name}: there is no command `{command}`")
        for line in re.findall(r"`bloody ([^`]*)`", text):
            for option in re.findall(r"--[a-z]+", line):
                if option not in options:
                    wrong.append(f"{name}: there is no option `{option}`")
    for command in sorted(has):
        if f"`bloody {command}" not in pages["SKILL.md"]:
            wrong.append(f"SKILL.md: does not name the command `{command}`")

    listing = (ROOT / "packages/ui/components/components.blood").read_text(encoding="utf-8").split("\n    ]\n")[0]
    parts = re.findall(r'part: "([a-z]+)"', listing)
    for component in re.findall(r'Component \{ name: "([a-z]+)"', listing) + parts:
        if not re.search(rf"(:|```){component}\b", pages["components.md"]):
            wrong.append(f"components.md: does not name `{component}`")
    for source, name in [("source_frontmatter.blood", "SETTINGS"), ("source_meta.blood", "META_KEYS")]:
        for key in words_in(f"packages/bloody/{source}", name):
            if f"`{key}`" not in pages["pages.md"] and f"`{key}: " not in pages["pages.md"]:
                wrong.append(f"pages.md: does not name `{key}`")

    # The settings that settings.md names in its text have to be in the schema.
    known = set()

    def collect(node):
        if isinstance(node, dict):
            known.update(node.get("properties", {}))
            known.update(v for v in node.get("enum", []) if isinstance(v, str))
            for v in node.values():
                collect(v)
        elif isinstance(node, list):
            for v in node:
                collect(v)

    collect(schema)
    prose = re.sub(r"```.*?```", "", pages["settings.md"], flags=re.S)
    for word in re.findall(r"`([a-zA-Z]+)`", prose):
        if word not in known | {"out", "cloudflare", "netlify"}:
            wrong.append(f"settings.md: `{word}` is no setting")

    if wrong:
        print("\n".join(f"skill-test: {one}" for one in wrong), file=sys.stderr)
        sys.exit(1)
    print(f"skill-test: {count} examples, {len(has)} commands, and every component and setting of a page")


main()
