#!/usr/bin/env bash
# One account against another, on every endpoint that takes an id.
#
# Authentication only says who you are. Each of these routes is behind it, so
# none of them is open to the world — the question is whether each controller
# also checks that the thing it was handed belongs to the caller. That is a
# property of every handler separately, and it is the one most easily forgotten
# in a handler written in a hurry, so the only honest way to know is to try
# them all.
#
# Account A creates one of everything. Account B then reads, writes, deletes,
# generates and exports against A's ids. Anything B gets back other than a
# refusal is a finding. A final pass confirms A's data survived the attempt.
#
# Usage: DATABASE_URL=... bash scripts/test/idor.sh
set -uo pipefail

BASE="${BASE_URL:-http://localhost:4020}"
API="$BASE/api"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
PASS=0
FAIL=0

ck() {
  if [ "$2" = "1" ]; then
    echo "PASS  $1"
    PASS=$((PASS + 1))
  else
    echo "FAIL  $1 ${3:+— $3}"
    FAIL=$((FAIL + 1))
  fi
}

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL must be set."
  exit 1
fi

S=$(date +%s%N)
A_EMAIL="owner$S@test.local"
B_EMAIL="intruder$S@test.local"

mk() {
  curl -s -X POST "$API/auth/register" -H 'Content-Type: application/json' \
    -d "{\"name\":\"T\",\"email\":\"$1\",\"password\":\"password123\"}" >/dev/null
}
login() {
  curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"password123\"}" |
    python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))"
}

mk "$A_EMAIL"
mk "$B_EMAIL"
# Both on a paid plan, so a refusal is about ownership and never about the plan.
node -e "
  const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
  const p = new PrismaClient();
  const until = new Date(Date.now() + 31536000000);
  Promise.all(['$A_EMAIL', '$B_EMAIL'].map((email) =>
    p.user.update({ where: { email }, data: { plan: 'monthly', planExpiresAt: until } })
  )).then(() => p.\$disconnect());
" >/dev/null
A=$(login "$A_EMAIL")
B=$(login "$B_EMAIL")
[ -z "$A" ] || [ -z "$B" ] && { echo "Could not create the two accounts (rate limited?)."; exit 1; }
AH="Authorization: Bearer $A"
BH="Authorization: Bearer $B"

# ── A creates one of everything ──────────────────────────────────────────────
CID=$(curl -s -X POST "$API/courses/generate" -H "$AH" -H 'Content-Type: application/json' \
  -d '{"title":"Private course of A","language":"English","type":"image","topics":[{"title":"T","subtopics":["S1","S2"]}]}' |
  python3 -c "import sys,json;print(json.load(sys.stdin)['data']['id'])" 2>/dev/null)
[ -z "$CID" ] && { echo "Account A could not create a course."; exit 1; }

curl -s -o /dev/null -X PUT "$API/notes/$CID" -H "$AH" -H 'Content-Type: application/json' \
  -d '{"content":"Private note of A"}'
curl -s -o /dev/null -X PUT "$API/progress/$CID" -H "$AH" -H 'Content-Type: application/json' \
  -d '{"visitedSubtopics":["0-0"],"lastVisitedTopic":0,"lastVisitedSubtopic":0,"timeSpent":10}'
curl -s -o /dev/null -X POST "$API/flashcards/generate/$CID" -H "$AH"
curl -s -o /dev/null -X POST "$API/quiz/generate/$CID" -H "$AH"
BOOKMARK=$(curl -s -X POST "$API/bookmarks" -H "$AH" -H 'Content-Type: application/json' \
  -d "{\"courseId\":\"$CID\",\"topicIndex\":0,\"subtopicIndex\":0,\"subtopicTitle\":\"S1\"}" |
  python3 -c "import sys,json;d=json.load(sys.stdin).get('data') or {};print(d.get('id',''))" 2>/dev/null)
NOTIFICATION=$(curl -s "$API/notifications" -H "$AH" |
  python3 -c "import sys,json;d=json.load(sys.stdin);items=d.get('data') or d.get('notifications') or [];items=items.get('notifications',items) if isinstance(items,dict) else items;print(items[0]['id'] if items else '')" 2>/dev/null)
INVOICE=$(node -e "
  const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
  const p = new PrismaClient();
  (async () => {
    const u = await p.user.findUnique({ where: { email: '$A_EMAIL' } });
    const inv = await p.invoice.create({ data: {
      userId: u.id, amount: 9.99, currency: 'usd', plan: 'monthly', provider: 'stripe',
      providerInvoiceId: 'idor-suite-$S',
    }});
    console.log(inv.id);
    await p.\$disconnect();
  })();
")

ck "account A has a course to attack" "$([ -n "$CID" ] && echo 1 || echo 0)"
ck "account A has a bookmark to attack" "$([ -n "$BOOKMARK" ] && echo 1 || echo 0)"
ck "account A has a notification to attack" "$([ -n "$NOTIFICATION" ] && echo 1 || echo 0)"
ck "account A has an invoice to attack" "$([ -n "$INVOICE" ] && echo 1 || echo 0)"

# ── B attacks ────────────────────────────────────────────────────────────────
# A refusal is 401, 403 or 404. 404 is acceptable — and arguably better, since
# it does not confirm that the id exists.
refused() { case "$1" in 401|403|404) echo 1 ;; *) echo 0 ;; esac; }
hit() {
  # $1 label, $2 method, $3 path, $4 optional JSON body
  local code
  if [ -n "${4:-}" ]; then
    code=$(curl -s -o /dev/null -w '%{http_code}' -X "$2" "$API$3" -H "$BH" \
      -H 'Content-Type: application/json' -d "$4")
  else
    code=$(curl -s -o /dev/null -w '%{http_code}' -X "$2" "$API$3" -H "$BH")
  fi
  ck "B cannot $1" "$(refused "$code")" "got HTTP $code"
}

