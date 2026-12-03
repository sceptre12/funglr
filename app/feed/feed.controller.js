(function (angular) {
  'use strict';

  // FgFeedCtrl: the signed-in user's feed (fgFeed.forUser), rebuilt whenever the store changes.
  angular.module('funglr.feed').controller('FgFeedCtrl', [
    '$scope',
    'fgFeed',
    'fgSession',
    'fgStore',
    function ($scope, fgFeed, fgSession, fgStore) {
      var vm = this;
      vm.query = { sort: 'newest', source: 'all' };
      vm.items = [];

      vm.refresh = function () {
        var uid = fgSession.currentUserId();
        vm.items = uid ? fgFeed.forUser(uid, vm.query) : [];
      };

      vm.refresh();
      var off = fgStore.subscribe(function () {
        $scope.$evalAsync(vm.refresh);
      });
      $scope.$on('$destroy', off);
    },
  ]);
})(window.angular);
