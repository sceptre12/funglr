(function (angular) {
  'use strict';

  // fgFeedQuery.apply(items, {sort: 'newest'|'oldest', types?: string[], source?: 'all'|'own'|'following'|'reblogs'})
  // -> a new FeedItem[]; the input array is never mutated. An absent or empty `types` means no type filter;
  // a source other than 'all' keeps items whose `sources` contains that tag.
  angular.module('funglr.feed.controls').factory('fgFeedQuery', function () {
    function apply(items, query) {
      var q = query || {};
      var out = items.filter(function (item) {
        if (q.types && q.types.length && q.types.indexOf(item.post.type) < 0) return false;
        if (q.source && q.source !== 'all' && (item.sources || []).indexOf(q.source) < 0) return false;
        return true;
      });
      var dir = q.sort === 'oldest' ? 1 : -1;
      return out
        .map(function (item, i) {
          return { item: item, i: i };
        })
        .sort(function (a, b) {
          return dir * (a.item.post.createdAt - b.item.post.createdAt) || a.i - b.i;
        })
        .map(function (w) {
          return w.item;
        });
    }

    return { apply: apply };
  });
})(window.angular);
