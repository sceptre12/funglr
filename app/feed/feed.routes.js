(function (angular) {
  'use strict';

  angular.module('funglr.feed').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider.state('funglr.user.feed', {
        url: '/feed',
        templateUrl: 'app/feed/feed.html',
        controller: 'FgFeedCtrl',
        controllerAs: 'feed',
      });
    },
  ]);

  angular.module('funglr.feed').run([
    'fgNav',
    'fgFeed',
    'fgFollow',
    'fgPosts',
    function (fgNav, fgFeed, fgFollow, fgPosts) {
      fgNav.register({ id: 'feed', label: 'Dashboard', state: 'funglr.user.feed', section: 'user', order: 10 });
      // Posts by the users the signed-in user follows.
      fgFeed.registerSource('following', function (userId) {
        var posts = [];
        fgFollow.followeesOf(userId).forEach(function (id) {
          posts = posts.concat(fgPosts.listByOwner(id));
        });
        return posts;
      });
    },
  ]);
})(window.angular);
