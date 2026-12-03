(function (angular) {
  'use strict';

  /**
   * fgReblogs: the only writer of the `reblogs` collection.
   * Reblog = {id, userId, postId, createdAt}. At most one per user per post (reblog is idempotent).
   * Access rules: reblog/unreblog need a signed-in user (FORBIDDEN); reblogging your own post is
   * FORBIDDEN; a missing post is NOT_FOUND. Registers feed source 'reblogs' (posts the user reblogged)
   * and removes a post's reblogs when the post is deleted.
   */
  angular.module('funglr.reblog').factory('fgReblogs', [
    'fgStore',
    'fgSession',
    'fgPosts',
    'fgFeed',
    'FgError',
    function (fgStore, fgSession, fgPosts, fgFeed, FgError) {
      function find(userId, postId) {
        return (
          fgStore.list('reblogs', function (r) {
            return r.userId === userId && r.postId === postId;
          })[0] || null
        );
      }

      function requireUserId() {
        var uid = fgSession.currentUserId();
        if (!uid) throw new FgError('FORBIDDEN', 'Sign in to reblog');
        return uid;
      }

      var service = {
        reblog: function (postId) {
          var uid = requireUserId();
          var post = fgPosts.get(postId);
          if (!post) throw new FgError('NOT_FOUND', 'No such post');
          if (post.ownerId === uid) throw new FgError('FORBIDDEN', 'You cannot reblog your own post');
          return find(uid, postId) || fgStore.insert('reblogs', { userId: uid, postId: postId });
        },
        unreblog: function (postId) {
          var uid = requireUserId();
          return fgStore.removeWhere('reblogs', function (r) {
            return r.userId === uid && r.postId === postId;
          }) > 0;
        },
        isReblogged: function (postId, userId) {
          var uid = userId || fgSession.currentUserId();
          return !!uid && !!find(uid, postId);
        },
        count: function (postId) {
          return fgStore.list('reblogs', function (r) {
            return r.postId === postId;
          }).length;
        },
      };

      fgFeed.registerSource('reblogs', function (userId) {
        return fgStore
          .list('reblogs', function (r) {
            return r.userId === userId;
          })
          .map(function (r) {
            return fgPosts.get(r.postId);
          })
          .filter(Boolean);
      });

      fgPosts.onRemove(function (postId) {
        fgStore.removeWhere('reblogs', function (r) {
          return r.postId === postId;
        });
      });

      return service;
    },
  ]);

  // Instantiate the service at boot so the feed source and the cascade hook are registered.
  angular.module('funglr.reblog').run([
    'fgReblogs',
    function () {},
  ]);
})(window.angular);
