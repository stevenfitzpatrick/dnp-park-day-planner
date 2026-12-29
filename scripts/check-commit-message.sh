#!/bin/sh
# Conventional Commits: https://www.conventionalcommits.org
subject=$(head -n 1 "$1")
types="feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert"

# Messages Git writes itself.
if printf '%s\n' "$subject" | grep -qE '^(Merge |Revert "|fixup! |squash! )'; then exit 0; fi
if printf '%s\n' "$subject" | grep -qE "^($types)(\([a-z0-9-]+\))?!?: [^ ]"; then exit 0; fi

echo "Commit message needs the form: type(scope): summary" >&2
echo "  Types: $types" >&2
echo "  Example: feat(web): show live park hours" >&2
echo "  Got: $subject" >&2
exit 1
