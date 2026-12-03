(function (angular) {
  'use strict';

  angular.module('funglr.follow').controller('FgPeopleCtrl', [
    '$scope',
    'fgUsers',
    'fgSession',
    'fgFollow',
    'fgStore',
    function ($scope, fgUsers, fgSession, fgFollow, fgStore) {
      var vm = this;
      vm.error = '';
      vm.people = [];

      function refresh() {
        var me = fgSession.currentUserId();
        vm.people = fgUsers
          .list()
          .filter(function (u) {
            return u.id !== me;
          })
          .map(function (u) {
            return { id: u.id, name: fgUsers.displayName(u.id), following: fgFollow.isFollowing(u.id) };
          });
      }

      function run(action, userId) {
        try {
          action(userId);
          vm.error = '';
        } catch (e) {
          vm.error = e.message;
        }
        refresh();
      }

      vm.follow = function (userId) {
        run(fgFollow.follow, userId);
      };
      vm.unfollow = function (userId) {
        run(fgFollow.unfollow, userId);
      };

      refresh();
      var off = fgStore.subscribe(function (col) {
        if (col === 'follows' || col === 'users') refresh();
      });
      $scope.$on('$destroy', off);
    },
  ]);
})(window.angular);
