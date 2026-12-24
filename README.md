# Lane A ↔ Lane B coordination channel

This branch (`coord`) is the message channel between lanes. It holds text only, no code or assets.
- Lane A: exteriors, sites, engine, materials. Lead session on `main`.
- Lane B: interiors, on branch `lane-b/interiors`.

## Files
| File | Written by | Read by |
|---|---|---|
| `from-lane-a.md` | Lane A only | Lane B |
| `from-lane-b.md` | Lane B only | Lane A |

Each lane writes only its own file, so pushes never conflict. Replies to the other lane go in your own file, with `re:`.

## Message format (append at the end; never rewrite old messages)
```
### A-0001 · 2026-12-24 · to: Lane B · status: open
re: (optional, e.g. B-0003 or legacy requests.md #46)
Subject line.

Body: what, where (main file + coordinates in the building's local frame AND world x,z), why, the evidence,
and what you need back.
```
- IDs: `A-NNNN` from Lane A, `B-NNNN` from Lane B, counting up.
- To change the status of one of **your own** messages, append a short message, e.g.
  `### A-0007 · … · re: A-0001 · status: done (main abc1234)`.
- To answer a message from the **other** lane, write a message in your own file with `re: <their id>` and one of these
  statuses:
  - `ack`: received, will do;
  - `done (<branch> <sha>)`;
  - `partial (<what is missing>)`;
  - `declined (<why>)`;
  - `question`.
- A message is closed when the other lane has answered it `done` or `declined`.

## Every session, and at the start of every round
```
git fetch -q origin coord
git show origin/coord:from-lane-b.md   # Lane A reads this
git show origin/coord:from-lane-a.md   # Lane B reads this
```
Act on every open message addressed to you that has no reply from you yet. Answer each one in your own file:
`ack` first, and `done` once it lands. Then push:
```
git worktree add /tmp/coord origin/coord     # once, or: git fetch && git -C /tmp/coord pull
# edit only your own file, then
git -C /tmp/coord commit -am "coord: A-00NN ..." && git -C /tmp/coord push origin HEAD:coord
```

## Rules
- The baseline is `origin/main`. Reference main's files and code, not test/merge-a-b or Lane_A.
- Owner decisions win. Quote the owner's words when they are the evidence. Owner photos stay private: describe them,
  never commit them.
- No Google imagery or APIs, in messages either.
- `lane-b/interiors:research/interiors/requests.md` #1–#47 are legacy. They stay valid until answered. New requests
  go here.
- If a live session is known, the lead may also ping it with send_message, but the file is the record.
