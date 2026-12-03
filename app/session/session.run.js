(function (angular) {
  'use strict';

  // Instantiate fgSession at boot (restores $rootScope.currentUser) and send signed-out
  // navigation to the login page, remembering where the user was headed.
  angular.module('funglr.session').run([
    '$rootScope',
    '$state',
    'fgSession',
    function ($rootScope, $state, fgSession) {
      $rootScope.$on('$stateChangeError', function (event, toState, toParams, fromState, fromParams, error) {
        if (error !== 'AUTH_REQUIRED') return;
        fgSession.setReturnTo(toState.name, toParams);
        $state.go('funglr.login');
      });
    },
  ]);
})(window.angular);
