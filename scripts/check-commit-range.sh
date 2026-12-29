#!/bin/sh
# Check every commit after $1 up to $2. Used on GitHub, where local hooks can't be relied on.
base=$1
head=$2
# After a force push the old commit may be gone, so check only the newest one.
if git cat-file -e "$base^{commit}" 2>/dev/null; then
  commits=$(git rev-list --no-merges "$base..$head") || exit 1
else
  commits=$(git rev-parse "$head") || exit 1
fi

message=$(mktemp)
trap 'rm -f "$message"' EXIT
failed=0
for commit in $commits; do
  git log -1 --format=%B "$commit" >"$message"
  sh "$(dirname "$0")/check-commit-message.sh" "$message" || failed=1
done
exit $failed
