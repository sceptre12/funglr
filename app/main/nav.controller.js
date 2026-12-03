(function (angular) {
  'use strict';

  /**
   * Shared by the nav bar and the footer. `entries` is the public list plus the guest list (signed out)
   * or the user list (signed in); it is rebuilt whenever the signed-in state changes.
   */
  function NavController($rootScope, $scope, $state, fgNav, fgAuth) {
    var vm = this;

    function refresh() {
      var section = $rootScope.currentUser ? 'user' : 'guest';
      vm.entries = fgNav.list('public').concat(fgNav.list(section));
    }

    vm.entries = [];
    vm.logout = function () {
      fgAuth.logout();
      $state.go('funglr.home');
    };

    $scope.$watch(
      function () {
        return $rootScope.currentUser ? $rootScope.currentUser.id : null;
      },
      refresh
    );
    refresh();
  }
  NavController.$inject = ['$rootScope', '$scope', '$state', 'fgNav', 'fgAuth'];

  angular
    .module('funglr.main')
    .controller('NavController', NavController)
    .controller('FooterController', NavController);
})(window.angular);
