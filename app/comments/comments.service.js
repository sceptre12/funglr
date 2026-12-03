(function (angular) {
  'use strict';

  /**
   * fgComments: the only writer of the `comments` collection.
   * Comment = {id, postId, authorId, body, createdAt}.
   * Access rules: add needs a signed-in user (FORBIDDEN) and an existing post (NOT_FOUND); the body is
   * trimmed and must be 1-1000 chars (VALIDATION); remove needs the comment author or the post owner
   * (FORBIDDEN). Deleting a post removes its comments through fgPosts.onRemove.
   */
  angular.module('funglr.comments').factory('fgComments', [
    'fgStore',
    'fgSession',
    'fgPosts',
    'FgError',
    function (fgStore, fgSession, fgPosts, FgError) {
      var MAX_BODY = 1000;

      return {
        MAX_BODY: MAX_BODY,
        add: function (postId, body) {
          var uid = fgSession.currentUserId();
          if (!uid) throw new FgError('FORBIDDEN', 'Sign in to comment');
          if (!fgPosts.get(postId)) throw new FgError('NOT_FOUND', 'No such post');
          var text = typeof body === 'string' ? body.trim() : '';
          if (!text) {
            throw new FgError('VALIDATION', 'Write something first', ['A comment cannot be empty']);
          }
          if (text.length > MAX_BODY) {
            throw new FgError('VALIDATION', 'Comment is too long', ['A comment can have at most ' + MAX_BODY + ' characters']);
          }
          return fgStore.insert('comments', { postId: postId, authorId: uid, body: text });
        },
        // Oldest first; ties (same createdAt) keep insertion order.
        list: function (postId) {
          return fgStore
            .list('comments', function (c) {
              return c.postId === postId;
            })
            .map(function (c, i) {
              return { c: c, i: i };
            })
            .sort(function (a, b) {
              return a.c.createdAt - b.c.createdAt || a.i - b.i;
            })
            .map(function (x) {
              return x.c;
            });
        },
        remove: function (id) {
          var comment = fgStore.get('comments', id);
          if (!comment) throw new FgError('NOT_FOUND', 'No such comment');
          var uid = fgSession.currentUserId();
          var post = fgPosts.get(comment.postId);
          var allowed = uid && (uid === comment.authorId || (post && uid === post.ownerId));
          if (!allowed) throw new FgError('FORBIDDEN', 'Only the comment author or the post owner can delete this comment');
          return fgStore.remove('comments', id);
        },
      };
    },
  ]);

  // Cascade: deleting a post removes its comments.
  angular.module('funglr.comments').run([
    'fgPosts',
    'fgStore',
    function (fgPosts, fgStore) {
      fgPosts.onRemove(function (postId) {
        fgStore.removeWhere('comments', function (c) {
          return c.postId === postId;
        });
      });
    },
  ]);
})(window.angular);
