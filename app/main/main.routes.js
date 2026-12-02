(function (angular) {
  'use strict';

  // F0 STUB: frozen state names with placeholder templates; the owning row adds controllers and nav entries.
  angular.module('funglr.main').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider
        .state('funglr.home', { url: '/home', templateUrl: 'app/main/views/main.html' })
        .state('funglr.about', { url: '/about', templateUrl: 'app/main/views/about.html' })
        .state('funglr.contact', { url: '/contact', templateUrl: 'app/main/views/contact.html' });
    },
  ]);
})(window.angular);
