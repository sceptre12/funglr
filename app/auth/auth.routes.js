(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.auth').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.login', { url: '/login', templateUrl: 'app/auth/login.html' })
        .state('funglr.signup', { url: '/signup', templateUrl: 'app/auth/signup.html' });
    },
  ]);
})(window.angular);
