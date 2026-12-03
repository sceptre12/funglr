# Access rules

**There is no server, so nothing is enforced server-side.** Records live in the browser's `localStorage`,
which the user can edit directly. The rules below are checked only inside the service methods named in
the table (plan sec 3: "Access rules are enforced in the service methods"). Calling `fgStore` directly bypasses them.

Source: plan sec 3 (`FgError` codes and service contracts) and sec 4 (rows W01-W17). Error codes come from `FgError.CODES`
(`app/core/constants.js`). `AUTH_REQUIRED` is not an `FgError` code: `fgGuard.requireUser` rejects with that string.

| # | Rule | Code | Enforced by | Where | Status on this base |
|---|------|------|-------------|-------|---------------------|
| 1 | Creating a post needs a signed-in user. | FORBIDDEN | `fgPosts.create` | `app/core/posts.service.js` | Implemented |
| 2 | Deleting a post needs the caller to be the post's owner. | FORBIDDEN | `fgPosts.remove` | `app/core/posts.service.js` | Implemented |
| 3 | Login with a wrong password fails. | AUTH | `fgAuth.login` | `app/auth/**` (W01) | Not implemented: F0 stub throws NOT_IMPLEMENTED (`app/auth/auth.service.js`) |
| 4 | Signed-in pages (`funglr.user` and its children) need a signed-in user. Otherwise the user is sent to `funglr.login`, and the target state is kept with `setReturnTo`. | AUTH_REQUIRED (rejection string) | `fgGuard.requireUser`, via the `resolve` on the abstract `funglr.user` state | `app/session/**` (W02); route in `app/core/core.routes.js` | F0 stub only (`app/session/guard.service.js`). The `$stateChangeError` redirect is W02 |
| 5 | Adding a comment needs a signed-in user; body 1-1000 chars. The error code is not specified in the plan. | not specified | `fgComments.add` | `app/comments/**` (W06) | Not implemented |
| 6 | Deleting a comment is allowed for the comment's author or the post's owner. Anyone else gets FORBIDDEN. | FORBIDDEN | `fgComments.remove` | `app/comments/**` (W06) | Not implemented |
| 7 | Reblogging your own post is FORBIDDEN. | FORBIDDEN | `fgReblogs.reblog` | `app/reblog/**` (W09) | Not implemented |
| 8 | Following yourself is FORBIDDEN. | FORBIDDEN | `fgFollow.follow` | `app/follow/**` (W10) | Not implemented |

## Notes

- **Rule 2 and the delete button.** Sec 4 W03 renders `<fg-post-delete>` only for the owner. That hides the button;
  it is not the rule. The rule itself is in `fgPosts.remove`.
- **Unspecified sign-in and codes.** Sec 4 says "signed in" only for comments (rule 5), and gives no error code for it.
  The plan states no sign-in requirement for `fgLikes.like`, `fgReblogs.reblog` or `fgFollow.follow`. These are not specified in the plan.
- **Other codes.** `CONFLICT` (duplicate email, W01), `VALIDATION` and `NOT_FOUND` are not access rules and are not listed.
- **Rule text.** The rules are as stated in the plan. This file adds no rules.
