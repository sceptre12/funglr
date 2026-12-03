(function (angular) {
  'use strict';

  /**
   * fgFollow: the only writer of the `follows` collection.
   * Follow = {id, followerId, followeeId, createdAt}.
   * Access rules: follow/unfollow need a signed-in user (FORBIDDEN); following yourself is FORBIDDEN;
   * following the same user twice is a no-op (idempotent); following an unknown user is NOT_FOUND.
   * Queries: isFollowing(followeeId) and followeesOf(userId) / followersOf(userId) return ids.
   * isFollowing(followerId, followeeId) checks any pair; with one argument the follower is the signed-in user.
   */
  angular.module('funglr.follow').factory('fgFollow', [
    'fgStore',
    'fgSession',
    'fgUsers',
    'FgError',
    function (fgStore, fgSession, fgUsers, FgError) {
      function pair(followerId, followeeId) {
        return function (f) {
          return f.followerId === followerId && f.followeeId === followeeId;
        };
      }

      function requireUserId() {
        var uid = fgSession.currentUserId();
        if (!uid) throw new FgError('FORBIDDEN', 'Sign in to follow people');
        return uid;
      }

      return {
        follow: function (followeeId) {
          var uid = requireUserId();
          if (uid === followeeId) throw new FgError('FORBIDDEN', 'You cannot follow yourself');
          if (!fgUsers.get(followeeId)) throw new FgError('NOT_FOUND', 'No such user');
          var existing = fgStore.list('follows', pair(uid, followeeId))[0];
          if (existing) return existing;
          return fgStore.insert('follows', { followerId: uid, followeeId: followeeId });
        },
        unfollow: function (followeeId) {
          var uid = requireUserId();
          return fgStore.removeWhere('follows', pair(uid, followeeId)) > 0;
        },
        isFollowing: function (a, b) {
          var followerId = b === undefined ? fgSession.currentUserId() : a;
          var followeeId = b === undefined ? a : b;
          if (!followerId) return false;
          return fgStore.list('follows', pair(followerId, followeeId)).length > 0;
        },
        followeesOf: function (userId) {
          return fgStore
            .list('follows', function (f) {
              return f.followerId === userId;
            })
            .map(function (f) {
              return f.followeeId;
            });
        },
        followersOf: function (userId) {
          return fgStore
            .list('follows', function (f) {
              return f.followeeId === userId;
            })
            .map(function (f) {
              return f.followerId;
            });
        },
      };
    },
  ]);
})(window.angular);
