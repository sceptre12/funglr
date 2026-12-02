(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.feed').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.user.feed', { url: '/feed', templateUrl: 'app/feed/feed.html' });
    },
  ]);
})(window.angular);
