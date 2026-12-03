(function (angular) {
  'use strict';

  angular
    .module('funglr.auth')
    .config([
      '$stateProvider',
      function ($stateProvider) {
        $stateProvider
          .state('funglr.login', {
            url: '/login',
            templateUrl: 'app/auth/login.html',
            controller: 'LoginController',
            controllerAs: 'login',
          })
          .state('funglr.signup', {
            url: '/signup',
            templateUrl: 'app/auth/signup.html',
            controller: 'SignUpController',
            controllerAs: 'signUp',
          });
      },
    ])
    .run([
      'fgNav',
      function (fgNav) {
        fgNav.register({ id: 'signup', label: 'SignUp', state: 'funglr.signup', section: 'guest', order: 10 });
        fgNav.register({ id: 'login', label: 'Login', state: 'funglr.login', section: 'guest', order: 20 });
      },
    ]);
})(window.angular);
