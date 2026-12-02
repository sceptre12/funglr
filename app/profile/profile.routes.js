(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.profile').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.user.profile', { url: '/profile/:userId', templateUrl: 'app/profile/profile.html' });
    },
  ]);
})(window.angular);
