(function (angular) {
  'use strict';

  // Shows one user (the `userId` state param, default: the signed-in user): name, joined date,
  // post count and that user's posts as <fg-post-card> items. Refreshes on store changes.
  angular.module('funglr.profile').controller('FgProfileController', [
    '$scope',
    '$stateParams',
    'fgSession',
    'fgUsers',
    'fgPosts',
    'fgFeed',
    'fgStore',
    function ($scope, $stateParams, fgSession, fgUsers, fgPosts, fgFeed, fgStore) {
      var profile = this;

      function refresh() {
        var userId = $stateParams.userId || fgSession.currentUserId();
        var user = userId ? fgUsers.get(userId) : null;
        profile.user = user;
        profile.isSelf = !!user && user.id === fgSession.currentUserId();
        if (!user) {
          profile.name = '';
          profile.joined = null;
          profile.postCount = 0;
          profile.items = [];
          return;
        }
        var posts = fgPosts.listByOwner(user.id).sort(function (a, b) {
          return b.createdAt - a.createdAt;
        });
        profile.name = fgUsers.displayName(user.id);
        profile.joined = user.createdAt;
        profile.postCount = posts.length;
        profile.items = posts.map(function (post) {
          return { post: post, ownerName: profile.name, sources: ['own'] };
        });
      }

      refresh();
      var unsubscribe = fgStore.subscribe(refresh);
      $scope.$on('$destroy', unsubscribe);
    },
  ]);
})(window.angular);
