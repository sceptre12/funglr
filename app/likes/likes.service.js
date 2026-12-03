(function (angular) {
  'use strict';

  /**
   * fgLikes: the only writer of the `likes` collection.
   * Like = {id, postId, userId, createdAt}. At most one like per (user, post).
   * Access rules: like/unlike need a signed-in user (FORBIDDEN); like needs an existing post (NOT_FOUND).
   * Deleting a post removes its likes (cascade through fgPosts.onRemove).
   */
  angular.module('funglr.likes').factory('fgLikes', [
    'fgStore',
    'fgSession',
    'fgPosts',
    'FgError',
    function (fgStore, fgSession, fgPosts, FgError) {
      function requireUser() {
        var uid = fgSession.currentUserId();
        if (!uid) throw new FgError('FORBIDDEN', 'Sign in to like posts');
        return uid;
      }

      function find(postId, userId) {
        return (
          fgStore.list('likes', function (l) {
            return l.postId === postId && l.userId === userId;
          })[0] || null
        );
      }

      var service = {
        // Idempotent: liking a post you already like returns the existing like.
        like: function (postId) {
          var uid = requireUser();
          if (!fgPosts.get(postId)) throw new FgError('NOT_FOUND', 'No such post');
          return find(postId, uid) || fgStore.insert('likes', { postId: postId, userId: uid });
        },
        // Idempotent: returns true when a like was removed, false when there was none.
        unlike: function (postId) {
          var uid = requireUser();
          return (
            fgStore.removeWhere('likes', function (l) {
              return l.postId === postId && l.userId === uid;
            }) > 0
          );
        },
        isLiked: function (postId) {
          var uid = fgSession.currentUserId();
          return !!uid && !!find(postId, uid);
        },
        count: function (postId) {
          return fgStore.list('likes', function (l) {
            return l.postId === postId;
          }).length;
        },
        // Likes on posts owned by userId, newest first.
        receivedBy: function (userId) {
          var owned = {};
          fgPosts.listByOwner(userId).forEach(function (p) {
            owned[p.id] = true;
          });
          return fgStore
            .list('likes', function (l) {
              return owned[l.postId] === true;
            })
            .sort(function (a, b) {
              return b.createdAt - a.createdAt;
            });
        },
      };

      return service;
    },
  ]);

  angular.module('funglr.likes').run([
    'fgPosts',
    'fgStore',
    function (fgPosts, fgStore) {
      fgPosts.onRemove(function (postId) {
        fgStore.removeWhere('likes', function (l) {
          return l.postId === postId;
        });
      });
    },
  ]);
})(window.angular);
