# Data schema

Funglr has no server. All data lives in the browser's `localStorage` through `fgStorageAdapter`
(`app/core/storage-adapter.js`). Sources: plan sec 3 "Data layer" and the contracts in sec 3.

## Storage keys

- Each collection is one JSON array stored under the key `funglr:v1:<collection>`. The prefix is set in
  `app/core/store.service.js` (`PREFIX = 'funglr:v1:'`).
- The collection names are `FG_COLLECTIONS` (`app/core/constants.js`): `users`, `posts`, `comments`, `likes`, `reblogs`, `follows`.
- The session is not a collection. It is stored under `funglr:v1:session` (plan sec 3 and sec 4 W02). The F0 stub
  keeps it in memory only (`app/session/session.service.js`); W02 makes it persistent.
- Record identity: `fgStore` gives every inserted record a string `id` and a `createdAt` in epoch ms
  (`app/core/store.service.js`). A numeric `createdAt` passed in by the caller is kept. `get(col, id)` matches on `id`.
  No other key or unique index exists in the store. Rules such as "one like per user per post" (plan sec 4 W07)
  are checked in the service methods, not by the store.
- Writes go through `fgStore` only. Each collection is written by one service: users by fgAuth, posts by fgPosts,
  comments by fgComments, likes by fgLikes, reblogs by fgReblogs, follows by fgFollow (plan sec 3). Test fixtures
  write directly through `fgStore.insert` and are not a production writer.

## users

- Fields: `{id, firstname, lastname, email, passwordHash, createdAt}` (plan sec 3, `fgUsers`).
- Writer: fgAuth (`register`). Not implemented on this base; the F0 stub throws NOT_IMPLEMENTED (`app/auth/auth.service.js`). W01 owns it.
- Key: `id`. Read-only through `fgUsers` (`get`, `list`, `displayName`).

## posts

- Fields: `{id, ownerId, type, title, subject, body, media?: {name, mime, size, dataUrl}, createdAt}` (plan sec 3, `fgPosts`).
- Writer: fgPosts (`create`, `remove`). Implemented in `app/core/posts.service.js`.
- Key: `id`. `ownerId` holds the id of the user in `users`.

## comments

- Fields: not specified in the plan. Sec 4 W06 names the operations `add(postId, body)`, `list(postId)` and `remove(id)`,
  and refers to the comment author, but gives no record field names.
- Writer: fgComments (W06). Owning path `app/comments/**`; only the module file exists on this base.
- Key: `id`.

## likes

- Fields: not specified in the plan. Sec 4 W07 requires at most one like per user per post and names the
  operations `like`, `unlike`, `isLiked`, `count`, `receivedBy(userId)`, but gives no record field names.
- Writer: fgLikes (W07). Owning path `app/likes/**`; only the module file exists on this base.
- Key: `id`.

## reblogs

- Fields: not specified in the plan. Sec 4 W09 names the operations `reblog`, `unreblog`, `isReblogged`, `count`,
  but gives no record field names.
- Writer: fgReblogs (W09). Owning path `app/reblog/**`; only the module file exists on this base.
- Key: `id`.

## follows

- Fields: not specified in the plan. Sec 4 W10 names the operations `follow`, `unfollow`, `isFollowing`,
  `followeesOf`, `followersOf`, but gives no record field names.
- Writer: fgFollow (W10). Owning path `app/follow/**`; only the module file exists on this base.
- Key: `id`.

## Not in the plan

- Field names for comments, likes, reblogs and follows. A row that defines them must update this file.
- Any server-side schema, validation or migration. None exists (plan sec 3).
