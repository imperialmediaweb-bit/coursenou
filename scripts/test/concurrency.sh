#!/usr/bin/env bash
# Limits under load, and ceilings on every route that spends.
#
# A limit checked by counting and then creating holds for one request at a
# time and fails for several at once: they all read the same count and all
# pass. That is not a theoretical gap — eight simultaneous requests against a
# ten-course plan with nine courses used to leave the account holding fifteen.
#
# The budget section covers the other way a ceiling can fail: by not being
# asked. Only course generation checked the monthly budget, so once it was
# spent, the tutor, quizzes, flashcards and summaries carried on spending.
#
# Usage: DATABASE_URL=... bash scripts/test/concurrency.sh
set -uo pipefail

BASE="${BASE_URL:-http://localhost:4020}"
API="$BASE/api"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
SCRATCH="$(mktemp -d)"
PORT_BUDGET="${BUDGET_TEST_PORT:-4032}"
PASS=0
FAIL=0
BUDGET_PID=""
trap 'rm -rf "$SCRATCH"; [ -n "$BUDGET_PID" ] && kill "$BUDGET_PID" 2>/dev/null' EXIT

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
db() { node -e "
const { PrismaClient } = require('$REPO/backend/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => { $1 ; await p.\$disconnect(); })().catch(e => { console.error(e.message); process.exit(1); });
"; }
token_for() {
  curl -s -X POST "$1/auth/register" -H 'Content-Type: application/json' \
    -d "{\"name\":\"C\",\"email\":\"$2\",\"password\":\"password123\"}" |
    python3 -c "import sys,json;print(json.load(sys.stdin).get('accessToken',''))"
}
COURSE_BODY='{"title":"Race","language":"English","type":"image","topics":[{"title":"T","subtopics":["S"]}]}'

# ─────────────────────────────────────────────────────────────────────────────
echo "=== the free plan's ten courses hold under simultaneous requests ==="
EMAIL="race$S@test.local"
TOKEN=$(token_for "$API" "$EMAIL")
db "
  const u = await p.user.findUnique({ where: { email: '$EMAIL' } });
  await p.course.createMany({ data: Array.from({ length: 9 }, (_, i) => ({
    userId: u.id, title: 'Seeded ' + i, topics: [], shareToken: 'race-$S-' + i,
  })) });
"
for i in $(seq 1 8); do
  (curl -s -o /dev/null -w '%{http_code}' -X POST "$API/courses/generate" \
    -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
    -d "$COURSE_BODY" > "$SCRATCH/race.$i") &
done
wait
CREATED=0
for i in $(seq 1 8); do [ "$(cat "$SCRATCH/race.$i")" = "201" ] && CREATED=$((CREATED + 1)); done
OWNED=$(db "const u = await p.user.findUnique({ where: { email: '$EMAIL' } }); console.log(await p.course.count({ where: { userId: u.id } }))")
ck "eight simultaneous requests create exactly one course" "$([ "$CREATED" = "1" ] && echo 1 || echo 0)" "$CREATED were created"
ck "the account ends with ten courses, not more" "$([ "$OWNED" = "10" ] && echo 1 || echo 0)" "it holds $OWNED"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== progress merges, it does not pile up ==="
PT=$(token_for "$API" "progress$S@test.local")
CID=$(curl -s -X POST "$API/courses/generate" -H "Authorization: Bearer $PT" -H 'Content-Type: application/json' \
  -d '{"title":"Progress","language":"English","type":"image","topics":[{"title":"A","subtopics":["1","2"]},{"title":"B","subtopics":["3","4"]}]}' |
  python3 -c "import sys,json;print(json.load(sys.stdin)['data']['id'])")
put_progress() {
  curl -s -X PUT "$API/progress/$CID" -H "Authorization: Bearer $PT" -H 'Content-Type: application/json' \
    -d "{\"visitedSubtopics\":$1,\"lastVisitedTopic\":0,\"lastVisitedSubtopic\":0,\"timeSpent\":10}"
}
put_progress '["0-0","0-1"]' >/dev/null
put_progress '["0-1","1-0"]' >/dev/null
AFTER=$(put_progress '["0-0","1-0"]')
VISITED=$(echo "$AFTER" | python3 -c "import sys,json;print(len(json.load(sys.stdin)['data']['visitedSubtopics']))")
PERCENT=$(echo "$AFTER" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['percentage'])")
ck "lessons seen twice are counted once" "$([ "$VISITED" = "3" ] && echo 1 || echo 0)" "$VISITED recorded"
ck "the percentage is three of four lessons" "$([ "$PERCENT" = "75" ] && echo 1 || echo 0)" "got $PERCENT"

# The percentage gates the certificate, so it must count lessons that exist —
# not whatever strings are sent. Invented keys used to be counted.
FAKE_CID=$(curl -s -X POST "$API/courses/generate" -H "Authorization: Bearer $PT" -H 'Content-Type: application/json' \
  -d '{"title":"Fake keys","language":"English","type":"image","topics":[{"title":"A","subtopics":["1","2","3","4"]}]}' |
  python3 -c "import sys,json;print(json.load(sys.stdin)['data']['id'])")
FAKE=$(curl -s -X PUT "$API/progress/$FAKE_CID" -H "Authorization: Bearer $PT" -H 'Content-Type: application/json' \
  -d '{"visitedSubtopics":["x-1","x-2","x-3","x-4","9-9"],"lastVisitedTopic":0,"lastVisitedSubtopic":0,"timeSpent":1}' |
  python3 -c "import sys,json;print(json.load(sys.stdin)['data']['percentage'])")
ck "invented lesson keys do not count towards progress" "$([ "$FAKE" = "0" ] && echo 1 || echo 0)" "got $FAKE%"
ck "so they cannot unlock a certificate" \
  "$([ "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/courses/$FAKE_CID/complete" -H "Authorization: Bearer $PT")" = "403" ] && echo 1 || echo 0)"

