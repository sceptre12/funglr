(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.follow').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.user.people', { url: '/people', templateUrl: 'app/follow/people.html' });
    },
  ]);
})(window.angular);
