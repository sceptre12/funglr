(function (angular) {
  'use strict';

  /** Likes received by the signed-in user, newest first (fgLikes.receivedBy). */
  angular.module('funglr.activity').controller('fgActivityCtrl', [
    '$scope',
    'fgSession',
    'fgLikes',
    'fgPosts',
    'fgUsers',
    'fgStore',
    function ($scope, fgSession, fgLikes, fgPosts, fgUsers, fgStore) {
      var vm = this;
      vm.items = [];

      function refresh() {
        var uid = fgSession.currentUserId();
        vm.items = uid
          ? fgLikes.receivedBy(uid).map(function (like) {
              var post = fgPosts.get(like.postId);
              return { id: like.id, name: fgUsers.displayName(like.userId), title: post ? post.title : '' };
            })
          : [];
      }

      refresh();
      var unsubscribe = fgStore.subscribe(refresh);
      $scope.$on('$destroy', unsubscribe);
    },
  ]);
})(window.angular);
