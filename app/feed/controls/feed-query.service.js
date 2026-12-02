(function (angular) {
  'use strict';

  // F0 STUB (W12 replaces it): apply(items, {sort: 'newest'|'oldest', types?: string[],
  // source?: 'all'|'own'|'following'|'reblogs'}) -> FeedItem[]. The stub returns the items unchanged.
  angular.module('funglr.feed.controls').factory('fgFeedQuery', function () {
    return {
      apply: function (items) {
        return items;
      },
    };
  });
})(window.angular);
