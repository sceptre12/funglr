(function (angular) {
  'use strict';

  /**
   * fgFeed: merges named sources into one feed. FeedItem = {post, ownerName, sources: string[]}.
   * forUser deduplicates by post id (sources in registration order), sorts newest first, then
   * returns fgFeedQuery.apply(items, query). The core registers source 'own' (the user's posts).
   */
  angular.module('funglr.core').factory('fgFeed', [
    'fgPosts',
    'fgUsers',
    'fgFeedQuery',
    'FgError',
    function (fgPosts, fgUsers, fgFeedQuery, FgError) {
      var sources = [];

      function registerSource(name, fn) {
        if (typeof name !== 'string' || !name || typeof fn !== 'function') {
          throw new FgError('VALIDATION', 'A feed source needs a name and a function');
        }
        if (sources.some(function (s) { return s.name === name; })) {
          throw new FgError('CONFLICT', 'Feed source ' + name + ' is already registered');
        }
        sources.push({ name: name, fn: fn });
      }

      function forUser(userId, query) {
        var byId = {};
        var items = [];
        sources.forEach(function (source) {
          (source.fn(userId) || []).forEach(function (post) {
            var item = byId[post.id];
            if (!item) {
              item = byId[post.id] = { post: post, ownerName: fgUsers.displayName(post.ownerId), sources: [] };
              items.push(item);
            }
            if (item.sources.indexOf(source.name) < 0) item.sources.push(source.name);
          });
        });
        items.sort(function (a, b) {
          return b.post.createdAt - a.post.createdAt;
        });
        return fgFeedQuery.apply(items, query || {});
      }

      registerSource('own', function (userId) {
        return fgPosts.listByOwner(userId);
      });

      return { registerSource: registerSource, forUser: forUser };
    },
  ]);
})(window.angular);
