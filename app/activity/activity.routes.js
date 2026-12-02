(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.activity').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.user.activity', { url: '/activity', templateUrl: 'app/activity/activity.html' });
    },
  ]);
})(window.angular);
