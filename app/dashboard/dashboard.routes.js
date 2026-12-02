(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.dashboard').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.user.dashboard', { url: '/dashboard', templateUrl: 'app/dashboard/dashboard.html' });
    },
  ]);
})(window.angular);