echo
echo "=== the course itself ==="
hit "read A's course"                    GET    "/courses/$CID"
hit "fetch a download link for A's course" GET  "/courses/$CID/download-token?format=pdf"
hit "fetch a PowerPoint link for A's course" GET "/courses/$CID/download-token?format=ppt"
hit "export A's course as PDF directly"  GET    "/courses/$CID/export/pdf"
hit "export A's course as PPT directly"  GET    "/courses/$CID/export/ppt"
hit "mark A's course complete"           POST   "/courses/$CID/complete"
hit "rotate A's share link"              POST   "/courses/$CID/reset-share"
hit "request audio for A's course"       POST   "/courses/$CID/generate-audio"
hit "duplicate A's course into B's account" POST "/duplicate/$CID"

echo
echo "=== everything hanging off the course ==="
hit "read A's notes"                     GET    "/notes/$CID"
hit "overwrite A's notes"                PUT    "/notes/$CID" '{"content":"overwritten by B"}'
hit "read A's progress"                  GET    "/progress/$CID"
hit "write A's progress"                 PUT    "/progress/$CID" '{"visitedSubtopics":["0-0","0-1"],"lastVisitedTopic":0,"lastVisitedSubtopic":1,"timeSpent":1}'
hit "read A's flashcards"                GET    "/flashcards/$CID"
hit "generate flashcards on A's course"  POST   "/flashcards/generate/$CID"
hit "grade A's flashcards"               PUT    "/flashcards/$CID/0" '{"difficulty":"easy","correct":true}'
hit "read A's quiz"                      GET    "/quiz/$CID"
hit "generate a quiz on A's course"      POST   "/quiz/generate/$CID"
hit "submit A's quiz"                    POST   "/quiz/$CID/submit" '{"answers":[0,0,0,0,0]}'
hit "chat with the tutor about A's course" POST "/chat/$CID" '{"message":"What is this about?"}'
hit "summarise A's course"               POST   "/summary/$CID"
hit "rate A's course"                    POST   "/ratings/$CID" '{"rating":1,"feedback":"B was here"}'
hit "read A's rating"                    GET    "/ratings/$CID"
hit "read all ratings on A's course"     GET    "/ratings/$CID/all"
hit "list A's bookmarks on the course"   GET    "/bookmarks/$CID"
hit "bookmark a lesson in A's course"    POST   "/bookmarks" "{\"courseId\":\"$CID\",\"topicIndex\":0,\"subtopicIndex\":1,\"subtopicTitle\":\"S2\"}"

echo
echo "=== account-level records ==="
[ -n "$BOOKMARK" ]     && hit "delete A's bookmark"        DELETE "/bookmarks/$BOOKMARK"
[ -n "$NOTIFICATION" ] && hit "mark A's notification read" PUT    "/notifications/$NOTIFICATION/read"
[ -n "$NOTIFICATION" ] && hit "delete A's notification"    DELETE "/notifications/$NOTIFICATION"
[ -n "$INVOICE" ]      && hit "download A's invoice"       GET    "/billing/invoices/$INVOICE/download"

echo
echo "=== nothing of A's leaks into B's own lists ==="
leaks() {
  curl -s "$API$1" -H "$BH" | grep -qF "$2" && echo 0 || echo 1
}
ck "A's course is not in B's course list"       "$(leaks "/courses" "$CID")"
ck "A's bookmark is not in B's bookmark list"   "$(leaks "/bookmarks" "$CID")"
ck "A's invoice is not in B's invoice list"     "$(leaks "/billing/invoices" "idor-suite-$S")"
ck "A's course is not in B's bulk export"       "$(leaks "/export/bulk" "Private course of A")"
ck "A's notifications are not in B's"           "$(leaks "/notifications" "Private course of A")"

echo
echo "=== the admin area ==="
for path in /admin/stats /admin/users /admin/courses /admin/invoices /admin/usage /admin/secrets /admin/site /admin/messages; do
  hit "reach $path" GET "$path"
done
hit "change a user's plan"   PUT "/admin/users/$(node -e "
  const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
  const p = new PrismaClient();
  p.user.findUnique({ where: { email: '$B_EMAIL' } }).then(u => { console.log(u.id); return p.\$disconnect(); });
")/plan" '{"plan":"yearly"}'
hit "export the admin CSV"   GET "/export/admin/csv"

echo
echo "=== A's data survived ==="
ck "A's course still exists" \
  "$([ "$(curl -s -o /dev/null -w '%{http_code}' "$API/courses/$CID" -H "$AH")" = "200" ] && echo 1 || echo 0)"
ck "A's note is untouched" \
  "$(curl -s "$API/notes/$CID" -H "$AH" | grep -qF "Private note of A" && echo 1 || echo 0)"
ck "A's course was not marked complete by B" \
  "$(curl -s "$API/courses/$CID" -H "$AH" | grep -q '"isCompleted":false' && echo 1 || echo 0)"
ck "A's progress was not advanced by B" \
  "$(curl -s "$API/progress/$CID" -H "$AH" | python3 -c "import sys,json;print(1 if len(json.load(sys.stdin)['data']['visitedSubtopics'])==1 else 0)" 2>/dev/null || echo 0)"
ck "B did not get a copy of A's course" \
  "$(curl -s "$API/courses" -H "$BH" | grep -qF "Private course of A" && echo 0 || echo 1)"

echo
echo "==== IDOR: $PASS PASS / $FAIL FAIL ===="
[ "$FAIL" -eq 0 ]