# ─────────────────────────────────────────────────────────────────────────────
echo
echo "=== a spent budget stops every route that calls a model ==="
# Its own server, so the ceiling can be set without touching the shared one.
# The budget is computed from the whole usage log, so it starts empty here —
# as in ai-budget.sh — or rows left by another suite could trip it early.
db "await p.aiUsage.deleteMany({})"
AI_MONTHLY_BUDGET_USD=1 PORT="$PORT_BUDGET" NODE_ENV=production \
  node "$REPO/backend/dist/index.js" >"$SCRATCH/budget-server.log" 2>&1 &
BUDGET_PID=$!
for _ in $(seq 1 30); do curl -sf "http://localhost:$PORT_BUDGET/api/health" >/dev/null && break; sleep 1; done
BAPI="http://localhost:$PORT_BUDGET/api"

BT=$(token_for "$BAPI" "budget$S@test.local")
db "await p.user.update({ where: { email: 'budget$S@test.local' }, data: { plan: 'monthly', planExpiresAt: new Date(Date.now() + 31536000000) } })"
BT=$(curl -s -X POST "$BAPI/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"budget$S@test.local\",\"password\":\"password123\"}" |
  python3 -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")
BCID=$(curl -s -X POST "$BAPI/courses/generate" -H "Authorization: Bearer $BT" -H 'Content-Type: application/json' \
  -d "$COURSE_BODY" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['id'])")

# The ceiling is reached.
db "await p.aiUsage.create({ data: { provider: 'openai', model: 'gpt-4o', operation: 'lesson', inputTokens: 1, outputTokens: 1, costUsd: 5 } })"

for route in "POST /chat/$BCID {\"message\":\"Explain this\"}" \
             "POST /quiz/generate/$BCID {}" \
             "POST /flashcards/generate/$BCID {}" \
             "POST /summary/$BCID {}" \
             "POST /courses/generate-topics {\"title\":\"X\",\"language\":\"English\",\"numTopics\":2}"; do
  method=${route%% *}; rest=${route#* }; path=${rest%% *}; body=${rest#* }
  CODE=$(curl -s -o /dev/null -w '%{http_code}' -X "$method" "$BAPI$path" \
    -H "Authorization: Bearer $BT" -H 'Content-Type: application/json' -d "$body")
  ck "$path is refused once the budget is spent" "$([ "$CODE" = "503" ] && echo 1 || echo 0)" "got $CODE"
done

db "await p.aiUsage.deleteMany({ where: { costUsd: 5, inputTokens: 1 } })"

echo
echo "==== CONCURRENCY & CEILINGS: $PASS PASS / $FAIL FAIL ===="
[ "$FAIL" -eq 0 ]
